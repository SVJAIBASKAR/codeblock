"""
Unit and integration tests for FastAPI endpoints
Tests all API endpoints in main.py
"""

import unittest
from unittest.mock import Mock, patch, MagicMock
import sys
import os
import json

# Add backend directory to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

from fastapi.testclient import TestClient
from main import app, BlocksRequest, CodeRequest, SerialConnectRequest


class TestFastAPIEndpoints(unittest.TestCase):
    """Test FastAPI endpoints"""
    
    def setUp(self):
        """Initialize test client"""
        self.client = TestClient(app)
    
    # ============== Health Check Endpoints ==============
    
    def test_get_root_endpoint(self):
        """Test root endpoint returns health check"""
        response = self.client.get("/")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('message', data)
        self.assertIn('running', data['message'].lower())
    
    def test_get_health_endpoint(self):
        """Test health endpoint"""
        response = self.client.get("/api/health")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('status', data)
        self.assertEqual(data['status'], 'healthy')
        self.assertIn('serial_connected', data)
    
    # ============== Serial Port Endpoints ==============
    
    @patch('serial_handler.handler.get_available_ports')
    def test_get_available_ports_success(self, mock_get_ports):
        """Test getting available serial ports"""
        mock_get_ports.return_value = ['COM3', 'COM5']
        
        response = self.client.get("/api/ports")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['ports'], ['COM3', 'COM5'])
        self.assertIn('Found 2 port(s)', data['message'])
    
    @patch('serial_handler.handler.get_available_ports')
    def test_get_available_ports_empty(self, mock_get_ports):
        """Test getting ports when none available"""
        mock_get_ports.return_value = []
        
        response = self.client.get("/api/ports")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['ports'], [])
    
    @patch('serial_handler.handler.get_available_ports')
    def test_get_available_ports_error(self, mock_get_ports):
        """Test getting ports with error"""
        mock_get_ports.side_effect = Exception('Port enumeration failed')
        
        response = self.client.get("/api/ports")
        
        self.assertEqual(response.status_code, 500)
    
    # ============== Serial Connect Endpoints ==============
    
    @patch('serial_handler.handler.connect')
    def test_serial_connect_success(self, mock_connect):
        """Test successful serial connection"""
        mock_connect.return_value = True
        
        response = self.client.post(
            "/api/serial/connect",
            json={"port": "COM3"}
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['port'], 'COM3')
        self.assertIn('Connected', data['message'])
    
    @patch('serial_handler.handler.connect')
    def test_serial_connect_failure(self, mock_connect):
        """Test failed serial connection"""
        mock_connect.return_value = False
        
        response = self.client.post(
            "/api/serial/connect",
            json={"port": "COM99"}
        )
        
        self.assertEqual(response.status_code, 400)
    
    @patch('serial_handler.handler.connect')
    def test_serial_connect_exception(self, mock_connect):
        """Test serial connection with exception"""
        mock_connect.side_effect = Exception('Permission denied')
        
        response = self.client.post(
            "/api/serial/connect",
            json={"port": "COM3"}
        )
        
        self.assertEqual(response.status_code, 500)
    
    # ============== Serial Disconnect Endpoints ==============
    
    @patch('serial_handler.handler.disconnect')
    def test_serial_disconnect_success(self, mock_disconnect):
        """Test successful serial disconnection"""
        response = self.client.post("/api/serial/disconnect")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertIn('Disconnected', data['message'])
        mock_disconnect.assert_called_once()
    
    @patch('serial_handler.handler.disconnect')
    def test_serial_disconnect_error(self, mock_disconnect):
        """Test disconnection with error"""
        mock_disconnect.side_effect = Exception('Disconnect failed')
        
        response = self.client.post("/api/serial/disconnect")
        
        self.assertEqual(response.status_code, 500)
    
    # ============== Serial Status Endpoints ==============
    
    @patch('serial_handler.handler.ser')
    @patch('serial_handler.handler.port')
    def test_serial_status_connected(self, mock_port, mock_ser):
        """Test serial status when connected"""
        mock_port = 'COM3'
        mock_ser = MagicMock()
        mock_ser.is_open = True
        
        response = self.client.get("/api/serial/status")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('connected', data)
        self.assertIn('port', data)
    
    # ============== Code Generation Endpoints ==============
    
    def test_generate_code_from_blocks(self):
        """Test code generation from blocks"""
        blocks_data = {
            "blocks": [
                {
                    "type": "arduino_delay",
                    "fields": {"ms": "1000"},
                    "values": {}
                }
            ]
        }
        
        response = self.client.post(
            "/api/generate-code",
            json=blocks_data
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertIn('c_code', data)
        self.assertIn('python_code', data)
        self.assertIn('delay(1000)', data['c_code'])
        self.assertIn('time.sleep(1.0)', data['python_code'])
    
    def test_generate_code_empty_blocks(self):
        """Test code generation with empty blocks"""
        blocks_data = {"blocks": []}
        
        response = self.client.post(
            "/api/generate-code",
            json=blocks_data
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertIn('void setup()', data['c_code'])
        self.assertIn('void loop()', data['c_code'])
        self.assertIn('def setup():', data['python_code'])
        self.assertIn('def loop():', data['python_code'])
    
    def test_generate_code_multiple_blocks(self):
        """Test code generation with multiple blocks"""
        blocks_data = {
            "blocks": [
                {
                    "type": "arduino_pin_mode",
                    "fields": {"pin": "13", "mode": "OUTPUT"},
                    "values": {}
                },
                {
                    "type": "arduino_digital_write",
                    "fields": {"pin": "13", "value": "HIGH"},
                    "values": {}
                },
                {
                    "type": "arduino_delay",
                    "fields": {"ms": "1000"},
                    "values": {}
                }
            ]
        }
        
        response = self.client.post(
            "/api/generate-code",
            json=blocks_data
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        # Verify all code is present
        self.assertIn('pinMode(13, OUTPUT)', data['c_code'])
        self.assertIn('digitalWrite(13, HIGH)', data['c_code'])
        self.assertIn('delay(1000)', data['c_code'])
    
    def test_generate_code_invalid_json(self):
        """Test code generation with invalid JSON"""
        response = self.client.post(
            "/api/generate-code",
            json={"invalid": "structure"}
        )
        
        self.assertEqual(response.status_code, 422)
    
    # ============== Blink LED Endpoint ==============
    
    def test_generate_blink_default_params(self):
        """Test blink LED generation with default parameters"""
        response = self.client.post("/api/generate-blink")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertIn('c_code', data)
        self.assertIn('python_code', data)
        self.assertEqual(data['pin'], 13)
        self.assertEqual(data['interval'], 1000)
    
    def test_generate_blink_custom_pin(self):
        """Test blink LED generation with custom pin"""
        response = self.client.post(
            "/api/generate-blink",
            params={"pin": 9, "interval": 500}
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['pin'], 9)
        self.assertEqual(data['interval'], 500)
        self.assertIn('digitalWrite(9', data['c_code'])
    
    def test_generate_blink_various_pins(self):
        """Test blink LED with various pins"""
        for pin in [2, 5, 9, 13]:
            response = self.client.post(
                "/api/generate-blink",
                params={"pin": pin}
            )
            
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertEqual(data['pin'], pin)
            self.assertIn(f'digitalWrite({pin}', data['c_code'])
    
    # ============== Serial Send Endpoints ==============
    
    @patch('serial_handler.handler.ser')
    @patch('serial_handler.handler.send_command')
    @patch('serial_handler.handler.read_response')
    def test_serial_send_success(self, mock_read, mock_send, mock_ser):
        """Test sending command to Arduino"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_send.return_value = True
        mock_read.return_value = 'OK'
        
        response = self.client.post(
            "/api/serial/send",
            json={"code": "digitalWrite(13, HIGH)"}
        )
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['response'], 'OK')
    
    @patch('serial_handler.handler.ser', None)
    def test_serial_send_not_connected(self):
        """Test sending command when not connected"""
        response = self.client.post(
            "/api/serial/send",
            json={"code": "test"}
        )
        
        self.assertEqual(response.status_code, 400)
    
    @patch('serial_handler.handler.ser')
    @patch('serial_handler.handler.send_command')
    def test_serial_send_empty_response(self, mock_send, mock_ser):
        """Test sending command with empty response"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_send.return_value = True
        
        response = self.client.post(
            "/api/serial/send",
            json={"code": "test"}
        )
        
        self.assertEqual(response.status_code, 200)


class TestAPIRequestValidation(unittest.TestCase):
    """Test API request validation"""
    
    def setUp(self):
        """Initialize test client"""
        self.client = TestClient(app)
    
    def test_blocks_request_model(self):
        """Test BlocksRequest model validation"""
        blocks_request = BlocksRequest(blocks=[{"type": "test"}])
        self.assertIsInstance(blocks_request.blocks, list)
    
    def test_code_request_model(self):
        """Test CodeRequest model validation"""
        code_request = CodeRequest(code="test code")
        self.assertEqual(code_request.code, "test code")
    
    def test_serial_connect_request_model(self):
        """Test SerialConnectRequest model validation"""
        serial_request = SerialConnectRequest(port="COM3")
        self.assertEqual(serial_request.port, "COM3")
    
    def test_blocks_request_empty_list(self):
        """Test BlocksRequest with empty blocks list"""
        blocks_request = BlocksRequest(blocks=[])
        self.assertEqual(len(blocks_request.blocks), 0)


class TestAPIIntegration(unittest.TestCase):
    """Integration tests for API workflows"""
    
    def setUp(self):
        """Initialize test client"""
        self.client = TestClient(app)
    
    @patch('serial_handler.handler.get_available_ports')
    @patch('serial_handler.handler.connect')
    def test_complete_connection_workflow(self, mock_connect, mock_get_ports):
        """Test complete workflow: list ports -> connect -> check status"""
        mock_get_ports.return_value = ['COM3', 'COM5']
        mock_connect.return_value = True
        
        # List ports
        response1 = self.client.get("/api/ports")
        self.assertEqual(response1.status_code, 200)
        self.assertEqual(response1.json()['ports'], ['COM3', 'COM5'])
        
        # Connect to first port
        response2 = self.client.post(
            "/api/serial/connect",
            json={"port": "COM3"}
        )
        self.assertEqual(response2.status_code, 200)
        
        # Check status
        response3 = self.client.get("/api/serial/status")
        self.assertEqual(response3.status_code, 200)
    
    def test_code_generation_and_health(self):
        """Test code generation followed by health check"""
        # Generate code
        response1 = self.client.post(
            "/api/generate-code",
            json={"blocks": []}
        )
        self.assertEqual(response1.status_code, 200)
        
        # Health check
        response2 = self.client.get("/api/health")
        self.assertEqual(response2.status_code, 200)


class TestAPIErrorHandling(unittest.TestCase):
    """Test API error handling"""
    
    def setUp(self):
        """Initialize test client"""
        self.client = TestClient(app)
    
    def test_invalid_endpoint(self):
        """Test accessing invalid endpoint"""
        response = self.client.get("/api/invalid")
        self.assertEqual(response.status_code, 404)
    
    def test_invalid_request_method(self):
        """Test using wrong HTTP method"""
        # /api/health only accepts GET
        response = self.client.post("/api/health")
        self.assertEqual(response.status_code, 405)
    
    def test_malformed_json(self):
        """Test sending malformed JSON"""
        response = self.client.post(
            "/api/serial/connect",
            data="not valid json",
            headers={"Content-Type": "application/json"}
        )
        self.assertIn(response.status_code, [400, 422])


if __name__ == '__main__':
    unittest.main()
