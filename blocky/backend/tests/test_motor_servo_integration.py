"""
End-to-end motor & servo integration tests.

Covers the full pipeline for every Motion block:
  move_forward, move_backward, motor_turn_left, motor_turn_right, stop, set_servo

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
from unittest.mock import MagicMock, patch


# ---------------------------------------------------------------------------
# 1. Robot mock layer
# ---------------------------------------------------------------------------

class TestRobotMotorMethods:

    def setup_method(self):
        from app.robot import Robot
        self.robot = Robot()

    # ── move_forward ─────────────────────────────────────────────────────────

    def test_move_forward_logs(self):
        self.robot.move_forward(200)
        assert self.robot.as_log() == [{"name": "move_forward", "args": {"speed": 200}}]

    def test_move_forward_clamps_high(self):
        self.robot.move_forward(300)
        assert self.robot.as_log()[0]["args"]["speed"] == 255

    def test_move_forward_clamps_low(self):
        self.robot.move_forward(-10)
        assert self.robot.as_log()[0]["args"]["speed"] == 0

    def test_move_forward_zero(self):
        self.robot.move_forward(0)
        assert self.robot.as_log()[0]["args"]["speed"] == 0

    def test_move_forward_max(self):
        self.robot.move_forward(255)
        assert self.robot.as_log()[0]["args"]["speed"] == 255

    # ── move_backward ────────────────────────────────────────────────────────

    def test_move_backward_logs(self):
        self.robot.move_backward(150)
        assert self.robot.as_log() == [{"name": "move_backward", "args": {"speed": 150}}]

    def test_move_backward_clamps_high(self):
        self.robot.move_backward(999)
        assert self.robot.as_log()[0]["args"]["speed"] == 255

    def test_move_backward_clamps_low(self):
        self.robot.move_backward(-1)
        assert self.robot.as_log()[0]["args"]["speed"] == 0

    # ── motor_turn_left ──────────────────────────────────────────────────────

    def test_motor_turn_left_logs(self):
        self.robot.motor_turn_left(128)
        assert self.robot.as_log() == [{"name": "motor_turn_left", "args": {"speed": 128}}]

    def test_motor_turn_left_clamps_high(self):
        self.robot.motor_turn_left(400)
        assert self.robot.as_log()[0]["args"]["speed"] == 255

    def test_motor_turn_left_clamps_low(self):
        self.robot.motor_turn_left(-5)
        assert self.robot.as_log()[0]["args"]["speed"] == 0

    # ── motor_turn_right ─────────────────────────────────────────────────────

    def test_motor_turn_right_logs(self):
        self.robot.motor_turn_right(100)
        assert self.robot.as_log() == [{"name": "motor_turn_right", "args": {"speed": 100}}]

    def test_motor_turn_right_clamps_high(self):
        self.robot.motor_turn_right(256)
        assert self.robot.as_log()[0]["args"]["speed"] == 255

    def test_motor_turn_right_clamps_low(self):
        self.robot.motor_turn_right(-100)
        assert self.robot.as_log()[0]["args"]["speed"] == 0

    # ── stop ─────────────────────────────────────────────────────────────────

    def test_stop_logs(self):
        self.robot.stop()
        assert self.robot.as_log() == [{"name": "stop", "args": {}}]

    def test_multiple_stops_log_all(self):
        self.robot.stop()
        self.robot.stop()
        names = [c["name"] for c in self.robot.as_log()]
        assert names == ["stop", "stop"]

    # ── set_servo ────────────────────────────────────────────────────────────

    def test_set_servo_logs(self):
        self.robot.set_servo(90)
        assert self.robot.as_log() == [{"name": "set_servo", "args": {"angle": 90}}]

    def test_set_servo_clamps_high(self):
        self.robot.set_servo(200)
        assert self.robot.as_log()[0]["args"]["angle"] == 180

    def test_set_servo_clamps_low(self):
        self.robot.set_servo(-10)
        assert self.robot.as_log()[0]["args"]["angle"] == 0

    def test_set_servo_zero(self):
        self.robot.set_servo(0)
        assert self.robot.as_log()[0]["args"]["angle"] == 0

    def test_set_servo_max(self):
        self.robot.set_servo(180)
        assert self.robot.as_log()[0]["args"]["angle"] == 180

    def test_set_servo_midpoint(self):
        self.robot.set_servo(90)
        assert self.robot.as_log()[0]["args"]["angle"] == 90

    # ── command sequencing ────────────────────────────────────────────────────

    def test_motion_sequence_order(self):
        self.robot.move_forward(200)
        self.robot.motor_turn_left(128)
        self.robot.stop()
        self.robot.set_servo(45)
        self.robot.move_backward(100)
        self.robot.motor_turn_right(180)
        names = [c["name"] for c in self.robot.as_log()]
        assert names == [
            "move_forward", "motor_turn_left", "stop",
            "set_servo", "move_backward", "motor_turn_right",
        ]

    def test_speed_stored_as_int(self):
        self.robot.move_forward(128.7)
        assert isinstance(self.robot.as_log()[0]["args"]["speed"], int)

    def test_angle_stored_as_int(self):
        self.robot.set_servo(90.9)
        assert isinstance(self.robot.as_log()[0]["args"]["angle"], int)


# ---------------------------------------------------------------------------
# 2. Executor sandbox
# ---------------------------------------------------------------------------

class TestExecutorMotorMethods:

    def _run(self, code: str):
        from app.executor import execute_code
        return execute_code(code)

    def test_move_forward_via_executor(self):
        result = self._run("robot.move_forward(200)")
        assert result.error is None
        assert result.commands[0] == {"name": "move_forward", "args": {"speed": 200}}

    def test_move_backward_via_executor(self):
        result = self._run("robot.move_backward(150)")
        assert result.error is None
        assert result.commands[0]["name"] == "move_backward"

    def test_motor_turn_left_via_executor(self):
        result = self._run("robot.motor_turn_left(128)")
        assert result.error is None
        assert result.commands[0]["name"] == "motor_turn_left"

    def test_motor_turn_right_via_executor(self):
        result = self._run("robot.motor_turn_right(200)")
        assert result.error is None
        assert result.commands[0]["name"] == "motor_turn_right"

    def test_stop_via_executor(self):
        result = self._run("robot.stop()")
        assert result.error is None
        assert result.commands[0] == {"name": "stop", "args": {}}

    def test_set_servo_via_executor(self):
        result = self._run("robot.set_servo(90)")
        assert result.error is None
        assert result.commands[0] == {"name": "set_servo", "args": {"angle": 90}}

    def test_allowed_methods_contains_all_six(self):
        from app.executor import ALLOWED_ROBOT_METHODS
        for method in ("move_forward", "move_backward", "motor_turn_left",
                       "motor_turn_right", "stop", "set_servo"):
            assert method in ALLOWED_ROBOT_METHODS

    def test_motion_sequence_via_executor(self):
        code = (
            "robot.move_forward(200)\n"
            "robot.motor_turn_left(128)\n"
            "robot.stop()\n"
            "robot.set_servo(45)\n"
        )
        result = self._run(code)
        assert result.error is None
        names = [c["name"] for c in result.commands]
        assert names == ["move_forward", "motor_turn_left", "stop", "set_servo"]

    def test_clamping_via_executor(self):
        result = self._run("robot.move_forward(999)")
        assert result.commands[0]["args"]["speed"] == 255

    def test_servo_clamping_via_executor(self):
        result = self._run("robot.set_servo(999)")
        assert result.commands[0]["args"]["angle"] == 180


# ---------------------------------------------------------------------------
# 3. ArduinoDriver serial HAL
# ---------------------------------------------------------------------------

class TestArduinoDriverMotorMethods:

    def _make_driver(self, responses: list[str]):
        """Create an ArduinoDriver with a mocked serial connection."""
        from app.hal.arduino import ArduinoDriver
        driver = ArduinoDriver("/dev/ttyUSB0")
        mock_conn = MagicMock()
        mock_conn.is_open = True
        # Return successive response lines
        mock_conn.readline.side_effect = [r.encode() for r in responses]
        driver._conn = mock_conn
        return driver, mock_conn

    def _sent(self, mock_conn) -> list[str]:
        """Collect all strings that were written to the serial port."""
        result = []
        for call_args in mock_conn.write.call_args_list:
            result.append(call_args[0][0].decode().strip())
        return result

    def test_move_forward_sends_mf(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.move_forward(200)
        assert self._sent(mock) == ["MF:200"]

    def test_move_forward_clamps(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.move_forward(300)
        assert self._sent(mock) == ["MF:255"]

    def test_move_backward_sends_mb(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.move_backward(150)
        assert self._sent(mock) == ["MB:150"]

    def test_move_backward_clamps_low(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.move_backward(-10)
        assert self._sent(mock) == ["MB:0"]

    def test_motor_turn_left_sends_ml(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.motor_turn_left(128)
        assert self._sent(mock) == ["ML:128"]

    def test_motor_turn_right_sends_mr(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.motor_turn_right(100)
        assert self._sent(mock) == ["MR:100"]

    def test_stop_sends_ms(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.stop()
        assert self._sent(mock) == ["MS"]

    def test_set_servo_sends_sv(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.set_servo(90)
        assert self._sent(mock) == ["SV:90"]

    def test_set_servo_clamps_high(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.set_servo(200)
        assert self._sent(mock) == ["SV:180"]

    def test_set_servo_clamps_low(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.set_servo(-5)
        assert self._sent(mock) == ["SV:0"]

    def test_motor_turn_left_clamps(self):
        driver, mock = self._make_driver(["OK\n"])
        driver.motor_turn_left(512)
        assert self._sent(mock) == ["ML:255"]


# ---------------------------------------------------------------------------
# 4. ESP32Driver HTTP HAL
# ---------------------------------------------------------------------------

class TestESP32DriverMotorMethods:

    def _make_driver(self):
        from app.hal.esp32 import ESP32Driver
        driver = ESP32Driver("192.168.1.42")
        driver._connected = True
        return driver

    def test_move_forward_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.move_forward(200)
            mock_post.assert_called_once_with("/robot/motor/forward", {"speed": 200})

    def test_move_forward_clamps(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.move_forward(300)
            mock_post.assert_called_once_with("/robot/motor/forward", {"speed": 255})

    def test_move_backward_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.move_backward(150)
            mock_post.assert_called_once_with("/robot/motor/backward", {"speed": 150})

    def test_move_backward_clamps_low(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.move_backward(-5)
            mock_post.assert_called_once_with("/robot/motor/backward", {"speed": 0})

    def test_motor_turn_left_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.motor_turn_left(128)
            mock_post.assert_called_once_with("/robot/motor/turn_left", {"speed": 128})

    def test_motor_turn_right_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.motor_turn_right(100)
            mock_post.assert_called_once_with("/robot/motor/turn_right", {"speed": 100})

    def test_stop_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.stop()
            mock_post.assert_called_once_with("/robot/motor/stop", {})

    def test_set_servo_posts(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.set_servo(90)
            mock_post.assert_called_once_with("/robot/servo", {"angle": 90})

    def test_set_servo_clamps_high(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.set_servo(200)
            mock_post.assert_called_once_with("/robot/servo", {"angle": 180})

    def test_set_servo_clamps_low(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.set_servo(-10)
            mock_post.assert_called_once_with("/robot/servo", {"angle": 0})

    def test_motor_turn_right_clamps(self):
        driver = self._make_driver()
        with patch.object(driver, "_post") as mock_post:
            driver.motor_turn_right(512)
            mock_post.assert_called_once_with("/robot/motor/turn_right", {"speed": 255})


# ---------------------------------------------------------------------------
# 5. HardwareRobot bridge
# ---------------------------------------------------------------------------

class TestHardwareRobotMotorBridge:

    def _make_hw_robot(self):
        from app.hal.hardware_robot import HardwareRobot
        mock_driver = MagicMock()
        robot = HardwareRobot(mock_driver)
        return robot, mock_driver

    def test_move_forward_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.move_forward(200)
        driver.move_forward.assert_called_once_with(200)

    def test_move_forward_clamps_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.move_forward(300)
        driver.move_forward.assert_called_once_with(255)

    def test_move_backward_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.move_backward(150)
        driver.move_backward.assert_called_once_with(150)

    def test_move_backward_clamps_low_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.move_backward(-50)
        driver.move_backward.assert_called_once_with(0)

    def test_motor_turn_left_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.motor_turn_left(128)
        driver.motor_turn_left.assert_called_once_with(128)

    def test_motor_turn_right_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.motor_turn_right(100)
        driver.motor_turn_right.assert_called_once_with(100)

    def test_stop_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.stop()
        driver.stop.assert_called_once()

    def test_set_servo_delegates(self):
        robot, driver = self._make_hw_robot()
        robot.set_servo(90)
        driver.set_servo.assert_called_once_with(90)

    def test_set_servo_clamps_high_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.set_servo(200)
        driver.set_servo.assert_called_once_with(180)

    def test_set_servo_clamps_low_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.set_servo(-10)
        driver.set_servo.assert_called_once_with(0)

    def test_motor_turn_left_clamps_in_bridge(self):
        robot, driver = self._make_hw_robot()
        robot.motor_turn_left(512)
        driver.motor_turn_left.assert_called_once_with(255)

    def test_motion_events_emitted(self):
        robot, driver = self._make_hw_robot()
        robot.move_forward(200)
        robot.stop()
        robot.set_servo(45)
        names = [c.name for c in robot.commands]
        assert names == ["move_forward", "stop", "set_servo"]

    def test_motion_event_args(self):
        robot, driver = self._make_hw_robot()
        robot.move_forward(200)
        assert robot.commands[0].args == {"speed": 200}

    def test_servo_event_args(self):
        robot, driver = self._make_hw_robot()
        robot.set_servo(135)
        assert robot.commands[0].args == {"angle": 135}

    def test_stop_event_args(self):
        robot, driver = self._make_hw_robot()
        robot.stop()
        assert robot.commands[0].args == {}
