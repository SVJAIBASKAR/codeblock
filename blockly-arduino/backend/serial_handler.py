"""Handle serial communication with Arduino"""

import serial
import time
from typing import List, Optional
from config import BAUD_RATE, SERIAL_TIMEOUT


class SerialHandler:
    """Manages serial communication with Arduino"""
    
    def __init__(self):
        self.port = None
        self.ser = None
    
    def get_available_ports(self) -> List[str]:
        """Get list of available serial ports"""
        import sys
        
        if sys.platform == 'win32':
            import serial.tools.list_ports
            ports = [port.device for port in serial.tools.list_ports.comports()]
        else:
            import glob
            ports = sorted(glob.glob('/dev/ttyUSB*') + glob.glob('/dev/ttyACM*'))
        
        return ports
    
    def connect(self, port: str) -> bool:
        """Connect to Arduino on specified port"""
        try:
            self.ser = serial.Serial(port, BAUD_RATE, timeout=SERIAL_TIMEOUT)
            self.port = port
            time.sleep(2)  # Wait for Arduino to initialize
            return True
        except Exception as e:
            print(f"Failed to connect to {port}: {e}")
            return False
    
    def disconnect(self):
        """Disconnect from Arduino"""
        if self.ser and self.ser.is_open:
            self.ser.close()
            self.port = None
    
    def read_response(self, timeout: float = 1.0) -> Optional[str]:
        """Read response from Arduino"""
        if not self.ser or not self.ser.is_open:
            return None
        
        try:
            start_time = time.time()
            response = b''
            while time.time() - start_time < timeout:
                if self.ser.in_waiting:
                    response += self.ser.read(self.ser.in_waiting)
                time.sleep(0.01)
            return response.decode('utf-8', errors='ignore').strip()
        except Exception as e:
            print(f"Error reading response: {e}")
            return None
    
    def send_command(self, command: str) -> bool:
        """Send command to Arduino"""
        if not self.ser or not self.ser.is_open:
            return False
        
        try:
            self.ser.write((command + '\n').encode('utf-8'))
            return True
        except Exception as e:
            print(f"Error sending command: {e}")
            return False


# Global handler instance
handler = SerialHandler()
