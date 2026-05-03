"""Hardware Abstraction Layer base class.

Every concrete driver (Arduino, ESP32, …) must subclass HardwareDriver
and implement all abstract methods.  The caller only ever uses this interface,
which means swapping the physical target requires zero changes to higher layers.
"""

from abc import ABC, abstractmethod


class DriverError(RuntimeError):
    """Raised by a driver when a hardware operation fails."""


class HardwareDriver(ABC):
    """Protocol that every robot hardware driver must satisfy."""

    # ------------------------------------------------------------------
    # Lifecycle
    # ------------------------------------------------------------------

    @abstractmethod
    def connect(self) -> None:
        """Open the connection to the hardware device.

        Raises DriverError if the device cannot be reached.
        """

    @abstractmethod
    def disconnect(self) -> None:
        """Close the connection gracefully (best-effort, no exception)."""

    @property
    @abstractmethod
    def connected(self) -> bool:
        """True while the connection is open and healthy."""

    # ------------------------------------------------------------------
    # Motion commands
    # ------------------------------------------------------------------

    @abstractmethod
    def forward(self, distance: float) -> None:
        """Command the robot to move forward *distance* centimetres."""

    @abstractmethod
    def backward(self, distance: float) -> None:
        """Command the robot to move backward *distance* centimetres."""

    @abstractmethod
    def turn_left(self, angle: float) -> None:
        """Command the robot to rotate left *angle* degrees."""

    @abstractmethod
    def turn_right(self, angle: float) -> None:
        """Command the robot to rotate right *angle* degrees."""

    # ------------------------------------------------------------------
    # Sensors
    # ------------------------------------------------------------------

    @abstractmethod
    def get_distance(self) -> float:
        """Return the current ultrasonic sensor reading in centimetres."""

    @abstractmethod
    def get_ultrasonic(self) -> float:
        """Return ultrasonic distance in centimetres (HC-SR04)."""

    @abstractmethod
    def get_ir(self) -> bool:
        """Return True when an IR obstacle sensor detects an object."""

    @abstractmethod
    def get_light(self) -> float:
        """Return ambient light level (0 = dark, 1023 = bright) from an LDR."""

    @abstractmethod
    def get_temperature(self) -> float:
        """Return temperature in degrees Celsius."""

    @abstractmethod
    def get_sound(self) -> bool:
        """Return True when a sound sensor detects a noise."""

    # ------------------------------------------------------------------
    # Output
    # ------------------------------------------------------------------

    @abstractmethod
    def led_on(self) -> None:
        """Turn the on-board LED on."""

    @abstractmethod
    def led_off(self) -> None:
        """Turn the on-board LED off."""

    @abstractmethod
    def set_led_brightness(self, value: int) -> None:
        """Set PWM brightness of the LED (0–255)."""

    @abstractmethod
    def set_led_color(self, r: int, g: int, b: int) -> None:
        """Set RGB LED color channels (each 0–255)."""

    @abstractmethod
    def blink_led(self, times: int, delay_ms: float) -> None:
        """Blink the LED *times* times with *delay_ms* ms between transitions."""

    @abstractmethod
    def fade_led(self, from_val: int, to_val: int) -> None:
        """Fade the LED brightness from *from_val* to *to_val* (0–255)."""

    @abstractmethod
    def play_tone(self, freq: float, duration: float) -> None:
        """Play a tone at *freq* Hz for *duration* milliseconds."""

    @abstractmethod
    def stop_sound(self) -> None:
        """Stop any currently playing tone."""

    @abstractmethod
    def display(self, text: str) -> None:
        """Display *text* on the robot's output (serial, LCD, OLED, …)."""

    @abstractmethod
    def clear_display(self) -> None:
        """Clear the display."""

    # ------------------------------------------------------------------
    # Motor & servo (speed-based)
    # ------------------------------------------------------------------

    @abstractmethod
    def move_forward(self, speed: int) -> None:
        """Drive both motors forward at *speed* (0–255 PWM)."""

    @abstractmethod
    def move_backward(self, speed: int) -> None:
        """Drive both motors backward at *speed* (0–255 PWM)."""

    @abstractmethod
    def motor_turn_left(self, speed: int) -> None:
        """Spin left motor backward and right motor forward at *speed*."""

    @abstractmethod
    def motor_turn_right(self, speed: int) -> None:
        """Spin right motor backward and left motor forward at *speed*."""

    @abstractmethod
    def stop(self) -> None:
        """Stop all motors immediately."""

    @abstractmethod
    def set_servo(self, angle: int) -> None:
        """Set the servo arm to *angle* degrees (0–180)."""
