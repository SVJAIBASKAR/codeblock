"""Unit tests for the Robot model."""
import pytest

from app.robot import Robot


class TestRobot:
    def setup_method(self):
        self.robot = Robot()

    def test_forward_logs_command(self):
        self.robot.forward(10)
        log = self.robot.as_log()
        assert log == [{"name": "forward", "args": {"distance": 10.0}}]

    def test_backward_logs_command(self):
        self.robot.backward(5.5)
        assert self.robot.as_log()[0] == {"name": "backward", "args": {"distance": 5.5}}

    def test_turn_left(self):
        self.robot.turn_left(45)
        assert self.robot.as_log()[0] == {"name": "turn_left", "args": {"angle": 45.0}}

    def test_turn_right(self):
        self.robot.turn_right(180)
        assert self.robot.as_log()[0] == {"name": "turn_right", "args": {"angle": 180.0}}

    def test_get_distance_returns_mock_value(self):
        result = self.robot.get_distance()
        assert result == 10
        assert self.robot.as_log()[0]["name"] == "get_distance"

    def test_led_on_off(self):
        self.robot.led_on()
        self.robot.led_off()
        names = [c["name"] for c in self.robot.as_log()]
        assert names == ["led_on", "led_off"]

    def test_wait_clamped_upper(self):
        self.robot.wait(200)
        assert self.robot.as_log()[0]["args"]["seconds"] == 60.0

    def test_wait_clamped_lower(self):
        self.robot.wait(-10)
        assert self.robot.as_log()[0]["args"]["seconds"] == 0.0

    def test_wait_in_range(self):
        self.robot.wait(2.5)
        assert self.robot.as_log()[0]["args"]["seconds"] == 2.5

    def test_value_too_large_raises(self):
        with pytest.raises(ValueError, match="out of range"):
            self.robot.forward(999999)

    def test_value_string_converted_to_float(self):
        # Generator may produce string '10' from fieldNumber edge cases
        self.robot.forward("10")  # type: ignore[arg-type]
        assert self.robot.as_log()[0]["args"]["distance"] == 10.0

    def test_as_log_returns_copies(self):
        self.robot.forward(5)
        log1 = self.robot.as_log()
        log2 = self.robot.as_log()
        assert log1 == log2

    def test_private_attrs_not_public(self):
        """Ensure BUG-07 fix holds: .commands, .led_state, .mock_distance removed."""
        assert not hasattr(self.robot, "commands")
        assert not hasattr(self.robot, "led_state")
        assert not hasattr(self.robot, "mock_distance")
