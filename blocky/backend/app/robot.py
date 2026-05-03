from dataclasses import dataclass, field
from typing import Any, Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from driver import ArduinoDriver

# Each entry is a list of (frequency_hz, duration_ms) pairs.
MELODIES: dict[str, list[tuple[int, int]]] = {
    "twinkle": [
        (262, 400), (262, 400), (392, 400), (392, 400),
        (440, 400), (440, 400), (392, 800),
        (349, 400), (349, 400), (330, 400), (330, 400),
        (294, 400), (294, 400), (262, 800),
    ],
    "happy_birthday": [
        (262, 300), (262, 150), (294, 450), (262, 450),
        (349, 450), (330, 900),
        (262, 300), (262, 150), (294, 450), (262, 450),
        (392, 450), (349, 900),
    ],
    "mario": [
        (659, 150), (659, 300), (659, 300),
        (523, 150), (659, 300), (784, 450),
        (392, 450),
    ],
    "scale": [
        (262, 300), (294, 300), (330, 300), (349, 300),
        (392, 300), (440, 300), (494, 300), (523, 300),
    ],
    "alarm": [
        (880, 200), (880, 200), (880, 200), (1047, 600),
    ],
}


@dataclass
class RobotCommand:
    """Log entry for simulation/debugging."""
    name: str
    args: dict[str, Any] = field(default_factory=dict)


class SimulationDriver:
    """Mock driver for simulation mode (stores commands instead of executing)."""

    def __init__(self) -> None:
        self._commands: list[RobotCommand] = []
        self._is_mock = True

    def send(self, command: str) -> bool:
        """Log command but don't execute."""
        # Extract command name and args for logging
        colonIdx = command.find(':')
        cmd_name = command[:colonIdx] if colonIdx > 0 else command
        args_str = command[colonIdx + 1:] if colonIdx > 0 else ""
        self._commands.append(RobotCommand(cmd_name, {"raw": command}))
        return True

    def read(self, timeout: Optional[float] = None) -> Optional[str]:
        """Mock read (for simulation, just return OK)."""
        return "OK"

    def send_and_read(self, command: str, timeout: Optional[float] = None) -> Optional[str]:
        """Send and read in simulation mode."""
        self.send(command)
        return "OK"

    def is_open(self) -> bool:
        """Always open in simulation."""
        return True

    def get_commands(self) -> list[RobotCommand]:
        """Get command log for simulation."""
        return self._commands


class Robot:
    """Safe robot facade exposed to user code.

    The executor exposes this instance, which sends commands to a driver.
    In simulation mode, the driver logs commands. With real hardware, 
    the driver sends them via serial/WiFi to the Arduino firmware.
    """

    def __init__(self, driver: Optional["ArduinoDriver"] = None) -> None:
        # Use simulation driver by default, or accept a real hardware driver
        self.driver = driver if driver else SimulationDriver()
        self._led_state = False
        self._mock_distance = 10.0  # For simulation
        self._mock_temperature = 22.5
        self._mock_light = 512.0

    # ─────────────────────────────────────────────────────────────────────
    # MOVEMENT COMMANDS
    # ─────────────────────────────────────────────────────────────────────

    def forward(self, d: float) -> None:
        """Move forward (distance in time-based units)."""
        s = int(max(0, min(255, 200)))  # Default speed
        self.driver.send(f"F:{s}")
        self.driver.read()

    def backward(self, d: float) -> None:
        """Move backward."""
        s = int(max(0, min(255, 200)))
        self.driver.send(f"B:{s}")
        self.driver.read()

    def turn_left(self, angle: float) -> None:
        """Turn left."""
        s = int(max(0, min(255, 200)))
        self.driver.send(f"L:{s}")
        self.driver.read()

    def turn_right(self, angle: float) -> None:
        """Turn right."""
        s = int(max(0, min(255, 200)))
        self.driver.send(f"R:{s}")
        self.driver.read()

    def move_forward(self, speed: float) -> None:
        """Move forward at specified speed (0-255)."""
        s = int(max(0, min(255, self._number(speed))))
        self.driver.send(f"F:{s}")
        self.driver.read()

    def move_backward(self, speed: float) -> None:
        """Move backward at specified speed (0-255)."""
        s = int(max(0, min(255, self._number(speed))))
        self.driver.send(f"B:{s}")
        self.driver.read()

    def motor_turn_left(self, speed: float) -> None:
        """Turn left at specified speed (0-255)."""
        s = int(max(0, min(255, self._number(speed))))
        self.driver.send(f"L:{s}")
        self.driver.read()

    def motor_turn_right(self, speed: float) -> None:
        """Turn right at specified speed (0-255)."""
        s = int(max(0, min(255, self._number(speed))))
        self.driver.send(f"R:{s}")
        self.driver.read()

    def stop(self) -> None:
        """Stop all motors."""
        self.driver.send("S")
        self.driver.read()

    # ─────────────────────────────────────────────────────────────────────
    # SENSOR QUERIES
    # ─────────────────────────────────────────────────────────────────────

    def get_distance(self) -> float:
        """Get distance from ultrasonic sensor (cm)."""
        response = self.driver.send_and_read("DIST?")
        try:
            if response and hasattr(self.driver, '_is_mock') and self.driver._is_mock:
                return self._mock_distance  # Simulation
            value = float(response) if response else None
            return value if value else self._mock_distance
        except (ValueError, TypeError):
            return self._mock_distance

    def get_ultrasonic(self) -> float:
        """Get ultrasonic distance (alias for get_distance)."""
        return self.get_distance()

    def get_ir(self) -> bool:
        """Get IR obstacle detection."""
        response = self.driver.send_and_read("IR?")
        try:
            return bool(int(response)) if response else False
        except (ValueError, TypeError):
            return False

    def get_light(self) -> float:
        """Get light sensor value (0-1023)."""
        response = self.driver.send_and_read("LIGHT?")
        try:
            if response and hasattr(self.driver, '_is_mock') and self.driver._is_mock:
                return self._mock_light
            value = int(response) if response else None
            return float(value) if value is not None else self._mock_light
        except (ValueError, TypeError):
            return self._mock_light

    def get_temperature(self) -> float:
        """Get temperature (°C)."""
        response = self.driver.send_and_read("TEMP?")
        try:
            if response and hasattr(self.driver, '_is_mock') and self.driver._is_mock:
                return self._mock_temperature
            value = float(response) if response else None
            return value if value else self._mock_temperature
        except (ValueError, TypeError):
            return self._mock_temperature

    def get_sound(self) -> bool:
        """Get sound sensor detection."""
        response = self.driver.send_and_read("SOUND?")
        try:
            return bool(int(response)) if response else False
        except (ValueError, TypeError):
            return False

    # ─────────────────────────────────────────────────────────────────────
    # LED CONTROL
    # ─────────────────────────────────────────────────────────────────────

    def led_on(self) -> None:
        """Turn LED on."""
        self._led_state = True
        self.driver.send("LED_ON")
        self.driver.read()

    def led_off(self) -> None:
        """Turn LED off."""
        self._led_state = False
        self.driver.send("LED_OFF")
        self.driver.read()

    def set_led_brightness(self, value: float) -> None:
        """Set LED brightness (0-255)."""
        v = int(max(0, min(255, self._number(value))))
        self.driver.send(f"LED:{v}")
        self.driver.read()

    def set_led_color(self, r: float, g: float, b: float) -> None:
        """Set RGB LED color."""
        r = int(max(0, min(255, self._number(r))))
        g = int(max(0, min(255, self._number(g))))
        b = int(max(0, min(255, self._number(b))))
        self.driver.send(f"RGB:{r},{g},{b}")
        self.driver.read()

    def blink_led(self, times: float, delay_ms: float) -> None:
        """Blink LED (simulated via multiple on/off commands)."""
        times = int(max(1, min(100, self._number(times))))
        # For now, just turn on and off; hardware could support BLINK: command
        for _ in range(times):
            self.led_on()
            self.led_off()

    def fade_led(self, from_val: float, to_val: float) -> None:
        """Fade LED brightness."""
        from_val = int(max(0, min(255, self._number(from_val))))
        to_val = int(max(0, min(255, self._number(to_val))))
        # Simulate fade with multiple steps
        step = 1 if to_val > from_val else -1
        for brightness in range(from_val, to_val + step, step):
            self.set_led_brightness(brightness)

    # ─────────────────────────────────────────────────────────────────────
    # BUZZER & SOUND
    # ─────────────────────────────────────────────────────────────────────

    def play_tone(self, freq: float, duration: float) -> None:
        """Play a tone."""
        freq = int(max(100, min(3000, self._number(freq))))
        duration = int(max(100, min(10000, self._number(duration))))
        self.driver.send(f"BUZZ:{freq},{duration}")
        self.driver.read()

    def play_melody(self, name: str) -> None:
        """Play a predefined melody."""
        name_str = str(name)
        notes = MELODIES.get(name_str)
        if notes is None:
            raise ValueError(f"Unknown melody: {name_str!r}. Available: {list(MELODIES)}")
        # Play each note in sequence
        for freq, duration in notes:
            self.play_tone(freq, duration)

    def stop_sound(self) -> None:
        """Stop tone playback."""
        self.driver.send("BUZZ_STOP")
        self.driver.read()

    # ─────────────────────────────────────────────────────────────────────
    # SERVO CONTROL
    # ─────────────────────────────────────────────────────────────────────

    def set_servo(self, angle: float) -> None:
        """Set servo angle (0-180)."""
        a = int(max(0, min(180, self._number(angle))))
        self.driver.send(f"SV:{a}")
        self.driver.read()

    # ─────────────────────────────────────────────────────────────────────
    # DISPLAY (legacy, no hardware)
    # ─────────────────────────────────────────────────────────────────────

    def display(self, text: str) -> None:
        """Display text (logged but not executed on hardware)."""
        # log only, no hardware support
        if hasattr(self.driver, '_commands'):
            self.driver._commands.append(RobotCommand("display", {"text": text}))

    def clear_display(self) -> None:
        """Clear display (logged but not executed)."""
        if hasattr(self.driver, '_commands'):
            self.driver._commands.append(RobotCommand("clear_display"))

    # ─────────────────────────────────────────────────────────────────────
    # WAIT (timing)
    # ─────────────────────────────────────────────────────────────────────

    def wait(self, seconds: float) -> None:
        """Wait for specified seconds."""
        import time
        bounded_seconds = min(max(self._number(seconds), 0), 60)
        time.sleep(bounded_seconds)

    # ─────────────────────────────────────────────────────────────────────
    # UTILITY
    # ─────────────────────────────────────────────────────────────────────

    def as_log(self) -> list[dict[str, Any]]:
        """Get command log (for simulation mode debugging)."""
        if hasattr(self.driver, '_commands'):
            return [{"name": cmd.name, "args": cmd.args} for cmd in self.driver._commands]
        return []

    @staticmethod
    def _number(value: float) -> float:
        parsed = float(value)
        if abs(parsed) > 10000:
            raise ValueError("Robot command value is out of range.")
        return parsed
