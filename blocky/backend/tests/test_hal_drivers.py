"""Unit tests for the HAL drivers (mocked — no physical hardware)."""
import pytest
from unittest.mock import MagicMock, patch, PropertyMock

from app.hal.base import DriverError


# ---------------------------------------------------------------------------
# ArduinoDriver  (pyserial mocked)
# ---------------------------------------------------------------------------

class TestArduinoDriver:
    @pytest.fixture
    def serial_mock(self):
        """Mock the serial module's Serial class."""
        with patch("app.hal.arduino._get_serial") as mock_get:
            serial_mod = MagicMock()
            mock_conn = MagicMock()
            mock_conn.is_open = True
            serial_mod.Serial.return_value = mock_conn
            serial_mod.SerialException = OSError
            mock_get.return_value = serial_mod
            yield serial_mod, mock_conn

    def test_connect_opens_serial(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        serial_mod, mock_conn = serial_mock
        with patch("app.hal.arduino.time.sleep"):  # skip the 2s boot wait
            driver = ArduinoDriver(port="COM3", baud=9600)
            driver.connect()
        serial_mod.Serial.assert_called_once_with(port="COM3", baudrate=9600, timeout=3.0)

    def test_forward_sends_correct_command(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        _, mock_conn = serial_mock
        mock_conn.readline.return_value = b"OK\n"
        with patch("app.hal.arduino.time.sleep"):
            driver = ArduinoDriver(port="COM3")
            driver._conn = mock_conn
        driver.forward(20)
        mock_conn.write.assert_called_once_with(b"F:20.00\n")

    def test_backward_sends_correct_command(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        _, mock_conn = serial_mock
        mock_conn.readline.return_value = b"OK\n"
        driver = ArduinoDriver(port="COM3")
        driver._conn = mock_conn
        driver.backward(10)
        mock_conn.write.assert_called_once_with(b"B:10.00\n")

    def test_get_distance_parses_response(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        _, mock_conn = serial_mock
        mock_conn.readline.return_value = b"D:42.5\n"
        driver = ArduinoDriver(port="COM3")
        driver._conn = mock_conn
        dist = driver.get_distance()
        assert dist == pytest.approx(42.5)

    def test_error_response_raises_driver_error(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        _, mock_conn = serial_mock
        mock_conn.readline.return_value = b"ERR:motor stall\n"
        driver = ArduinoDriver(port="COM3")
        driver._conn = mock_conn
        with pytest.raises(DriverError, match="motor stall"):
            driver.forward(10)

    def test_no_response_raises_driver_error(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        _, mock_conn = serial_mock
        mock_conn.readline.return_value = b""
        driver = ArduinoDriver(port="COM3")
        driver._conn = mock_conn
        with pytest.raises(DriverError, match="did not respond"):
            driver.forward(5)

    def test_not_connected_raises(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        driver = ArduinoDriver(port="COM3")
        with pytest.raises(DriverError, match="not connected"):
            driver.forward(5)

    def test_disconnect_closes_conn(self, serial_mock):
        from app.hal.arduino import ArduinoDriver
        _, mock_conn = serial_mock
        driver = ArduinoDriver(port="COM3")
        driver._conn = mock_conn
        driver.disconnect()
        mock_conn.close.assert_called_once()
        assert driver._conn is None


# ---------------------------------------------------------------------------
# ESP32Driver  (requests mocked)
# ---------------------------------------------------------------------------

class TestESP32Driver:
    @pytest.fixture
    def requests_mock(self):
        with patch("app.hal.esp32._get_requests") as mock_get:
            req_mod = MagicMock()
            req_mod.exceptions.ConnectionError = ConnectionError
            req_mod.exceptions.Timeout = TimeoutError
            mock_get.return_value = req_mod
            yield req_mod

    def test_connect_ping_success(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        mock_resp = MagicMock()
        mock_resp.json.return_value = {"ok": True}
        requests_mock.get.return_value = mock_resp
        driver = ESP32Driver(host="192.168.1.42")
        driver.connect()
        assert driver.connected is True

    def test_connect_ping_failure_raises(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        mock_resp = MagicMock()
        mock_resp.json.return_value = {"ok": False}
        requests_mock.get.return_value = mock_resp
        driver = ESP32Driver(host="192.168.1.42")
        with pytest.raises(DriverError):
            driver.connect()

    def test_connection_error_sets_disconnected(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        requests_mock.get.side_effect = ConnectionError
        driver = ESP32Driver(host="192.168.1.99")
        driver._connected = True
        with pytest.raises(DriverError, match="unreachable"):
            driver._get("/robot/ping")
        assert driver.connected is False

    def test_timeout_sets_disconnected(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        requests_mock.get.side_effect = TimeoutError
        driver = ESP32Driver(host="192.168.1.99")
        driver._connected = True
        with pytest.raises(DriverError, match="timed out"):
            driver._get("/robot/ping")
        # BUG-05 fix: timeout must also mark as disconnected
        assert driver.connected is False

    def test_post_timeout_sets_disconnected(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        requests_mock.post.side_effect = TimeoutError
        driver = ESP32Driver(host="192.168.1.99")
        driver._connected = True
        with pytest.raises(DriverError, match="timed out"):
            driver._post("/robot/forward", {"value": 10})
        assert driver.connected is False

    def test_forward_posts_correct_payload(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        mock_resp = MagicMock()
        mock_resp.json.return_value = {"ok": True}
        requests_mock.post.return_value = mock_resp
        driver = ESP32Driver(host="192.168.1.10")
        driver._connected = True
        driver.forward(15.0)
        requests_mock.post.assert_called_once()
        call_kwargs = requests_mock.post.call_args
        assert call_kwargs[0][0].endswith("/robot/forward")
        assert call_kwargs[1]["json"] == {"value": 15.0}

    def test_get_distance_parses_response(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        mock_resp = MagicMock()
        mock_resp.json.return_value = {"distance": 23.7}
        requests_mock.get.return_value = mock_resp
        driver = ESP32Driver(host="192.168.1.10")
        driver._connected = True
        dist = driver.get_distance()
        assert dist == pytest.approx(23.7)

    def test_get_distance_missing_key_raises(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        mock_resp = MagicMock()
        mock_resp.json.return_value = {"error": "sensor unavailable"}
        requests_mock.get.return_value = mock_resp
        driver = ESP32Driver(host="192.168.1.10")
        driver._connected = True
        with pytest.raises(DriverError, match="Unexpected distance payload"):
            driver.get_distance()

    def test_disconnect_sets_not_connected(self, requests_mock):
        from app.hal.esp32 import ESP32Driver
        driver = ESP32Driver(host="192.168.1.10")
        driver._connected = True
        driver.disconnect()
        assert driver.connected is False
