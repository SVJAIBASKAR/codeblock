"""
ArduinoDriver — Serial communication with hardware.

This module handles low-level serial communication with the Arduino firmware.
The firmware expects simple string commands (newline-terminated) and responds 
with OK, values, or errors.

Command Protocol:
  Movement:  F:<speed>  B:<speed>  L:<speed>  R:<speed>  S
  LED:       LED:<0-255>  LED_ON  LED_OFF  RGB:<r>,<g>,<b>
  Buzzer:    BUZZ:<freq>,<duration>  BUZZ_STOP
  Servo:     SV:<0-180>
  Sensors:   DIST?  IR?  TEMP?  LIGHT?  SOUND?  PING
"""

import serial
import time
from typing import Optional


class ArduinoDriver:
    """Serial communication driver for Arduino hardware."""
    
    def __init__(self, port: str = "/dev/ttyUSB0", baudrate: int = 9600, timeout: float = 2.0):
        """
        Initialize the Arduino driver.
        
        Args:
            port: Serial port (e.g., "/dev/ttyUSB0" on Linux, "COM3" on Windows)
            baudrate: Serial communication speed (default 9600)
            timeout: Read timeout in seconds
        """
        self.port = port
        self.baudrate = baudrate
        self.timeout = timeout
        self.serial_conn: Optional[serial.Serial] = None
        self._is_mock = False  # Flag to indicate simulation mode

    def open(self) -> bool:
        """
        Open serial connection to Arduino.
        
        Returns:
            True if successful, False otherwise
        """
        try:
            self.serial_conn = serial.Serial(
                port=self.port,
                baudrate=self.baudrate,
                timeout=self.timeout
            )
            # Wait for Arduino to initialize
            time.sleep(2)
            # Read and discard any startup messages
            self._flush_input()
            return True
        except serial.SerialException as e:
            print(f"Failed to open serial port {self.port}: {e}")
            return False

    def close(self) -> None:
        """Close serial connection."""
        if self.serial_conn and self.serial_conn.is_open:
            self.serial_conn.close()

    def is_open(self) -> bool:
        """Check if connection is open."""
        return self.serial_conn is not None and self.serial_conn.is_open

    def _flush_input(self) -> None:
        """Discard all pending input data."""
        if self.serial_conn:
            self.serial_conn.reset_input_buffer()

    def send(self, command: str) -> bool:
        """
        Send a command to Arduino.
        
        Args:
            command: Command string (without newline)
            
        Returns:
            True if sent successfully, False otherwise
        """
        if not self.is_open():
            print(f"Serial port not open")
            return False

        try:
            # Add newline and send
            msg = command + "\n"
            self.serial_conn.write(msg.encode())
            self.serial_conn.flush()
            return True
        except serial.SerialException as e:
            print(f"Error sending command: {e}")
            return False

    def read(self, timeout: Optional[float] = None) -> Optional[str]:
        """
        Read response from Arduino.
        
        Args:
            timeout: Read timeout in seconds (uses default if None)
            
        Returns:
            Response string or None if timeout/error
        """
        if not self.is_open():
            return None

        try:
            old_timeout = self.serial_conn.timeout
            if timeout is not None:
                self.serial_conn.timeout = timeout
            
            response = self.serial_conn.readline().decode().strip()
            
            if timeout is not None:
                self.serial_conn.timeout = old_timeout
            
            return response if response else None
        except (serial.SerialException, UnicodeDecodeError) as e:
            print(f"Error reading response: {e}")
            return None

    def send_and_read(self, command: str, timeout: Optional[float] = None) -> Optional[str]:
        """
        Send command and read response in one operation.
        
        Args:
            command: Command to send
            timeout: Read timeout in seconds
            
        Returns:
            Response string or None if error
        """
        if not self.send(command):
            return None
        return self.read(timeout)

    # ─────────────────────────────────────────────────────────────────────
    # Convenience methods for common commands
    # (These are wrappers; actual Robot class methods will call send())
    # ─────────────────────────────────────────────────────────────────────

    def motor_forward(self, speed: int = 200) -> bool:
        """Move forward at given speed (0-255)."""
        return self.send(f"F:{speed}") and self.read() == "OK"

    def motor_backward(self, speed: int = 200) -> bool:
        """Move backward at given speed (0-255)."""
        return self.send(f"B:{speed}") and self.read() == "OK"

    def motor_turn_left(self, speed: int = 200) -> bool:
        """Turn left at given speed (0-255)."""
        return self.send(f"L:{speed}") and self.read() == "OK"

    def motor_turn_right(self, speed: int = 200) -> bool:
        """Turn right at given speed (0-255)."""
        return self.send(f"R:{speed}") and self.read() == "OK"

    def motor_stop(self) -> bool:
        """Stop motors."""
        return self.send("S") and self.read() == "OK"

    def set_led(self, brightness: int = 255) -> bool:
        """Set LED brightness (0-255)."""
        brightness = max(0, min(255, brightness))
        return self.send(f"LED:{brightness}") and self.read() == "OK"

    def set_rgb(self, r: int = 0, g: int = 0, b: int = 0) -> bool:
        """Set RGB LED color (0-255 each)."""
        r = max(0, min(255, r))
        g = max(0, min(255, g))
        b = max(0, min(255, b))
        return self.send(f"RGB:{r},{g},{b}") and self.read() == "OK"

    def play_tone(self, frequency: int = 440, duration: int = 500) -> bool:
        """Play a tone."""
        return self.send(f"BUZZ:{frequency},{duration}") and self.read() == "OK"

    def stop_tone(self) -> bool:
        """Stop tone playback."""
        return self.send("BUZZ_STOP") and self.read() == "OK"

    def set_servo(self, angle: int = 90) -> bool:
        """Set servo angle (0-180)."""
        angle = max(0, min(180, angle))
        return self.send(f"SV:{angle}") and self.read() == "OK"

    def get_distance(self) -> Optional[float]:
        """Get distance from ultrasonic sensor (cm)."""
        response = self.send_and_read("DIST?")
        try:
            return float(response) if response else None
        except ValueError:
            return None

    def get_ir(self) -> Optional[int]:
        """Get IR sensor value (0 or 1)."""
        response = self.send_and_read("IR?")
        try:
            return int(response) if response else None
        except ValueError:
            return None

    def get_temperature(self) -> Optional[float]:
        """Get temperature (°C)."""
        response = self.send_and_read("TEMP?")
        try:
            return float(response) if response else None
        except ValueError:
            return None

    def get_light(self) -> Optional[int]:
        """Get light sensor value (0-1023)."""
        response = self.send_and_read("LIGHT?")
        try:
            return int(response) if response else None
        except ValueError:
            return None

    def get_sound(self) -> Optional[int]:
        """Get sound sensor value (0 or 1)."""
        response = self.send_and_read("SOUND?")
        try:
            return int(response) if response else None
        except ValueError:
            return None

    def ping(self) -> bool:
        """Echo test — check if Arduino is responsive."""
        return self.send_and_read("PING") == "PONG"
