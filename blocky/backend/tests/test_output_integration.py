"""
End-to-end output block integration tests.

Covers the full pipeline for every output block:
  set_led_brightness, set_led_color, blink_led, fade_led,
  play_tone, stop_sound, display, clear_display

Layers tested:
  1. Robot mock layer       (Robot class)
  2. Executor / sandbox     (execute_code + ALLOWED_ROBOT_METHODS)
  3. ArduinoDriver serial   (mocked serial port)
  4. ESP32Driver HTTP       (mocked requests)
  5. HardwareRobot bridge   (mocked HardwareDriver)

No physical hardware is required — every I/O boundary is mocked.
"""

from __future__ import annotations

import pytest
from unittest.mock import MagicMock, patch, call


# ---------------------------------------------------------------------------
# 1. Robot mock layer
# ---------------------------------------------------------------------------

class TestRobotOutputMethods:

    def setup_method(self):
        from app.robot import Robot
        self.robot = Robot()

    # ── set_led_brightness ───────────────────────────────────────────────────

    def test_set_led_brightness_logs(self):
        self.robot.set_led_brightness(128)
        log = self.robot.as_log()
        assert log == [{"name": "set_led_brightness", "args": {"value": 128}}]

    def test_set_led_brightness_clamps_high(self):
        self.robot.set_led_brightness(300)
        assert self.robot.as_log()[0]["args"]["value"] == 255

    def test_set_led_brightness_clamps_low(self):
        self.robot.set_led_brightness(-50)
        assert self.robot.as_log()[0]["args"]["value"] == 0

    def test_set_led_brightness_zero(self):
        self.robot.set_led_brightness(0)
        assert self.robot.as_log()[0]["args"]["value"] == 0

    # ── set_led_color ────────────────────────────────────────────────────────

    def test_set_led_color_logs(self):
        self.robot.set_led_color(255, 128, 0)
        assert self.robot.as_log() == [
            {"name": "set_led_color", "args": {"r": 255, "g": 128, "b": 0}}
        ]

    def test_set_led_color_clamps_channels(self):
        self.robot.set_led_color(300, -10, 128)
        args = self.robot.as_log()[0]["args"]
        assert args == {"r": 255, "g": 0, "b": 128}

    def test_set_led_color_black(self):
        self.robot.set_led_color(0, 0, 0)
        assert self.robot.as_log()[0]["args"] == {"r": 0, "g": 0, "b": 0}

    # ── blink_led ────────────────────────────────────────────────────────────

    def test_blink_led_logs(self):
        self.robot.blink_led(3, 500)
        assert self.robot.as_log() == [
            {"name": "blink_led", "args": {"times": 3, "delay_ms": 500}}
        ]

    def test_blink_led_clamps_times_high(self):
        self.robot.blink_led(200, 100)
        assert self.robot.as_log()[0]["args"]["times"] == 100

    def test_blink_led_clamps_times_low(self):
        self.robot.blink_led(0, 100)
        assert self.robot.as_log()[0]["args"]["times"] == 1

    def test_blink_led_clamps_delay_high(self):
        self.robot.blink_led(3, 6000)
        assert self.robot.as_log()[0]["args"]["delay_ms"] == 5000

    def test_blink_led_clamps_delay_low(self):
        self.robot.blink_led(3, 1)
        assert self.robot.as_log()[0]["args"]["delay_ms"] == 10

    # ── fade_led ─────────────────────────────────────────────────────────────

    def test_fade_led_logs(self):
        self.robot.fade_led(0, 255)
        assert self.robot.as_log() == [
            {"name": "fade_led", "args": {"from_val": 0, "to_val": 255}}
        ]

    def test_fade_led_reverse(self):
        self.robot.fade_led(255, 0)
        args = self.robot.as_log()[0]["args"]
        assert args == {"from_val": 255, "to_val": 0}

    def test_fade_led_clamps_values(self):
        self.robot.fade_led(-10, 300)
        args = self.robot.as_log()[0]["args"]
        assert args == {"from_val": 0, "to_val": 255}

    # ── play_tone ────────────────────────────────────────────────────────────

    def test_play_tone_logs(self):
        self.robot.play_tone(440, 500)
        assert self.robot.as_log() == [
            {"name": "play_tone", "args": {"freq": 440, "duration": 500}}
        ]

    def test_play_tone_clamps_freq_high(self):
        self.robot.play_tone(5000, 100)
        assert self.robot.as_log()[0]["args"]["freq"] == 3000  # clamped to 3000 Hz max

    def test_play_tone_clamps_freq_low(self):
        self.robot.play_tone(1, 100)
        assert self.robot.as_log()[0]["args"]["freq"] == 100  # clamped to 100 Hz min

    def test_play_tone_clamps_duration(self):
        self.robot.play_tone(440, 9999)
        assert self.robot.as_log()[0]["args"]["duration"] == 9999  # within allowed range

    def test_play_tone_clamps_duration_low(self):
        self.robot.play_tone(440, 5)
        assert self.robot.as_log()[0]["args"]["duration"] == 100  # clamped to 100 ms min

    # ── stop_sound ───────────────────────────────────────────────────────────

    def test_stop_sound_logs(self):
        self.robot.stop_sound()
        assert self.robot.as_log() == [{"name": "stop_sound", "args": {}}]

    # ── display ──────────────────────────────────────────────────────────────

    def test_display_logs(self):
        self.robot.display("Hello, World!")
        assert self.robot.as_log() == [
            {"name": "display", "args": {"text": "Hello, World!"}}
        ]

    def test_display_truncates_long_text(self):
        long_text = "x" * 300
        self.robot.display(long_text)
        assert len(self.robot.as_log()[0]["args"]["text"]) == 256

    def test_display_converts_non_string(self):
        self.robot.display(42)
        assert self.robot.as_log()[0]["args"]["text"] == "42"

    # ── clear_display ────────────────────────────────────────────────────────

    def test_clear_display_logs(self):
        self.robot.clear_display()
        assert self.robot.as_log() == [{"name": "clear_display", "args": {}}]

    # ── method chaining / ordering ───────────────────────────────────────────

    def test_output_command_sequence(self):
        self.robot.set_led_brightness(200)
        self.robot.play_tone(880, 250)
        self.robot.display("Go!")
        self.robot.stop_sound()
        self.robot.clear_display()
        names = [c["name"] for c in self.robot.as_log()]
        assert names == [
            "set_led_brightness", "play_tone", "display", "stop_sound", "clear_display"
        ]


# ---------------------------------------------------------------------------
# 2. Executor sandbox tests
# ---------------------------------------------------------------------------

class TestExecutorOutputMethods:

    def _run(self, code: str):
        from app.executor import execute_code
        return execute_code(code)

    def test_set_led_brightness_via_executor(self):
        result = self._run("robot.set_led_brightness(128)")
        assert result.error is None
        assert result.commands[0]["name"] == "set_led_brightness"
        assert result.commands[0]["args"]["value"] == 128

    def test_set_led_color_via_executor(self):
        result = self._run("robot.set_led_color(255, 0, 128)")
        assert result.error is None
        assert result.commands[0]["name"] == "set_led_color"

    def test_blink_led_via_executor(self):
        result = self._run("robot.blink_led(5, 200)")
        assert result.error is None
        assert result.commands[0]["name"] == "blink_led"
        assert result.commands[0]["args"]["times"] == 5

    def test_fade_led_via_executor(self):
        result = self._run("robot.fade_led(0, 255)")
        assert result.error is None
        assert result.commands[0]["name"] == "fade_led"

    def test_play_tone_via_executor(self):
        result = self._run("robot.play_tone(440, 1000)")
        assert result.error is None
        assert result.commands[0]["name"] == "play_tone"
        assert result.commands[0]["args"]["freq"] == 440

    def test_stop_sound_via_executor(self):
        result = self._run("robot.stop_sound()")
        assert result.error is None
        assert result.commands[0]["name"] == "stop_sound"

    def test_display_via_executor(self):
        result = self._run("robot.display('hello')")
        assert result.error is None
        assert result.commands[0]["name"] == "display"
        assert result.commands[0]["args"]["text"] == "hello"

    def test_clear_display_via_executor(self):
        result = self._run("robot.clear_display()")
        assert result.error is None
        assert result.commands[0]["name"] == "clear_display"

    def test_all_output_allowed_methods_in_sandbox(self):
        """All 8 output methods must be in ALLOWED_ROBOT_METHODS."""
        from app.executor import ALLOWED_ROBOT_METHODS
        for method in [
            "set_led_brightness", "set_led_color", "blink_led", "fade_led",
            "play_tone", "stop_sound", "display", "clear_display",
        ]:
            assert method in ALLOWED_ROBOT_METHODS

    def test_combined_output_program(self):
        code = (
            "robot.set_led_brightness(200)\n"
            "robot.set_led_color(255, 0, 0)\n"
            "robot.blink_led(3, 300)\n"
            "robot.fade_led(0, 200)\n"
            "robot.play_tone(440, 500)\n"
            "robot.stop_sound()\n"
            "robot.display('done')\n"
            "robot.clear_display()\n"
        )
        result = self._run(code)
        assert result.error is None
        names = [c["name"] for c in result.commands]
        assert names == [
            "set_led_brightness", "set_led_color", "blink_led", "fade_led",
            "play_tone", "stop_sound", "display", "clear_display",
        ]


# ---------------------------------------------------------------------------
# 3. ArduinoDriver serial HAL
# ---------------------------------------------------------------------------

class TestArduinoDriverOutputMethods:

    def _make_driver(self, responses: list[str]):
        from app.hal.arduino import ArduinoDriver
        driver = ArduinoDriver("/dev/ttyUSB0")
        mock_serial = MagicMock()
        mock_serial.is_open = True
        responses_encoded = [r.encode() for r in responses]
        mock_serial.readline.side_effect = responses_encoded
        driver._conn = mock_serial
        return driver, mock_serial

    def _sent(self, mock_serial) -> list[str]:
        return [
            call_args[0][0].decode().strip()
            for call_args in mock_serial.write.call_args_list
        ]

    def test_set_led_brightness_sends_pwm(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.set_led_brightness(200)
        assert self._sent(mock) == ["PWM:200"]

    def test_set_led_brightness_clamps(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.set_led_brightness(300)
        assert self._sent(mock) == ["PWM:255"]

    def test_set_led_color_sends_rgb(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.set_led_color(255, 128, 0)
        assert self._sent(mock) == ["RGB:255,128,0"]

    def test_blink_led_sends_blink(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.blink_led(3, 500)
        assert self._sent(mock) == ["BLINK:3,500"]

    def test_fade_led_sends_fade(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.fade_led(0, 255)
        assert self._sent(mock) == ["FADE:0,255"]

    def test_play_tone_sends_buzz(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.play_tone(440, 1000)
        assert self._sent(mock) == ["BUZZ:440,1000"]

    def test_stop_sound_sends_stop(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.stop_sound()
        assert self._sent(mock) == ["STOP"]

    def test_display_sends_disp(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.display("Hello")
        assert self._sent(mock) == ["DISP:Hello"]

    def test_display_strips_newlines(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.display("line1\nline2")
        sent = self._sent(mock)[0]
        assert "\n" not in sent

    def test_clear_display_sends_clrdisp(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.clear_display()
        assert self._sent(mock) == ["CLRDISP"]


# ---------------------------------------------------------------------------
# 4. ESP32Driver HTTP HAL
# ---------------------------------------------------------------------------

class TestESP32DriverOutputMethods:

    def _make_driver(self):
        from app.hal.esp32 import ESP32Driver
        driver = ESP32Driver("192.168.1.42")
        driver._connected = True
        return driver

    def _mock_post(self, driver, expected_path: str, expected_body: dict):
        with patch.object(driver, "_post") as mock_post:
            yield mock_post, expected_path, expected_body

    def test_set_led_brightness_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.set_led_brightness(200)
            mock_post.assert_called_once_with("/led/brightness", {"value": 200})

    def test_set_led_color_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.set_led_color(255, 0, 128)
            mock_post.assert_called_once_with("/led/rgb", {"r": 255, "g": 0, "b": 128})

    def test_blink_led_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.blink_led(3, 400)
            mock_post.assert_called_once_with("/led/blink", {"times": 3, "delay_ms": 400})

    def test_fade_led_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.fade_led(0, 255)
            mock_post.assert_called_once_with("/led/fade", {"from_val": 0, "to_val": 255})

    def test_play_tone_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.play_tone(440, 1000)
            mock_post.assert_called_once_with("/robot/buzzer", {"freq": 440, "duration": 1000})

    def test_stop_sound_posts_zero_freq(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.stop_sound()
            mock_post.assert_called_once_with("/robot/buzzer", {"freq": 0, "duration": 0})

    def test_display_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.display("Hello")
            mock_post.assert_called_once_with("/robot/display", {"text": "Hello"})

    def test_clear_display_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.clear_display()
            mock_post.assert_called_once_with("/robot/display/clear", {})


# ---------------------------------------------------------------------------
# 5. HardwareRobot bridge
# ---------------------------------------------------------------------------

class TestHardwareRobotOutputBridge:

    def _make_hw_robot(self):
        from app.hal.hardware_robot import HardwareRobot
        mock_driver = MagicMock()
        robot = HardwareRobot(mock_driver)
        return robot, mock_driver

    def test_set_led_brightness_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.set_led_brightness(180)
        driver.set_led_brightness.assert_called_once_with(180)

    def test_set_led_color_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.set_led_color(255, 128, 0)
        driver.set_led_color.assert_called_once_with(255, 128, 0)

    def test_blink_led_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.blink_led(3, 500)
        driver.blink_led.assert_called_once_with(3, 500)

    def test_fade_led_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.fade_led(0, 255)
        driver.fade_led.assert_called_once_with(0, 255)

    def test_play_tone_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.play_tone(440, 500)
        driver.play_tone.assert_called_once_with(440.0, 500.0)

    def test_stop_sound_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.stop_sound()
        driver.stop_sound.assert_called_once()

    def test_display_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.display("test")
        driver.display.assert_called_once_with("test")

    def test_clear_display_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.clear_display()
        driver.clear_display.assert_called_once()

    def test_set_led_brightness_clamps_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.set_led_brightness(300)
        driver.set_led_brightness.assert_called_once_with(255)

    def test_display_truncates_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.display("x" * 300)
        args = driver.display.call_args[0][0]
        assert len(args) == 256

    def test_blink_led_clamps_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.blink_led(200, 6000)
        args = driver.blink_led.call_args[0]
        assert args[0] == 100
        assert args[1] == 5000
