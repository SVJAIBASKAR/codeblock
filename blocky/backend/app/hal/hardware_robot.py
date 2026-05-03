"""HardwareRobot — Robot facade that forwards commands to a HAL driver.

It mirrors every method of the simulation Robot so the same executor.py
can use either class without modification.  An asyncio Queue is used for
WebSocket streaming: each command is placed there as it executes so the
frontend receives real-time progress.
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field
from time import sleep
from typing import Any

from app.hal.base import HardwareDriver
from app.robot import MELODIES


@dataclass
class HWCommand:
    name: str
    args: dict[str, Any] = field(default_factory=dict)


class HardwareRobot:
    """Robot facade backed by a real HardwareDriver.

    Parameters
    ----------
    driver:
        A connected HardwareDriver instance.
    event_queue:
        Optional asyncio.Queue.  When provided, each command dict is put
        there immediately so a WebSocket handler can stream it to the UI.
    """

    def __init__(
        self,
        driver: HardwareDriver,
        event_queue: "asyncio.Queue[dict[str, Any]] | None" = None,
    ) -> None:
        self._driver = driver
        self._queue = event_queue
        self.commands: list[HWCommand] = []
        self.mock_distance = 10  # used when driver.get_distance fails gracefully

    # ------------------------------------------------------------------
    # Robot API (mirrors simulation Robot exactly)
    # ------------------------------------------------------------------

    def forward(self, d: float) -> None:
        d = self._number(d)
        self._driver.forward(d)
        self._emit("forward", {"distance": d})

    def backward(self, d: float) -> None:
        d = self._number(d)
        self._driver.backward(d)
        self._emit("backward", {"distance": d})

    def turn_left(self, angle: float) -> None:
        angle = self._number(angle)
        self._driver.turn_left(angle)
        self._emit("turn_left", {"angle": angle})

    def turn_right(self, angle: float) -> None:
        angle = self._number(angle)
        self._driver.turn_right(angle)
        self._emit("turn_right", {"angle": angle})

    def get_distance(self) -> float:
        value = self._driver.get_distance()
        self._emit("get_distance", {"result": value})
        return value

    def get_ultrasonic(self) -> float:
        value = self._driver.get_ultrasonic()
        self._emit("get_ultrasonic", {"result": value})
        return value

    def get_ir(self) -> bool:
        value = self._driver.get_ir()
        self._emit("get_ir", {"result": value})
        return value

    def get_light(self) -> float:
        value = self._driver.get_light()
        self._emit("get_light", {"result": value})
        return value

    def get_temperature(self) -> float:
        value = self._driver.get_temperature()
        self._emit("get_temperature", {"result": value})
        return value

    def get_sound(self) -> bool:
        value = self._driver.get_sound()
        self._emit("get_sound", {"result": value})
        return value

    def led_on(self) -> None:
        self._driver.led_on()
        self._emit("led_on", {})

    def led_off(self) -> None:
        self._driver.led_off()
        self._emit("led_off", {})

    def set_led_brightness(self, value: float) -> None:
        v = int(max(0, min(255, self._number(value))))
        self._driver.set_led_brightness(v)
        self._emit("set_led_brightness", {"value": v})

    def set_led_color(self, r: float, g: float, b: float) -> None:
        ri = int(max(0, min(255, self._number(r))))
        gi = int(max(0, min(255, self._number(g))))
        bi = int(max(0, min(255, self._number(b))))
        self._driver.set_led_color(ri, gi, bi)
        self._emit("set_led_color", {"r": ri, "g": gi, "b": bi})

    def blink_led(self, times: float, delay_ms: float) -> None:
        t = int(max(1, min(100, self._number(times))))
        d = max(10, min(5000, self._number(delay_ms)))
        self._driver.blink_led(t, d)
        self._emit("blink_led", {"times": t, "delay_ms": d})

    def fade_led(self, from_val: float, to_val: float) -> None:
        fv = int(max(0, min(255, self._number(from_val))))
        tv = int(max(0, min(255, self._number(to_val))))
        self._driver.fade_led(fv, tv)
        self._emit("fade_led", {"from_val": fv, "to_val": tv})

    def play_tone(self, freq: float, duration: float) -> None:
        f = max(100, min(3000, self._number(freq)))
        d = max(100, min(10000, self._number(duration)))
        self._driver.play_tone(f, d)
        self._emit("play_tone", {"freq": f, "duration": d})

    def play_melody(self, name: str) -> None:
        notes = MELODIES.get(str(name))
        if notes is None:
            raise ValueError(f"Unknown melody: {name!r}. Available: {list(MELODIES)}")
        self._emit("play_melody", {"name": str(name)})
        for freq, duration in notes:
            self._driver.play_tone(float(freq), float(duration))
            # Small gap between notes so they are audibly distinct.
            sleep(0.025)

    def stop_sound(self) -> None:
        self._driver.stop_sound()
        self._emit("stop_sound", {})

    def display(self, text: str) -> None:
        safe = str(text)[:256]
        self._driver.display(safe)
        self._emit("display", {"text": safe})

    def clear_display(self) -> None:
        self._driver.clear_display()
        self._emit("clear_display", {})

    def move_forward(self, speed: float) -> None:
        s = int(max(0, min(255, self._number(speed))))
        self._driver.move_forward(s)
        self._emit("move_forward", {"speed": s})

    def move_backward(self, speed: float) -> None:
        s = int(max(0, min(255, self._number(speed))))
        self._driver.move_backward(s)
        self._emit("move_backward", {"speed": s})

    def motor_turn_left(self, speed: float) -> None:
        s = int(max(0, min(255, self._number(speed))))
        self._driver.motor_turn_left(s)
        self._emit("motor_turn_left", {"speed": s})

    def motor_turn_right(self, speed: float) -> None:
        s = int(max(0, min(255, self._number(speed))))
        self._driver.motor_turn_right(s)
        self._emit("motor_turn_right", {"speed": s})

    def stop(self) -> None:
        self._driver.stop()
        self._emit("stop", {})

    def set_servo(self, angle: float) -> None:
        a = int(max(0, min(180, self._number(angle))))
        self._driver.set_servo(a)
        self._emit("set_servo", {"angle": a})

    def wait(self, seconds: float) -> None:
        bounded = min(max(self._number(seconds), 0), 5)
        self._emit("wait", {"seconds": bounded})
        sleep(bounded)

    def as_log(self) -> list[dict[str, Any]]:
        return [{"name": c.name, "args": c.args} for c in self.commands]

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _emit(self, name: str, args: dict[str, Any]) -> None:
        cmd = HWCommand(name, args)
        self.commands.append(cmd)
        if self._queue is not None:
            try:
                self._queue.put_nowait({"name": name, "args": args})
            except asyncio.QueueFull:
                pass  # drop if consumer is too slow; non-critical

    @staticmethod
    def _number(value: float) -> float:
        parsed = float(value)
        if abs(parsed) > 10_000:
            raise ValueError("Robot command value is out of range.")
        return parsed
