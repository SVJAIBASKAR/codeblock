"""ESP32 driver — communicates over WiFi using plain HTTP.

The ESP32 must run an HTTP server that accepts the following endpoints:

  POST /robot/forward       body: {"value": <cm>}              → {"ok": true}
  POST /robot/backward      body: {"value": <cm>}              → {"ok": true}
  POST /robot/left          body: {"value": <deg>}             → {"ok": true}
  POST /robot/right         body: {"value": <deg>}             → {"ok": true}
  POST /robot/motor/forward body: {"speed": <0-255>}           → {"ok": true}
  POST /robot/motor/backward body: {"speed": <0-255>}          → {"ok": true}
  POST /robot/motor/turn_left body: {"speed": <0-255>}         → {"ok": true}
  POST /robot/motor/turn_right body: {"speed": <0-255>}        → {"ok": true}
  POST /robot/motor/stop    body: {}                           → {"ok": true}
  POST /robot/servo         body: {"angle": <0-180>}           → {"ok": true}
  GET  /robot/distance                                         → {"distance": <cm>}
  GET  /robot/ultrasonic                                       → {"value": <cm>}
  GET  /robot/ir                                               → {"value": 0|1}
  GET  /robot/light                                            → {"value": <0-1023>}
  GET  /robot/temperature                                      → {"value": <celsius>}
  GET  /robot/sound                                            → {"value": 0|1}
  POST /robot/led           body: {"value": 1|0}               → {"ok": true}
  POST /led/brightness      body: {"value": <0-255>}           → {"ok": true}
  POST /led/rgb             body: {"r":..,"g":..,"b":..}       → {"ok": true}
  POST /led/blink           body: {"times":.., "delay_ms":..}  → {"ok": true}
  POST /led/fade            body: {"from_val":.., "to_val":..} → {"ok": true}
  POST /robot/buzzer        body: {"freq": <hz>, "duration": <ms>} → {"ok": true}
                            (freq=0 stops any active tone; uses ledcWriteTone)
  POST /robot/display       body: {"text": <str>}              → {"ok": true}
  POST /robot/display/clear body: {}                           → {"ok": true}
  GET  /robot/ping                                             → {"ok": true}

``requests`` is imported lazily for the same reason as pyserial in
arduino.py — simulation-only deployments must not require it.
"""

from __future__ import annotations

from typing import Any

from app.hal.base import DriverError, HardwareDriver

_CONNECT_TIMEOUT = 3.0   # seconds – TCP connect + response
_REQUEST_TIMEOUT = 5.0   # seconds – for motion commands (firmware executes them synchronously)


def _get_requests():
    try:
        import requests  # type: ignore[import]
        return requests
    except ImportError as exc:
        raise DriverError(
            "requests is not installed. Run: pip install requests"
        ) from exc


class ESP32Driver(HardwareDriver):
    """HTTP-based driver for an ESP32 running the companion firmware."""

    def __init__(self, host: str, port: int = 80) -> None:
        """
        Parameters
        ----------
        host:
            IP address or hostname of the ESP32, e.g. ``"192.168.1.42"``.
        port:
            TCP port of the ESP32's HTTP server (default 80).
        """
        self._base = f"http://{host}:{port}"
        self._connected = False

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    def connect(self) -> None:
        """Verify the ESP32 is reachable by hitting ``GET /robot/ping``."""
        resp = self._get("/robot/ping", timeout=_CONNECT_TIMEOUT)
        if not resp.get("ok"):
            raise DriverError(f"ESP32 at {self._base} returned unexpected ping response: {resp}")
        self._connected = True

    def disconnect(self) -> None:
        self._connected = False

    @property
    def connected(self) -> bool:
        return self._connected

    # ------------------------------------------------------------------
    # Motion
    # ------------------------------------------------------------------

    def forward(self, distance: float) -> None:
        self._post("/robot/forward", {"value": distance})

    def backward(self, distance: float) -> None:
        self._post("/robot/backward", {"value": distance})

    def turn_left(self, angle: float) -> None:
        self._post("/robot/left", {"value": angle})

    def turn_right(self, angle: float) -> None:
        self._post("/robot/right", {"value": angle})

    # ------------------------------------------------------------------
    # Sensor
    # ------------------------------------------------------------------

    def get_distance(self) -> float:
        data = self._get("/robot/distance")
        try:
            return float(data["distance"])
        except (KeyError, TypeError, ValueError) as exc:
            raise DriverError(f"Unexpected distance payload: {data}") from exc

    def get_ultrasonic(self) -> float:
        data = self._get("/robot/ultrasonic")
        try:
            return float(data["value"])
        except (KeyError, TypeError, ValueError) as exc:
            raise DriverError(f"Unexpected ultrasonic payload: {data}") from exc

    def get_ir(self) -> bool:
        data = self._get("/robot/ir")
        try:
            return bool(data["value"])
        except (KeyError, TypeError) as exc:
            raise DriverError(f"Unexpected IR payload: {data}") from exc

    def get_light(self) -> float:
        data = self._get("/robot/light")
        try:
            return float(data["value"])
        except (KeyError, TypeError, ValueError) as exc:
            raise DriverError(f"Unexpected light payload: {data}") from exc

    def get_temperature(self) -> float:
        data = self._get("/robot/temperature")
        try:
            return float(data["value"])
        except (KeyError, TypeError, ValueError) as exc:
            raise DriverError(f"Unexpected temperature payload: {data}") from exc

    def get_sound(self) -> bool:
        data = self._get("/robot/sound")
        try:
            return bool(data["value"])
        except (KeyError, TypeError) as exc:
            raise DriverError(f"Unexpected sound payload: {data}") from exc

    # ------------------------------------------------------------------
    # Output
    # ------------------------------------------------------------------

    def led_on(self) -> None:
        self._post("/robot/led", {"value": 1})

    def led_off(self) -> None:
        self._post("/robot/led", {"value": 0})

    def set_led_brightness(self, value: int) -> None:
        self._post("/led/brightness", {"value": max(0, min(255, int(value)))})

    def set_led_color(self, r: int, g: int, b: int) -> None:
        self._post("/led/rgb", {"r": r, "g": g, "b": b})

    def blink_led(self, times: int, delay_ms: float) -> None:
        self._post("/led/blink", {"times": times, "delay_ms": int(delay_ms)})

    def fade_led(self, from_val: int, to_val: int) -> None:
        self._post("/led/fade", {"from_val": from_val, "to_val": to_val})

    def play_tone(self, freq: float, duration: float) -> None:
        self._post("/robot/buzzer", {"freq": int(freq), "duration": int(duration)})

    def stop_sound(self) -> None:
        self._post("/robot/buzzer", {"freq": 0, "duration": 0})

    def display(self, text: str) -> None:
        self._post("/robot/display", {"text": str(text)[:256]})

    def clear_display(self) -> None:
        self._post("/robot/display/clear", {})

    # ------------------------------------------------------------------
    # Motor & servo (speed-based)
    # ------------------------------------------------------------------

    def move_forward(self, speed: int) -> None:
        self._post("/robot/motor/forward", {"speed": max(0, min(255, int(speed)))})

    def move_backward(self, speed: int) -> None:
        self._post("/robot/motor/backward", {"speed": max(0, min(255, int(speed)))})

    def motor_turn_left(self, speed: int) -> None:
        self._post("/robot/motor/turn_left", {"speed": max(0, min(255, int(speed)))})

    def motor_turn_right(self, speed: int) -> None:
        self._post("/robot/motor/turn_right", {"speed": max(0, min(255, int(speed)))})

    def stop(self) -> None:
        self._post("/robot/motor/stop", {})

    def set_servo(self, angle: int) -> None:
        self._post("/robot/servo", {"angle": max(0, min(180, int(angle)))})

    # ------------------------------------------------------------------
    # Internal HTTP helpers
    # ------------------------------------------------------------------

    def _post(self, path: str, body: dict[str, Any], timeout: float = _REQUEST_TIMEOUT) -> dict[str, Any]:
        requests = _get_requests()
        url = self._base + path
        try:
            resp = requests.post(url, json=body, timeout=timeout)
            resp.raise_for_status()
            data: dict[str, Any] = resp.json()
        except requests.exceptions.ConnectionError:
            self._connected = False
            raise DriverError(f"ESP32 unreachable at {self._base}") from None
        except requests.exceptions.Timeout:
            self._connected = False
            raise DriverError(f"ESP32 timed out ({url})") from None
        except Exception as exc:  # noqa: BLE001
            raise DriverError(f"ESP32 HTTP error ({url}): {exc}") from exc

        if not data.get("ok"):
            raise DriverError(f"ESP32 returned error for {path}: {data}")

        return data

    def _get(self, path: str, timeout: float = _REQUEST_TIMEOUT) -> dict[str, Any]:
        requests = _get_requests()
        url = self._base + path
        try:
            resp = requests.get(url, timeout=timeout)
            resp.raise_for_status()
            return resp.json()  # type: ignore[no-any-return]
        except requests.exceptions.ConnectionError:
            self._connected = False
            raise DriverError(f"ESP32 unreachable at {self._base}") from None
        except requests.exceptions.Timeout:
            self._connected = False
            raise DriverError(f"ESP32 timed out ({url})") from None
        except Exception as exc:  # noqa: BLE001
            raise DriverError(f"ESP32 HTTP error ({url}): {exc}") from exc
