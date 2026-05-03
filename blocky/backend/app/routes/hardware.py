"""Hardware connection management + WebSocket event streaming.

Endpoints
─────────
GET  /hardware/ports               list available serial ports
POST /hardware/connect             open a driver (Arduino or ESP32)
POST /hardware/disconnect          close the active driver
GET  /hardware/status              current connection status
POST /hardware/execute             run code on real hardware
WS   /hardware/ws                  live command stream (JSON frames)
"""

from __future__ import annotations

import asyncio
import multiprocessing
import traceback
from multiprocessing.queues import Queue
from typing import Any

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

from app.executor import UnsafeCodeError, validate_code
from app.hal.arduino import ArduinoDriver
from app.hal.base import DriverError, HardwareDriver
from app.hal.esp32 import ESP32Driver
from app.hal.hardware_robot import HardwareRobot
from app.schemas import (
    ConnectRequest,
    ConnectResponse,
    HardwareExecuteRequest,
    HardwareExecuteResponse,
    HardwareStatusResponse,
    PortListResponse,
)

router = APIRouter(prefix="/hardware", tags=["hardware"])

# ---------------------------------------------------------------------------
# Module-level state (single driver at a time)
# ---------------------------------------------------------------------------

_active_driver: HardwareDriver | None = None
_active_mode: str = "simulation"          # "simulation" | "arduino" | "esp32"

# Set of WebSocket queues — each connected client gets its own queue so
# events are fanned out independently.
_ws_queues: set[asyncio.Queue[dict[str, Any]]] = set()


def _broadcast(event: dict[str, Any]) -> None:
    """Push *event* to every connected WebSocket client.

    This function is called from a sync thread (FastAPI's threadpool) so we
    must schedule the put via call_soon_threadsafe instead of calling
    put_nowait directly (asyncio.Queue is not thread-safe).
    """
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        return
    for q in list(_ws_queues):
        try:
            loop.call_soon_threadsafe(q.put_nowait, event)
        except Exception:  # noqa: BLE001
            pass


# ---------------------------------------------------------------------------
# Port discovery
# ---------------------------------------------------------------------------


@router.get("/ports", response_model=PortListResponse)
def list_ports() -> PortListResponse:
    """Return available serial port names (auto-detect via pyserial)."""
    try:
        from serial.tools.list_ports import comports  # type: ignore[import]
        ports = [p.device for p in comports()]
    except ImportError:
        ports = []
    return PortListResponse(ports=ports)


# ---------------------------------------------------------------------------
# Connect / disconnect
# ---------------------------------------------------------------------------


@router.post("/connect", response_model=ConnectResponse)
def connect(req: ConnectRequest) -> ConnectResponse:
    global _active_driver, _active_mode

    # Close any existing connection first.
    if _active_driver is not None:
        try:
            _active_driver.disconnect()
        except Exception:  # noqa: BLE001
            pass
        _active_driver = None

    if req.mode == "simulation":
        _active_mode = "simulation"
        _active_driver = None
        return ConnectResponse(ok=True, mode="simulation", message="Simulation mode active.")

    driver: HardwareDriver
    if req.mode == "arduino":
        if not req.port:
            raise HTTPException(status_code=422, detail="port is required for Arduino mode.")
        driver = ArduinoDriver(port=req.port, baud=req.baud or 9600)
    elif req.mode == "esp32":
        if not req.host:
            raise HTTPException(status_code=422, detail="host is required for ESP32 mode.")
        driver = ESP32Driver(host=req.host, port=req.esp32_port or 80)
    else:
        raise HTTPException(status_code=422, detail=f"Unknown mode: {req.mode!r}")

    try:
        driver.connect()
    except DriverError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    _active_driver = driver
    _active_mode = req.mode
    return ConnectResponse(ok=True, mode=req.mode, message=f"Connected via {req.mode}.")


@router.post("/disconnect", response_model=ConnectResponse)
def disconnect() -> ConnectResponse:
    global _active_driver, _active_mode

    if _active_driver is not None:
        _active_driver.disconnect()
        _active_driver = None

    _active_mode = "simulation"
    return ConnectResponse(ok=True, mode="simulation", message="Disconnected. Simulation mode active.")


# ---------------------------------------------------------------------------
# Status
# ---------------------------------------------------------------------------


@router.get("/status", response_model=HardwareStatusResponse)
def status() -> HardwareStatusResponse:
    connected = _active_driver is not None and _active_driver.connected
    return HardwareStatusResponse(mode=_active_mode, connected=connected)


# ---------------------------------------------------------------------------
# Execute code on hardware
# ---------------------------------------------------------------------------


@router.post("/execute", response_model=HardwareExecuteResponse)
def hardware_execute(req: HardwareExecuteRequest) -> HardwareExecuteResponse:
    """Validate then run Python code using the active hardware driver.

    Falls back to simulation automatically if no driver is connected.
    """
    try:
        validate_code(req.code)
    except UnsafeCodeError as exc:
        return HardwareExecuteResponse(ok=False, output="", commands=[], error=str(exc))

    if _active_driver is None or not _active_driver.connected:
        # Fall back to the existing sandbox executor.
        from app.executor import execute_code
        result = execute_code(req.code)
        return HardwareExecuteResponse(
            ok=result.ok,
            output=result.output,
            commands=result.commands,
            error=result.error,
            mode="simulation",
        )

    # Run on hardware in a subprocess so the main process stays responsive.
    mp_queue: multiprocessing.Queue[dict[str, Any]] = multiprocessing.Queue()

    # We cannot pass the driver directly across process boundaries (serial port,
    # socket handles are not picklable), so hardware execution runs in the main
    # process thread instead.  We accept the blocking cost because hardware
    # round-trips are already serial (pun intended).
    _result_container: list[HardwareExecuteResponse] = []
    _run_hardware_in_thread(req.code, _active_driver, _result_container, _broadcast)

    return _result_container[0]


def _run_hardware_in_thread(
    source: str,
    driver: HardwareDriver,
    out: list[HardwareExecuteResponse],
    broadcast_fn: Any,
) -> None:
    """Execute *source* synchronously using *driver*, store result in *out*."""
    event_log: list[dict[str, Any]] = []
    robot = HardwareRobot(driver=driver, event_queue=None)
    scope: dict[str, Any] = {"__builtins__": _ALLOWED_BUILTINS, "robot": robot}

    try:
        exec(compile(source, "<hardware>", "exec"), scope)  # noqa: S102
        for cmd in robot.as_log():
            broadcast_fn(cmd)
        out.append(
            HardwareExecuteResponse(
                ok=True,
                output="Hardware execution completed.",
                commands=robot.as_log(),
                mode="hardware",
            )
        )
    except Exception as exc:  # noqa: BLE001
        for cmd in robot.as_log():
            broadcast_fn(cmd)
        out.append(
            HardwareExecuteResponse(
                ok=False,
                output="",
                commands=robot.as_log(),
                error=f"{exc.__class__.__name__}: {exc}\n{traceback.format_exc(limit=2)}",
                mode="hardware",
            )
        )


_ALLOWED_BUILTINS = {
    "abs": abs, "min": min, "max": max, "round": round, "range": range,
}


# ---------------------------------------------------------------------------
# WebSocket — live command stream
# ---------------------------------------------------------------------------


@router.websocket("/ws")
async def hardware_ws(websocket: WebSocket) -> None:
    """Each message is a JSON object: ``{"name": "forward", "args": {"distance": 10}}``."""
    await websocket.accept()
    queue: asyncio.Queue[dict[str, Any]] = asyncio.Queue(maxsize=256)
    _ws_queues.add(queue)
    try:
        while True:
            # Wait for the next command event placed by hardware execution.
            event = await asyncio.wait_for(queue.get(), timeout=30)
            await websocket.send_json(event)
    except (asyncio.TimeoutError, WebSocketDisconnect):
        pass
    finally:
        _ws_queues.discard(queue)
