"""Arduino driver — communicates over a serial (USB/UART) connection.

Wire protocol (newline-terminated ASCII strings):
  Host → Arduino             Arduino → Host
  ─────────────────────────  ──────────────────────────────
  F:<cm>\\n                   OK\\n   (or ERR:<msg>\\n)
  B:<cm>\\n                   OK\\n
  L:<deg>\\n                  OK\\n
  R:<deg>\\n                  OK\\n
  MF:<pwm>\\n                 OK\\n   (motor forward, 0-255)
  MB:<pwm>\\n                 OK\\n   (motor backward)
  ML:<pwm>\\n                 OK\\n   (motor turn left)
  MR:<pwm>\\n                 OK\\n   (motor turn right)
  MS\\n                       OK\\n   (motor stop)
  SV:<deg>\\n                 OK\\n   (servo angle, 0-180)
  D?\\n                       D:<cm>\\n
  US?\\n                      US:<cm>\\n
  IR?\\n                      IR:<0|1>\\n
  LDR?\\n                     LDR:<0-1023>\\n
  TEMP?\\n                    TEMP:<celsius>\\n
  SND?\\n                     SND:<0|1>\\n
  LED:1\\n                     OK\\n
  LED:0\\n                     OK\\n
  PWM:<0-255>\\n              OK\\n
  RGB:<r>,<g>,<b>\\n          OK\\n
  BLINK:<n>,<ms>\\n           OK\\n
  FADE:<from>,<to>\\n         OK\\n
  BUZZ:<hz>,<ms>\\n           OK\\n   (play tone; freq 100-3000 Hz)
  STOP\\n                      OK\\n   (stop tone)
  DISP:<text>\\n             OK\\n
  CLRDISP\\n                   OK\\n

pyserial is imported lazily so the backend starts even when the package is
absent (simulation-only mode).  A missing import is converted to DriverError
only when an actual Arduino operation is attempted.
"""

from __future__ import annotations

import logging
import time
from typing import TYPE_CHECKING

from app.hal.base import DriverError, HardwareDriver

logger = logging.getLogger(__name__)

if TYPE_CHECKING:
    import serial as _serial_type  # pragma: no cover


# Seconds to wait for a single response line from the Arduino.
_READ_TIMEOUT = 3.0
# Baud rate — must match the Arduino sketch.
_DEFAULT_BAUD = 9600


def _get_serial():
    """Return the ``serial`` module, raising DriverError if not installed."""
    try:
        import serial  # type: ignore[import]
        return serial
    except ImportError as exc:
        raise DriverError(
            "pyserial is not installed. Run: pip install pyserial"
        ) from exc


class ArduinoDriver(HardwareDriver):
    """Serial-based driver for Arduino boards (Uno, Nano, Mega, …)."""

    def __init__(self, port: str, baud: int = _DEFAULT_BAUD) -> None:
        self._port = port
        self._baud = baud
        self._conn: "_serial_type.Serial | None" = None
        # Timestamp of the last BUZZ send; used to enforce inter-tone gap.
        self._last_buzz_time: float = 0.0

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    def connect(self) -> None:
        serial = _get_serial()
        if self._conn and self._conn.is_open:
            return
        try:
            self._conn = serial.Serial(
                port=self._port,
                baudrate=self._baud,
                timeout=_READ_TIMEOUT,
            )
            # Arduino resets on serial open; wait for it to boot.
            time.sleep(2)
            self._conn.reset_input_buffer()
            # Diagnostic tone: confirms the buzzer circuit is functional.
            try:
                self._cmd("BUZZ:440,150")
            except DriverError as exc:
                logger.warning(
                    "Arduino: diagnostic tone failed (%s) – buzzer may be absent.",
                    exc,
                )
        except serial.SerialException as exc:
            self._conn = None
            raise DriverError(f"Cannot open {self._port}: {exc}") from exc

    def disconnect(self) -> None:
        if self._conn and self._conn.is_open:
            try:
                self._conn.close()
            except Exception:  # noqa: BLE001
                pass
        self._conn = None

    @property
    def connected(self) -> bool:
        return self._conn is not None and self._conn.is_open

    # ------------------------------------------------------------------
    # Motion
    # ------------------------------------------------------------------

    def forward(self, distance: float) -> None:
        self._cmd(f"F:{distance:.2f}")

    def backward(self, distance: float) -> None:
        self._cmd(f"B:{distance:.2f}")

    def turn_left(self, angle: float) -> None:
        self._cmd(f"L:{angle:.2f}")

    def turn_right(self, angle: float) -> None:
        self._cmd(f"R:{angle:.2f}")

    # ------------------------------------------------------------------
    # Sensor
    # ------------------------------------------------------------------

    def get_distance(self) -> float:
        raw = self._cmd("D?", expect_value=True)
        # Expected response: "D:<number>"
        try:
            _prefix, value = raw.split(":", 1)
            return float(value)
        except (ValueError, AttributeError) as exc:
            raise DriverError(f"Unexpected distance response: {raw!r}") from exc

    def get_ultrasonic(self) -> float:
        raw = self._cmd("US?", expect_value=True)
        try:
            _prefix, value = raw.split(":", 1)
            return float(value)
        except (ValueError, AttributeError) as exc:
            raise DriverError(f"Unexpected ultrasonic response: {raw!r}") from exc

    def get_ir(self) -> bool:
        raw = self._cmd("IR?", expect_value=True)
        try:
            _prefix, value = raw.split(":", 1)
            return value.strip() == "1"
        except (ValueError, AttributeError) as exc:
            raise DriverError(f"Unexpected IR response: {raw!r}") from exc

    def get_light(self) -> float:
        raw = self._cmd("LDR?", expect_value=True)
        try:
            _prefix, value = raw.split(":", 1)
            return float(value)
        except (ValueError, AttributeError) as exc:
            raise DriverError(f"Unexpected light response: {raw!r}") from exc

    def get_temperature(self) -> float:
        raw = self._cmd("TEMP?", expect_value=True)
        try:
            _prefix, value = raw.split(":", 1)
            return float(value)
        except (ValueError, AttributeError) as exc:
            raise DriverError(f"Unexpected temperature response: {raw!r}") from exc

    def get_sound(self) -> bool:
        raw = self._cmd("SND?", expect_value=True)
        try:
            _prefix, value = raw.split(":", 1)
            return value.strip() == "1"
        except (ValueError, AttributeError) as exc:
            raise DriverError(f"Unexpected sound response: {raw!r}") from exc

    # ------------------------------------------------------------------
    # Output
    # ------------------------------------------------------------------

    def led_on(self) -> None:
        self._cmd("LED:1")

    def led_off(self) -> None:
        self._cmd("LED:0")

    def set_led_brightness(self, value: int) -> None:
        self._cmd(f"PWM:{max(0, min(255, int(value)))}")

    def set_led_color(self, r: int, g: int, b: int) -> None:
        self._cmd(f"RGB:{r},{g},{b}")

    def blink_led(self, times: int, delay_ms: float) -> None:
        self._cmd(f"BLINK:{times},{int(delay_ms)}")

    def fade_led(self, from_val: int, to_val: int) -> None:
        self._cmd(f"FADE:{from_val},{to_val}")

    def play_tone(self, freq: float, duration: float) -> None:
        # Enforce a minimum 25 ms gap between consecutive tones so the Arduino
        # buzzer has time to settle and notes are audibly distinct.
        elapsed = time.monotonic() - self._last_buzz_time
        if elapsed < 0.025:
            time.sleep(0.025 - elapsed)
        self._cmd(f"BUZZ:{int(freq)},{int(duration)}")
        self._last_buzz_time = time.monotonic()

    def stop_sound(self) -> None:
        self._cmd("STOP")

    def display(self, text: str) -> None:
        # Sanitise: strip newlines to keep the single-line wire protocol intact
        safe = text.replace("\n", " ").replace("\r", "")[:200]
        self._cmd(f"DISP:{safe}")

    def clear_display(self) -> None:
        self._cmd("CLRDISP")

    # ------------------------------------------------------------------
    # Motor & servo (speed-based)
    # ------------------------------------------------------------------

    def move_forward(self, speed: int) -> None:
        self._cmd(f"MF:{max(0, min(255, int(speed)))}")

    def move_backward(self, speed: int) -> None:
        self._cmd(f"MB:{max(0, min(255, int(speed)))}")

    def motor_turn_left(self, speed: int) -> None:
        self._cmd(f"ML:{max(0, min(255, int(speed)))}")

    def motor_turn_right(self, speed: int) -> None:
        self._cmd(f"MR:{max(0, min(255, int(speed)))}")

    def stop(self) -> None:
        self._cmd("MS")

    def set_servo(self, angle: int) -> None:
        self._cmd(f"SV:{max(0, min(180, int(angle)))}")

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _cmd(self, message: str, *, expect_value: bool = False) -> str:
        """Send *message* and return the trimmed response line.

        Parameters
        ----------
        message:
            ASCII command without trailing newline.
        expect_value:
            When True the response is returned as-is.
            When False an "ERR:…" response is turned into DriverError.
        """
        if not self.connected:
            raise DriverError("Arduino is not connected.")
        assert self._conn is not None

        try:
            self._conn.reset_input_buffer()
            self._conn.write(f"{message}\n".encode())
            self._conn.flush()
            raw = self._conn.readline()
        except Exception as exc:  # noqa: BLE001
            self.disconnect()
            raise DriverError(f"Serial I/O error: {exc}") from exc

        response = raw.decode("ascii", errors="replace").strip()
        if not response:
            raise DriverError(f"Arduino did not respond to '{message}' within {_READ_TIMEOUT}s.")

        if response.startswith("ERR:"):
            raise DriverError(f"Arduino returned error: {response[4:]}")

        return response
