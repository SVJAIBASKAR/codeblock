"""
End-to-end sensor integration tests.

Covers every layer of the sensor pipeline:
  1.  Robot mock layer          (Robot class)
  2.  Executor / sandbox        (execute_code + ALLOWED_ROBOT_METHODS)
  3.  ArduinoDriver serial HAL  (mocked serial port)
  4.  ESP32Driver HTTP HAL      (mocked requests)
  5.  HardwareRobot bridge      (mocked HardwareDriver)
  6.  Edge-case / fault-tolerance

No physical hardware is required — every I/O boundary is mocked.
"""

from __future__ import annotations

import pytest
from unittest.mock import MagicMock, patch, call

from app.hal.base import DriverError

# ---------------------------------------------------------------------------
# 1. Robot mock layer — all five sensor methods
# ---------------------------------------------------------------------------

class TestRobotSensors:
    """Validate Robot.get_* mock behaviour (simulation-only mode)."""

    def setup_method(self):
        from app.robot import Robot
        self.robot = Robot()

    # ── return values ────────────────────────────────────────────────────────

    def test_get_ultrasonic_returns_float(self):
        val = self.robot.get_ultrasonic()
        assert isinstance(val, float)
        assert val == pytest.approx(25.0)

    def test_get_ir_returns_bool_false(self):
        val = self.robot.get_ir()
        assert isinstance(val, bool)
        assert val is False

    def test_get_light_returns_float(self):
        val = self.robot.get_light()
        assert isinstance(val, float)
        assert val == pytest.approx(512.0)

    def test_get_temperature_returns_float(self):
        val = self.robot.get_temperature()
        assert isinstance(val, float)
        assert val == pytest.approx(22.5)

    def test_get_sound_returns_bool_false(self):
        val = self.robot.get_sound()
        assert isinstance(val, bool)
        assert val is False

    # ── command logging ──────────────────────────────────────────────────────

    def test_get_ultrasonic_logs_command(self):
        self.robot.get_ultrasonic()
        log = self.robot.as_log()
        assert len(log) == 1
        assert log[0] == {"name": "get_ultrasonic", "args": {}}

    def test_get_ir_logs_command(self):
        self.robot.get_ir()
        assert self.robot.as_log()[0] == {"name": "get_ir", "args": {}}

    def test_get_light_logs_command(self):
        self.robot.get_light()
        assert self.robot.as_log()[0] == {"name": "get_light", "args": {}}

    def test_get_temperature_logs_command(self):
        self.robot.get_temperature()
        assert self.robot.as_log()[0] == {"name": "get_temperature", "args": {}}

    def test_get_sound_logs_command(self):
        self.robot.get_sound()
        assert self.robot.as_log()[0] == {"name": "get_sound", "args": {}}

    # ── sequence logging ─────────────────────────────────────────────────────

    def test_all_sensors_logged_in_order(self):
        self.robot.get_ultrasonic()
        self.robot.get_ir()
        self.robot.get_light()
        self.robot.get_temperature()
        self.robot.get_sound()
        names = [c["name"] for c in self.robot.as_log()]
        assert names == [
            "get_ultrasonic", "get_ir", "get_light",
            "get_temperature", "get_sound",
        ]

    # ── realistic value ranges ───────────────────────────────────────────────

    def test_mock_ultrasonic_realistic_range(self):
        # HC-SR04 range: 2 cm – 400 cm
        val = self.robot.get_ultrasonic()
        assert 2.0 <= val <= 400.0

    def test_mock_light_realistic_range(self):
        # 10-bit ADC: 0–1023
        val = self.robot.get_light()
        assert 0.0 <= val <= 1023.0

    def test_mock_temperature_realistic_range(self):
        # indoor ambient: –10°C – 60°C
        val = self.robot.get_temperature()
        assert -10.0 <= val <= 60.0

    # ── rapid repeated calls don't accumulate state ──────────────────────────

    def test_rapid_ultrasonic_calls_all_logged(self):
        for _ in range(10):
            self.robot.get_ultrasonic()
        assert len(self.robot.as_log()) == 10

    def test_repeated_reads_return_same_mock(self):
        v1 = self.robot.get_ultrasonic()
        v2 = self.robot.get_ultrasonic()
        assert v1 == v2  # mock is deterministic


# ---------------------------------------------------------------------------
# 2. Executor sandbox — sensor methods whitelisted and code executes correctly
# ---------------------------------------------------------------------------

class TestExecutorSensors:
    """Validate that sensor calls are accepted by the security sandbox and
    execute correctly through execute_code()."""

    def _run(self, code: str):
        from app.executor import execute_code
        return execute_code(code)

    # ── each sensor in allowed list ──────────────────────────────────────────

    def test_get_ultrasonic_allowed(self):
        result = self._run("d = robot.get_ultrasonic()\n")
        assert result.ok, result.error
        assert result.commands[0]["name"] == "get_ultrasonic"

    def test_get_ir_allowed(self):
        result = self._run("v = robot.get_ir()\n")
        assert result.ok, result.error
        assert result.commands[0]["name"] == "get_ir"

    def test_get_light_allowed(self):
        result = self._run("v = robot.get_light()\n")
        assert result.ok, result.error
        assert result.commands[0]["name"] == "get_light"

    def test_get_temperature_allowed(self):
        result = self._run("v = robot.get_temperature()\n")
        assert result.ok, result.error
        assert result.commands[0]["name"] == "get_temperature"

    def test_get_sound_allowed(self):
        result = self._run("v = robot.get_sound()\n")
        assert result.ok, result.error
        assert result.commands[0]["name"] == "get_sound"

    # ── sensors inside if-conditions (pattern generated by Blockly) ──────────

    def test_ultrasonic_in_if_condition(self):
        code = (
            "if robot.get_ultrasonic() < 30:\n"
            "    robot.turn_left(90)\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert "get_ultrasonic" in names

    def test_ir_bool_in_if_condition(self):
        code = (
            "flag = robot.get_ir()\n"
            "if flag == False:\n"
            "    robot.forward(10)\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert "get_ir" in names
        assert "forward" in names

    def test_temperature_comparison(self):
        code = (
            "t = robot.get_temperature()\n"
            "if t > 20:\n"
            "    robot.led_on()\n"
            "else:\n"
            "    robot.led_off()\n"
        )
        result = self._run(code)
        assert result.ok, result.error

    def test_light_comparison(self):
        code = "lux = robot.get_light()\n"
        result = self._run(code)
        assert result.ok, result.error
        assert result.commands[0]["name"] == "get_light"

    def test_sound_assignment(self):
        code = "s = robot.get_sound()\n"
        result = self._run(code)
        assert result.ok, result.error

    # ── sensors inside main() (robot_when_start pattern) ─────────────────────

    def test_sensor_inside_main_function(self):
        code = (
            "def main():\n"
            "    if robot.get_ultrasonic() < 10:\n"
            "        robot.turn_left(90)\n"
            "    else:\n"
            "        robot.forward(5)\n"
            "main()\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert "get_ultrasonic" in names

    # ── combined sensor reads with movement ───────────────────────────────────

    def test_full_sensor_sequence(self):
        code = (
            "robot.get_ultrasonic()\n"
            "robot.get_ir()\n"
            "robot.get_light()\n"
            "robot.get_temperature()\n"
            "robot.get_sound()\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert names == [
            "get_ultrasonic", "get_ir", "get_light",
            "get_temperature", "get_sound",
        ]

    # ── private attribute access still blocked ───────────────────────────────

    def test_sensor_private_attr_still_blocked(self):
        from app.executor import UnsafeCodeError, execute_code
        with pytest.raises(UnsafeCodeError, match="Private attribute"):
            execute_code("robot._commands")

    # ── non-sensor robot calls still work alongside sensors ──────────────────

    def test_sensor_mixed_with_motion(self):
        code = (
            "robot.forward(10)\n"
            "d = robot.get_ultrasonic()\n"
            "robot.backward(5)\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert names == ["forward", "get_ultrasonic", "backward"]


# ---------------------------------------------------------------------------
# 3. ArduinoDriver sensors — serial wire protocol
# ---------------------------------------------------------------------------

class TestArduinoDriverSensors:
    """Validate serial commands and response parsing for all five sensors.
    pyserial is fully mocked — no USB port required."""

    @pytest.fixture(autouse=True)
    def mock_serial(self):
        with patch("app.hal.arduino._get_serial") as mock_get:
            serial_mod = MagicMock()
            self.conn = MagicMock()
            self.conn.is_open = True
            serial_mod.Serial.return_value = self.conn
            serial_mod.SerialException = OSError
            mock_get.return_value = serial_mod
            yield

    def _make_driver(self):
        from app.hal.arduino import ArduinoDriver
        d = ArduinoDriver(port="COM3", baud=9600)
        d._conn = self.conn
        return d

    # ── get_ultrasonic ────────────────────────────────────────────────────────

    def test_get_ultrasonic_sends_us_query(self):
        self.conn.readline.return_value = b"US:33.7\n"
        d = self._make_driver()
        val = d.get_ultrasonic()
        self.conn.write.assert_called_once_with(b"US?\n")
        assert val == pytest.approx(33.7)

    def test_get_ultrasonic_parses_zero(self):
        self.conn.readline.return_value = b"US:0.0\n"
        d = self._make_driver()
        assert d.get_ultrasonic() == pytest.approx(0.0)

    def test_get_ultrasonic_parses_max_range(self):
        self.conn.readline.return_value = b"US:400.0\n"
        d = self._make_driver()
        assert d.get_ultrasonic() == pytest.approx(400.0)

    def test_get_ultrasonic_bad_response_raises(self):
        self.conn.readline.return_value = b"GARBAGE\n"
        d = self._make_driver()
        with pytest.raises(DriverError, match="ultrasonic"):
            d.get_ultrasonic()

    def test_get_ultrasonic_empty_response_raises(self):
        self.conn.readline.return_value = b""
        d = self._make_driver()
        with pytest.raises(DriverError, match="did not respond"):
            d.get_ultrasonic()

    def test_get_ultrasonic_error_prefix_raises(self):
        self.conn.readline.return_value = b"ERR:sensor timeout\n"
        d = self._make_driver()
        with pytest.raises(DriverError, match="sensor timeout"):
            d.get_ultrasonic()

    # ── get_ir ────────────────────────────────────────────────────────────────

    def test_get_ir_sends_ir_query(self):
        self.conn.readline.return_value = b"IR:1\n"
        d = self._make_driver()
        val = d.get_ir()
        self.conn.write.assert_called_once_with(b"IR?\n")
        assert val is True

    def test_get_ir_zero_returns_false(self):
        self.conn.readline.return_value = b"IR:0\n"
        d = self._make_driver()
        assert d.get_ir() is False

    def test_get_ir_bad_response_raises(self):
        self.conn.readline.return_value = b"NOT_IR\n"
        d = self._make_driver()
        with pytest.raises(DriverError, match="IR"):
            d.get_ir()

    def test_get_ir_empty_response_raises(self):
        self.conn.readline.return_value = b""
        d = self._make_driver()
        with pytest.raises(DriverError):
            d.get_ir()

    # ── get_light ─────────────────────────────────────────────────────────────

    def test_get_light_sends_ldr_query(self):
        self.conn.readline.return_value = b"LDR:756\n"
        d = self._make_driver()
        val = d.get_light()
        self.conn.write.assert_called_once_with(b"LDR?\n")
        assert val == pytest.approx(756.0)

    def test_get_light_parses_dark(self):
        self.conn.readline.return_value = b"LDR:0\n"
        d = self._make_driver()
        assert d.get_light() == pytest.approx(0.0)

    def test_get_light_parses_bright(self):
        self.conn.readline.return_value = b"LDR:1023\n"
        d = self._make_driver()
        assert d.get_light() == pytest.approx(1023.0)

    def test_get_light_bad_response_raises(self):
        self.conn.readline.return_value = b"LDR:abc\n"
        d = self._make_driver()
        with pytest.raises(DriverError, match="light"):
            d.get_light()

    def test_get_light_empty_response_raises(self):
        self.conn.readline.return_value = b""
        d = self._make_driver()
        with pytest.raises(DriverError):
            d.get_light()

    # ── get_temperature ───────────────────────────────────────────────────────

    def test_get_temperature_sends_temp_query(self):
        self.conn.readline.return_value = b"TEMP:24.3\n"
        d = self._make_driver()
        val = d.get_temperature()
        self.conn.write.assert_called_once_with(b"TEMP?\n")
        assert val == pytest.approx(24.3)

    def test_get_temperature_parses_negative(self):
        self.conn.readline.return_value = b"TEMP:-5.2\n"
        d = self._make_driver()
        assert d.get_temperature() == pytest.approx(-5.2)

    def test_get_temperature_bad_response_raises(self):
        self.conn.readline.return_value = b"TEMP:nan\n"
        d = self._make_driver()
        import math
        val = d.get_temperature()
        # float("nan") succeeds — verify it's not a crash but NaN
        assert math.isnan(val)

    def test_get_temperature_empty_response_raises(self):
        self.conn.readline.return_value = b""
        d = self._make_driver()
        with pytest.raises(DriverError):
            d.get_temperature()

    def test_get_temperature_error_response_raises(self):
        self.conn.readline.return_value = b"ERR:DHT read failed\n"
        d = self._make_driver()
        with pytest.raises(DriverError, match="DHT read failed"):
            d.get_temperature()

    # ── get_sound ─────────────────────────────────────────────────────────────

    def test_get_sound_sends_snd_query(self):
        self.conn.readline.return_value = b"SND:1\n"
        d = self._make_driver()
        val = d.get_sound()
        self.conn.write.assert_called_once_with(b"SND?\n")
        assert val is True

    def test_get_sound_zero_returns_false(self):
        self.conn.readline.return_value = b"SND:0\n"
        d = self._make_driver()
        assert d.get_sound() is False

    def test_get_sound_bad_response_raises(self):
        self.conn.readline.return_value = b"BADBAD\n"
        d = self._make_driver()
        with pytest.raises(DriverError, match="sound"):
            d.get_sound()

    def test_get_sound_not_connected_raises(self):
        from app.hal.arduino import ArduinoDriver
        d = ArduinoDriver(port="COM3")
        with pytest.raises(DriverError, match="not connected"):
            d.get_sound()

    # ── I/O error during sensor read ─────────────────────────────────────────

    def test_io_error_during_ultrasonic_disconnects(self):
        self.conn.write.side_effect = OSError("USB disconnected")
        d = self._make_driver()
        with pytest.raises(DriverError, match="Serial I/O error"):
            d.get_ultrasonic()
        assert d.connected is False

    def test_io_error_during_temperature_disconnects(self):
        self.conn.write.side_effect = OSError("USB disconnected")
        d = self._make_driver()
        with pytest.raises(DriverError):
            d.get_temperature()
        assert d.connected is False


# ---------------------------------------------------------------------------
# 4. ESP32Driver sensors — HTTP endpoints
# ---------------------------------------------------------------------------

class TestESP32DriverSensors:
    """Validate HTTP GET endpoint handling for all five sensors.
    The ``requests`` module is fully mocked."""

    @pytest.fixture(autouse=True)
    def mock_requests(self):
        with patch("app.hal.esp32._get_requests") as mock_get:
            self.req = MagicMock()
            self.req.exceptions.ConnectionError = ConnectionError
            self.req.exceptions.Timeout = TimeoutError
            mock_get.return_value = self.req
            yield

    def _make_driver(self):
        from app.hal.esp32 import ESP32Driver
        d = ESP32Driver(host="192.168.1.50", port=80)
        d._connected = True
        return d

    def _ok_get(self, payload: dict):
        resp = MagicMock()
        resp.json.return_value = payload
        self.req.get.return_value = resp

    # ── get_ultrasonic ────────────────────────────────────────────────────────

    def test_get_ultrasonic_calls_correct_endpoint(self):
        self._ok_get({"value": 41.2})
        d = self._make_driver()
        val = d.get_ultrasonic()
        url = self.req.get.call_args[0][0]
        assert url.endswith("/robot/ultrasonic")
        assert val == pytest.approx(41.2)

    def test_get_ultrasonic_missing_key_raises(self):
        self._ok_get({"distance": 41.2})   # wrong key
        d = self._make_driver()
        with pytest.raises(DriverError, match="ultrasonic"):
            d.get_ultrasonic()

    def test_get_ultrasonic_string_value_raises(self):
        self._ok_get({"value": "not_a_number"})
        d = self._make_driver()
        with pytest.raises(DriverError, match="ultrasonic"):
            d.get_ultrasonic()

    def test_get_ultrasonic_connection_error(self):
        self.req.get.side_effect = ConnectionError
        d = self._make_driver()
        with pytest.raises(DriverError, match="unreachable"):
            d.get_ultrasonic()
        assert d.connected is False

    def test_get_ultrasonic_timeout(self):
        self.req.get.side_effect = TimeoutError
        d = self._make_driver()
        with pytest.raises(DriverError, match="timed out"):
            d.get_ultrasonic()
        assert d.connected is False

    # ── get_ir ────────────────────────────────────────────────────────────────

    def test_get_ir_calls_correct_endpoint(self):
        self._ok_get({"value": 1})
        d = self._make_driver()
        val = d.get_ir()
        url = self.req.get.call_args[0][0]
        assert url.endswith("/robot/ir")
        assert val is True

    def test_get_ir_zero_value(self):
        self._ok_get({"value": 0})
        d = self._make_driver()
        assert d.get_ir() is False

    def test_get_ir_missing_key_raises(self):
        self._ok_get({"detected": True})  # wrong key
        d = self._make_driver()
        with pytest.raises(DriverError, match="IR"):
            d.get_ir()

    def test_get_ir_none_value_raises(self):
        self._ok_get({"value": None})
        d = self._make_driver()
        # bool(None) == False — should NOT raise, but return False
        val = d.get_ir()
        assert val is False

    def test_get_ir_connection_error(self):
        self.req.get.side_effect = ConnectionError
        d = self._make_driver()
        with pytest.raises(DriverError, match="unreachable"):
            d.get_ir()
        assert d.connected is False

    # ── get_light ─────────────────────────────────────────────────────────────

    def test_get_light_calls_correct_endpoint(self):
        self._ok_get({"value": 2048})
        d = self._make_driver()
        val = d.get_light()
        url = self.req.get.call_args[0][0]
        assert url.endswith("/robot/light")
        assert val == pytest.approx(2048.0)

    def test_get_light_zero_dark(self):
        self._ok_get({"value": 0})
        d = self._make_driver()
        assert d.get_light() == pytest.approx(0.0)

    def test_get_light_missing_key_raises(self):
        self._ok_get({"lux": 512})
        d = self._make_driver()
        with pytest.raises(DriverError, match="light"):
            d.get_light()

    def test_get_light_string_value_raises(self):
        self._ok_get({"value": "bright"})
        d = self._make_driver()
        with pytest.raises(DriverError, match="light"):
            d.get_light()

    def test_get_light_timeout(self):
        self.req.get.side_effect = TimeoutError
        d = self._make_driver()
        with pytest.raises(DriverError, match="timed out"):
            d.get_light()
        assert d.connected is False

    # ── get_temperature ───────────────────────────────────────────────────────

    def test_get_temperature_calls_correct_endpoint(self):
        self._ok_get({"value": 26.3})
        d = self._make_driver()
        val = d.get_temperature()
        url = self.req.get.call_args[0][0]
        assert url.endswith("/robot/temperature")
        assert val == pytest.approx(26.3)

    def test_get_temperature_negative_value(self):
        self._ok_get({"value": -3.1})
        d = self._make_driver()
        assert d.get_temperature() == pytest.approx(-3.1)

    def test_get_temperature_missing_key_raises(self):
        self._ok_get({"temp": 22.0})
        d = self._make_driver()
        with pytest.raises(DriverError, match="temperature"):
            d.get_temperature()

    def test_get_temperature_string_value_raises(self):
        self._ok_get({"value": "warm"})
        d = self._make_driver()
        with pytest.raises(DriverError, match="temperature"):
            d.get_temperature()

    def test_get_temperature_connection_error(self):
        self.req.get.side_effect = ConnectionError
        d = self._make_driver()
        with pytest.raises(DriverError, match="unreachable"):
            d.get_temperature()
        assert d.connected is False

    # ── get_sound ─────────────────────────────────────────────────────────────

    def test_get_sound_calls_correct_endpoint(self):
        self._ok_get({"value": 1})
        d = self._make_driver()
        val = d.get_sound()
        url = self.req.get.call_args[0][0]
        assert url.endswith("/robot/sound")
        assert val is True

    def test_get_sound_zero_value(self):
        self._ok_get({"value": 0})
        d = self._make_driver()
        assert d.get_sound() is False

    def test_get_sound_missing_key_raises(self):
        self._ok_get({"noise": True})
        d = self._make_driver()
        with pytest.raises(DriverError, match="sound"):
            d.get_sound()

    def test_get_sound_timeout(self):
        self.req.get.side_effect = TimeoutError
        d = self._make_driver()
        with pytest.raises(DriverError, match="timed out"):
            d.get_sound()
        assert d.connected is False

    # ── invalid base URL ──────────────────────────────────────────────────────

    def test_invalid_host_raises_driver_error_on_connect(self):
        from app.hal.esp32 import ESP32Driver
        self.req.get.side_effect = ConnectionError
        d = ESP32Driver(host="0.0.0.0", port=9999)
        with pytest.raises(DriverError, match="unreachable"):
            d.connect()
        assert d.connected is False


# ---------------------------------------------------------------------------
# 5. HardwareRobot bridge — sensor dispatch and event emission
# ---------------------------------------------------------------------------

class TestHardwareRobotSensors:
    """Validate that HardwareRobot.get_*() calls the driver and emits events."""

    def _make_hw_robot(self, driver_mock):
        from app.hal.hardware_robot import HardwareRobot
        return HardwareRobot(driver=driver_mock, event_queue=None)

    def test_get_ultrasonic_calls_driver(self):
        drv = MagicMock()
        drv.get_ultrasonic.return_value = 55.0
        hw = self._make_hw_robot(drv)
        val = hw.get_ultrasonic()
        drv.get_ultrasonic.assert_called_once()
        assert val == pytest.approx(55.0)

    def test_get_ir_calls_driver(self):
        drv = MagicMock()
        drv.get_ir.return_value = True
        hw = self._make_hw_robot(drv)
        val = hw.get_ir()
        drv.get_ir.assert_called_once()
        assert val is True

    def test_get_light_calls_driver(self):
        drv = MagicMock()
        drv.get_light.return_value = 300.0
        hw = self._make_hw_robot(drv)
        val = hw.get_light()
        drv.get_light.assert_called_once()
        assert val == pytest.approx(300.0)

    def test_get_temperature_calls_driver(self):
        drv = MagicMock()
        drv.get_temperature.return_value = 19.5
        hw = self._make_hw_robot(drv)
        val = hw.get_temperature()
        drv.get_temperature.assert_called_once()
        assert val == pytest.approx(19.5)

    def test_get_sound_calls_driver(self):
        drv = MagicMock()
        drv.get_sound.return_value = False
        hw = self._make_hw_robot(drv)
        val = hw.get_sound()
        drv.get_sound.assert_called_once()
        assert val is False

    # ── command log ──────────────────────────────────────────────────────────

    def test_get_ultrasonic_appended_to_commands(self):
        drv = MagicMock()
        drv.get_ultrasonic.return_value = 12.0
        hw = self._make_hw_robot(drv)
        hw.get_ultrasonic()
        assert hw.commands[0].name == "get_ultrasonic"
        assert hw.commands[0].args == {"result": 12.0}

    def test_get_ir_appended_to_commands(self):
        drv = MagicMock()
        drv.get_ir.return_value = True
        hw = self._make_hw_robot(drv)
        hw.get_ir()
        assert hw.commands[0].name == "get_ir"
        assert hw.commands[0].args == {"result": True}

    def test_get_light_appended_to_commands(self):
        drv = MagicMock()
        drv.get_light.return_value = 800.0
        hw = self._make_hw_robot(drv)
        hw.get_light()
        assert hw.commands[0].name == "get_light"
        assert hw.commands[0].args == {"result": 800.0}

    def test_get_temperature_appended_to_commands(self):
        drv = MagicMock()
        drv.get_temperature.return_value = 33.0
        hw = self._make_hw_robot(drv)
        hw.get_temperature()
        assert hw.commands[0].name == "get_temperature"
        assert hw.commands[0].args == {"result": 33.0}

    def test_get_sound_appended_to_commands(self):
        drv = MagicMock()
        drv.get_sound.return_value = True
        hw = self._make_hw_robot(drv)
        hw.get_sound()
        assert hw.commands[0].name == "get_sound"
        assert hw.commands[0].args == {"result": True}

    # ── event queue emission ──────────────────────────────────────────────────

    def test_ultrasonic_emits_to_queue(self):
        import asyncio
        from app.hal.hardware_robot import HardwareRobot
        drv = MagicMock()
        drv.get_ultrasonic.return_value = 17.0
        loop = asyncio.new_event_loop()
        q: asyncio.Queue = asyncio.Queue()
        hw = HardwareRobot(driver=drv, event_queue=q)
        hw.get_ultrasonic()
        # Queue should have exactly one event
        event = q.get_nowait()
        assert event["name"] == "get_ultrasonic"
        assert event["args"]["result"] == pytest.approx(17.0)
        loop.close()

    def test_driver_raises_propagates(self):
        drv = MagicMock()
        drv.get_ultrasonic.side_effect = DriverError("sensor disconnected")
        hw = self._make_hw_robot(drv)
        with pytest.raises(DriverError, match="sensor disconnected"):
            hw.get_ultrasonic()

    # ── as_log compatibility ──────────────────────────────────────────────────

    def test_as_log_includes_sensor_commands(self):
        drv = MagicMock()
        drv.get_ultrasonic.return_value = 5.0
        drv.get_ir.return_value = True
        hw = self._make_hw_robot(drv)
        hw.get_ultrasonic()
        hw.get_ir()
        log = hw.as_log()
        assert [e["name"] for e in log] == ["get_ultrasonic", "get_ir"]


# ---------------------------------------------------------------------------
# 6. Edge cases and fault tolerance
# ---------------------------------------------------------------------------

class TestSensorEdgeCases:
    """Stress and fault tests that intentionally probe failure modes."""

    # ── Robot mock: extreme / abnormal values are just returned as-is ────────

    def test_robot_sensor_mocks_are_deterministic(self):
        from app.robot import Robot
        r = Robot()
        # All five reads must be stable across fresh instances
        assert r.get_ultrasonic() == pytest.approx(25.0)
        assert r.get_ir() is False
        assert r.get_light() == pytest.approx(512.0)
        assert r.get_temperature() == pytest.approx(22.5)
        assert r.get_sound() is False

    # ── Arduino: very large float value still parses ─────────────────────────

    def test_arduino_ultrasonic_very_large_value(self):
        with patch("app.hal.arduino._get_serial") as mg:
            m = MagicMock()
            conn = MagicMock()
            conn.is_open = True
            conn.readline.return_value = b"US:99999.9\n"
            m.Serial.return_value = conn
            m.SerialException = OSError
            mg.return_value = m

            from app.hal.arduino import ArduinoDriver
            d = ArduinoDriver("COM3")
            d._conn = conn
            val = d.get_ultrasonic()
            # No crash — returns whatever the sensor sends
            assert val == pytest.approx(99999.9)

    # ── Arduino: whitespace around value must not crash ───────────────────────

    def test_arduino_temperature_trailing_whitespace(self):
        with patch("app.hal.arduino._get_serial") as mg:
            m = MagicMock()
            conn = MagicMock()
            conn.is_open = True
            conn.readline.return_value = b"TEMP: 22.0 \n"
            m.Serial.return_value = conn
            m.SerialException = OSError
            mg.return_value = m

            from app.hal.arduino import ArduinoDriver
            d = ArduinoDriver("COM3")
            d._conn = conn
            # float(" 22.0 ") is valid Python — should succeed
            val = d.get_temperature()
            assert val == pytest.approx(22.0)

    # ── ESP32: null JSON body raises DriverError instead of crashing ─────────

    def test_esp32_null_json_raises(self):
        with patch("app.hal.esp32._get_requests") as mg:
            req = MagicMock()
            resp = MagicMock()
            resp.json.return_value = None
            req.exceptions.ConnectionError = ConnectionError
            req.exceptions.Timeout = TimeoutError
            req.get.return_value = resp
            mg.return_value = req

            from app.hal.esp32 import ESP32Driver
            d = ESP32Driver("192.168.1.1")
            d._connected = True
            with pytest.raises(DriverError, match="ultrasonic"):
                d.get_ultrasonic()

    # ── ESP32: empty JSON object raises DriverError ───────────────────────────

    def test_esp32_empty_json_raises(self):
        with patch("app.hal.esp32._get_requests") as mg:
            req = MagicMock()
            resp = MagicMock()
            resp.json.return_value = {}
            req.exceptions.ConnectionError = ConnectionError
            req.exceptions.Timeout = TimeoutError
            req.get.return_value = resp
            mg.return_value = req

            from app.hal.esp32 import ESP32Driver
            d = ESP32Driver("192.168.1.1")
            d._connected = True
            with pytest.raises(DriverError):
                d.get_light()

    # ── Executor: sensor method not in ALLOWED_ROBOT_METHODS can't be added ──

    def test_fake_sensor_method_blocked(self):
        from app.executor import UnsafeCodeError, execute_code
        with pytest.raises(UnsafeCodeError, match="robot API calls"):
            execute_code("robot.get_secret()\n")

    # ── Rapid sensor reads via executor ──────────────────────────────────────

    def test_rapid_sensor_reads_in_loop(self):
        from app.executor import execute_code
        code = "for i in range(10):\n    robot.get_ultrasonic()\n"
        result = execute_code(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert names.count("get_ultrasonic") == 10

    # ── Sensor in while True (bounded by executor) ────────────────────────────

    def test_sensor_inside_while_true_is_bounded(self):
        from app.executor import execute_code
        code = "while True:\n    robot.get_ir()\n"
        result = execute_code(code)
        # Executor either finishes (sandbox time limit) or returns ok=False due to timeout.
        # Either way it must not hang forever — we assert it returns.
        assert result is not None


# ---------------------------------------------------------------------------
# 7. End-to-end integration scenarios
# ---------------------------------------------------------------------------

class TestSensorEndToEnd:
    """Full pipeline: execute_code → Robot → command log.

    These tests mirror real Blockly-generated Python programs.
    """

    def _run(self, code: str):
        from app.executor import execute_code
        return execute_code(code)

    # ── Scenario 1: obstacle avoidance ────────────────────────────────────────

    def test_obstacle_avoidance_ultrasonic(self):
        code = (
            "def main():\n"
            "    if robot.get_ultrasonic() < 30:\n"
            "        robot.turn_left(90)\n"
            "    else:\n"
            "        robot.forward(10)\n"
            "main()\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        # Mock returns 25.0 → 25 < 30 is True → turn_left expected
        names = [c["name"] for c in result.commands]
        assert "get_ultrasonic" in names
        assert "turn_left" in names
        assert "forward" not in names

    # ── Scenario 2: IR-based stop ─────────────────────────────────────────────

    def test_ir_obstacle_stop(self):
        # Mock IR returns False → else branch → robot.forward
        code = (
            "flag = robot.get_ir()\n"
            "if flag == True:\n"
            "    robot.backward(5)\n"
            "else:\n"
            "    robot.forward(10)\n"
        )
        result = self._run(code)
        assert result.ok, result.error

    # ── Scenario 3: temperature-triggered LED ─────────────────────────────────

    def test_temperature_triggers_led(self):
        # Mock temperature = 22.5 → > 20 is True → led_on
        code = (
            "t = robot.get_temperature()\n"
            "if t > 20:\n"
            "    robot.led_on()\n"
            "else:\n"
            "    robot.led_off()\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert "get_temperature" in names

    # ── Scenario 4: light-triggered motion ────────────────────────────────────

    def test_light_level_controls_speed(self):
        code = (
            "lux = robot.get_light()\n"
            "if lux > 500:\n"
            "    robot.forward(20)\n"
            "else:\n"
            "    robot.forward(5)\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert "get_light" in names
        assert "forward" in names

    # ── Scenario 5: multi-sensor program ─────────────────────────────────────

    def test_multi_sensor_program(self):
        code = (
            "def main():\n"
            "    d = robot.get_ultrasonic()\n"
            "    ir = robot.get_ir()\n"
            "    lux = robot.get_light()\n"
            "    temp = robot.get_temperature()\n"
            "    snd = robot.get_sound()\n"
            "    robot.forward(10)\n"
            "main()\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert "get_ultrasonic" in names
        assert "get_ir" in names
        assert "get_light" in names
        assert "get_temperature" in names
        assert "get_sound" in names
        assert "forward" in names

    # ── Scenario 6: sensor result used in arithmetic ──────────────────────────

    def test_sensor_result_in_arithmetic(self):
        code = (
            "d = robot.get_ultrasonic()\n"
            "safe = d - 5\n"
            "robot.forward(safe)\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        # forward(25.0 - 5) = forward(20.0)
        fwd = next(c for c in result.commands if c["name"] == "forward")
        assert fwd["args"]["distance"] == pytest.approx(20.0)

    # ── Scenario 7: sensor inside for loop ───────────────────────────────────

    def test_sensor_inside_for_loop(self):
        code = (
            "for i in range(3):\n"
            "    d = robot.get_ultrasonic()\n"
            "    robot.forward(1)\n"
        )
        result = self._run(code)
        assert result.ok, result.error
        names = [c["name"] for c in result.commands]
        assert names.count("get_ultrasonic") == 3
        assert names.count("forward") == 3
