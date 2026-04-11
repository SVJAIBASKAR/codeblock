"""
Unit tests for SerialHandler class
Tests serial communication with Arduino
"""

import unittest
from unittest.mock import Mock, patch, MagicMock
import time
import sys
import os

# Add backend directory to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

from serial_handler import SerialHandler


class TestSerialHandler(unittest.TestCase):
    """Test SerialHandler class methods"""
    
    def setUp(self):
        """Initialize test fixtures"""
        self.handler = SerialHandler()
        self._sleep_patcher = patch('serial_handler.time.sleep')
        self._sleep_patcher.start()
    
    def tearDown(self):
        """Clean up after tests"""
        self._sleep_patcher.stop()
        if self.handler.ser and self.handler.ser.is_open:
            self.handler.disconnect()
    
    # ============== get_available_ports() Tests ==============
    
    @patch('serial.tools.list_ports.comports')
    def test_get_available_ports_windows(self, mock_comports):
        """Test getting available ports on Windows"""
        # Mock COM ports
        mock_port = Mock()
        mock_port.device = 'COM3'
        mock_comports.return_value = [mock_port]
        
        ports = self.handler.get_available_ports()
        
        self.assertEqual(ports, ['COM3'])
        self.assertIsInstance(ports, list)
    
    @patch('serial.tools.list_ports.comports')
    def test_get_available_ports_multiple(self, mock_comports):
        """Test getting multiple COM ports"""
        mock_ports = [Mock(device='COM1'), Mock(device='COM3'), Mock(device='COM5')]
        mock_comports.return_value = mock_ports
        
        ports = self.handler.get_available_ports()
        
        self.assertEqual(len(ports), 3)
        self.assertIn('COM1', ports)
        self.assertIn('COM3', ports)
        self.assertIn('COM5', ports)
    
    @patch('serial.tools.list_ports.comports')
    def test_get_available_ports_empty(self, mock_comports):
        """Test when no ports are available"""
        mock_comports.return_value = []
        
        ports = self.handler.get_available_ports()
        
        self.assertEqual(ports, [])
        self.assertIsInstance(ports, list)
    
    # ============== connect() Tests ==============
    
    @patch('serial.Serial')
    def test_connect_success(self, mock_serial_class):
        """Test successful connection to Arduino"""
        mock_ser = MagicMock()
        mock_serial_class.return_value = mock_ser
        
        result = self.handler.connect('COM3')
        
        self.assertTrue(result)
        self.assertEqual(self.handler.port, 'COM3')
        self.assertEqual(self.handler.ser, mock_ser)
        mock_serial_class.assert_called_once_with('COM3', 9600, timeout=2)
    
    @patch('serial.Serial')
    def test_connect_failure(self, mock_serial_class):
        """Test connection failure"""
        mock_serial_class.side_effect = Exception('Port not found')
        
        result = self.handler.connect('COM99')
        
        self.assertFalse(result)
        self.assertIsNone(self.handler.port)
    
    @patch('serial.Serial')
    def test_connect_multiple_ports_sequential(self, mock_serial_class):
        """Test connecting to different ports sequentially"""
        mock_ser = MagicMock()
        mock_serial_class.return_value = mock_ser
        
        # Connect to first port
        result1 = self.handler.connect('COM3')
        self.assertTrue(result1)
        self.assertEqual(self.handler.port, 'COM3')
        
        # Connect to second port
        result2 = self.handler.connect('COM5')
        self.assertTrue(result2)
        self.assertEqual(self.handler.port, 'COM5')
    
    # ============== disconnect() Tests ==============
    
    @patch('serial.Serial')
    def test_disconnect_when_connected(self, mock_serial_class):
        """Test disconnecting when connected"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        self.handler.disconnect()
        
        mock_ser.close.assert_called_once()
        self.assertIsNone(self.handler.port)
    
    def test_disconnect_when_not_connected(self):
        """Test disconnecting when not connected"""
        # Should not raise an exception
        self.handler.disconnect()
        self.assertIsNone(self.handler.port)
    
    # ============== send_command() Tests ==============
    
    @patch('serial.Serial')
    def test_send_command_success(self, mock_serial_class):
        """Test sending command successfully"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        result = self.handler.send_command('digitalWrite(13, HIGH)')
        
        self.assertTrue(result)
        mock_ser.write.assert_called_once()
        # Check that command ends with newline
        call_args = mock_ser.write.call_args[0][0]
        self.assertTrue(call_args.endswith(b'\n'))
    
    def test_send_command_not_connected(self):
        """Test sending command when not connected"""
        result = self.handler.send_command('digitalWrite(13, HIGH)')
        
        self.assertFalse(result)
    
    @patch('serial.Serial')
    def test_send_command_with_special_chars(self, mock_serial_class):
        """Test sending command with special characters"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        command = 'Serial.println("Hello, World!");'
        result = self.handler.send_command(command)
        
        self.assertTrue(result)
        # Verify encoding
        call_args = mock_ser.write.call_args[0][0]
        self.assertIsInstance(call_args, bytes)
    
    @patch('serial.Serial')
    def test_send_command_serial_error(self, mock_serial_class):
        """Test send_command handling serial errors"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_ser.write.side_effect = Exception('Serial port error')
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        result = self.handler.send_command('test')
        
        self.assertFalse(result)
    
    # ============== read_response() Tests ==============
    
    @patch('serial.Serial')
    def test_read_response_success(self, mock_serial_class):
        """Test reading response from Arduino"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_ser.in_waiting = 5

        def read_side_effect(count):
            mock_ser.in_waiting = 0
            return b'OK\n\r'

        mock_ser.read.side_effect = read_side_effect
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        response = self.handler.read_response(timeout=1.0)
        
        self.assertEqual(response, 'OK')
        mock_ser.read.assert_called()
    
    @patch('serial.Serial')
    def test_read_response_empty(self, mock_serial_class):
        """Test reading when no data available"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_ser.in_waiting = 0
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        response = self.handler.read_response(timeout=0.1)
        
        self.assertEqual(response, '')
    
    def test_read_response_not_connected(self):
        """Test read_response when not connected"""
        response = self.handler.read_response()
        
        self.assertIsNone(response)
    
    @patch('serial.Serial')
    def test_read_response_with_unicode(self, mock_serial_class):
        """Test reading response with unicode characters"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_ser.in_waiting = 10

        def read_side_effect(count):
            mock_ser.in_waiting = 0
            return 'Temperature: 25°C'.encode('utf-8')

        mock_ser.read.side_effect = read_side_effect
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        response = self.handler.read_response()
        
        self.assertIn('Temperature', response)
    
    @patch('serial.Serial')
    def test_read_response_timeout(self, mock_serial_class):
        """Test read_response with timeout"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_ser.in_waiting = 0
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        start = time.time()
        response = self.handler.read_response(timeout=0.5)
        elapsed = time.time() - start
        
        self.assertGreaterEqual(elapsed, 0.4)  # Allow some tolerance
        self.assertEqual(response, '')
    
    @patch('serial.Serial')
    def test_read_response_serial_error(self, mock_serial_class):
        """Test read_response handling serial errors"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_ser.read.side_effect = Exception('Read error')
        mock_serial_class.return_value = mock_ser
        
        self.handler.connect('COM3')
        response = self.handler.read_response()
        
        self.assertIsNone(response)


class TestSerialHandlerIntegration(unittest.TestCase):
    """Integration tests for SerialHandler"""
    
    @patch('time.sleep')
    @patch('serial.Serial')
    def test_connect_send_receive_workflow(self, mock_serial_class, mock_sleep):
        """Test full workflow: connect -> send -> receive -> disconnect"""
        mock_ser = MagicMock()
        mock_ser.is_open = True
        mock_ser.in_waiting = 2

        def read_side_effect(count):
            mock_ser.in_waiting = 0
            return b'OK'

        mock_ser.read.side_effect = read_side_effect
        mock_serial_class.return_value = mock_ser
        
        handler = SerialHandler()
        
        # Connect
        self.assertTrue(handler.connect('COM3'))
        
        # Send command
        self.assertTrue(handler.send_command('test'))
        
        # Read response
        response = handler.read_response()
        self.assertEqual(response, 'OK')
        
        # Disconnect
        handler.disconnect()
        mock_ser.close.assert_called_once()


if __name__ == '__main__':
    unittest.main()
