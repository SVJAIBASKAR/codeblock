"""Convert Blockly blocks to Arduino C and Python code"""

import json
from typing import Dict, Any, List, Tuple


class ArduinoCodeGenerator:
    """Generate Arduino C and Python code from Blockly blocks"""
    
    def __init__(self):
        self.setup_code_c = []
        self.loop_code_c = []
        self.setup_code_py = []
        self.loop_code_py = []
        self.includes = set()
        self.imports = set()
    
    def generate_from_json(self, blocks_json: Dict[str, Any]) -> Dict[str, str]:
        """Generate Arduino C and Python code from JSON blocks"""
        self.setup_code_c = []
        self.loop_code_c = []
        self.setup_code_py = []
        self.loop_code_py = []
        self.includes = set()
        self.imports = {"import time"}
        self.pin_defines = {}   # {str(pin): 'LED_PIN_X'}
        
        blocks = blocks_json.get('blocks', [])
        
        # First pass: collect all pinModes to assign #define names
        counter = 1
        for block in blocks:
            if block.get('type') == 'arduino_pin_mode':
                pin = str(block.get('fields', {}).get('pin', ''))
                if pin and pin not in self.pin_defines:
                    self.pin_defines[pin] = f'LED_PIN_{counter}'
                    counter += 1
        
        # Second pass: generate code
        for block in blocks:
            block_type = block.get('type')
            fields = block.get('fields', {})
            values = block.get('values', {})
            self._process_block(block_type, fields, values)
        
        c_code = self._build_c_sketch()
        py_code = self._build_python_script()
        
        return {
            'c': c_code,
            'python': py_code,
            'language': 'both'
        }
    
    def _process_block(self, block_type: str, fields: Dict, values: Dict):
        """Process individual block types for both C and Python"""
        
        if block_type == 'arduino_delay':
            ms = fields.get('ms', '1000')
            sec = str(float(ms) / 1000)
            self.loop_code_c.append(f"delay({ms});")
            self.loop_code_py.append(f"time.sleep({sec})")
        
        elif block_type == 'arduino_digital_write':
            pin = str(fields.get('pin', '13'))
            value = fields.get('value', 'HIGH')
            py_value = '1' if value == 'HIGH' else '0'
            pin_ref = self.pin_defines.get(pin, pin)
            self.loop_code_c.append(f"digitalWrite({pin_ref}, {value});")
            self.loop_code_py.append(f"# digitalWrite({pin_ref}, {py_value})")
            self.loop_code_py.append(f"pin_{pin_ref} = {py_value}  # HIGH=1, LOW=0")
        
        elif block_type == 'arduino_digital_read':
            pin = fields.get('pin', '2')
            var = fields.get('var', 'pin_value')
            self.loop_code_c.append(f"int {var} = digitalRead({pin});")
            self.loop_code_py.append(f"# {var} = digitalRead({pin})")
            self.loop_code_py.append(f"{var} = 0  # 0 or 1")
        
        elif block_type == 'arduino_analog_write':
            pin = fields.get('pin', '3')
            value = fields.get('value', '255')
            self.loop_code_c.append(f"analogWrite({pin}, {value});")
            self.loop_code_py.append(f"# PWM pin {pin} value: {value}/255")
            self.loop_code_py.append(f"pwm_pin_{pin} = {value}")
        
        elif block_type == 'arduino_analog_read':
            pin = fields.get('pin', 'A0')
            var = fields.get('var', 'sensor')
            self.loop_code_c.append(f"int {var} = analogRead({pin});")
            self.loop_code_py.append(f"# {var} = analogRead({pin})")
            self.loop_code_py.append(f"{var} = 512  # 0-1023 range")
        
        elif block_type == 'arduino_serial_print':
            text = fields.get('text', 'Hello')
            self.loop_code_c.append(f'Serial.println("{text}");')
            self.loop_code_py.append(f'print("{text}")')
            if "Serial.begin(9600);" not in self.setup_code_c:
                self.setup_code_c.append("Serial.begin(9600);")
        
        elif block_type == 'arduino_if':
            condition = fields.get('condition', 'x > 5')
            statements = values.get('statements', [])
            self.loop_code_c.append(f"if ({condition}) {{")
            for stmt in statements:
                self.loop_code_c.append(f"  {stmt}")
            self.loop_code_c.append("}")
            self.loop_code_py.append(f"if {condition}:")
            for stmt in statements:
                self.loop_code_py.append(f"    {stmt}")
        
        elif block_type == 'arduino_for_loop':
            var = fields.get('var', 'i')
            start = fields.get('start', '0')
            end = fields.get('end', '10')
            step = fields.get('step', '1')
            self.loop_code_c.append(f"for (int {var} = {start}; {var} < {end}; {var} += {step}) {{")
            self.loop_code_c.append("  // loop body")
            self.loop_code_c.append("}")
            self.loop_code_py.append(f"for {var} in range({start}, {end}, {step}):")
            self.loop_code_py.append("    # loop body")
        
        elif block_type == 'arduino_pin_mode':
            pin = str(fields.get('pin', '13'))
            mode = fields.get('mode', 'OUTPUT')
            pin_ref = self.pin_defines.get(pin, pin)
            self.setup_code_c.append(f"pinMode({pin_ref}, {mode});")
            self.setup_code_py.append(f"# pinMode({pin_ref}, {mode})")
            self.setup_code_py.append(f"pin_{pin_ref}_mode = '{mode}'  # OUTPUT or INPUT")
    
    def _build_c_sketch(self) -> str:
        """Build complete Arduino C sketch"""
        sketch = "// Generated Arduino Sketch from Blockly\n\n"
        
        if self.includes:
            for inc in sorted(self.includes):
                if inc != "stdio.h":
                    sketch += f"#include <{inc}>\n"
            sketch += "\n"
        
        # Emit #define constants for named pins
        if self.pin_defines:
            for pin_num, const_name in self.pin_defines.items():
                sketch += f"#define {const_name} {pin_num}\n"
            sketch += "\n"
        
        sketch += "void setup()\n{\n"
        if self.setup_code_c:
            for code in self.setup_code_c:
                sketch += f"  {code}\n"
        else:
            sketch += "  // Setup code\n"
        sketch += "}\n\n"
        
        sketch += "void loop()\n{\n"
        if self.loop_code_c:
            for code in self.loop_code_c:
                sketch += f"  {code}\n"
        else:
            sketch += "  // Loop code\n"
        sketch += "}\n"
        
        return sketch
    
    def _build_python_script(self) -> str:
        """Build Python script for Arduino simulation/testing"""
        py_code = "# Generated Python Script from Blockly\n"
        py_code += "# This is a simulation/testing version\n"
        py_code += "# For real Arduino, use the C code\n\n"
        
        if self.imports:
            for imp in sorted(self.imports):
                py_code += imp + "\n"
            py_code += "\n"
        
        py_code += "# Setup phase\n"
        py_code += "def setup():\n"
        if self.setup_code_py:
            for code in self.setup_code_py:
                py_code += f"    {code}\n"
        else:
            py_code += "    # Setup code\n"
            py_code += "    pass\n"
        
        py_code += "\n# Main loop phase\n"
        py_code += "def loop():\n"
        if self.loop_code_py:
            for code in self.loop_code_py:
                py_code += f"    {code}\n"
        else:
            py_code += "    # Loop code\n"
            py_code += "    pass\n"
        
        py_code += "\n# Main execution\n"
        py_code += "if __name__ == '__main__':\n"
        py_code += "    setup()\n"
        py_code += "    try:\n"
        py_code += "        while True:\n"
        py_code += "            loop()\n"
        py_code += "    except KeyboardInterrupt:\n"
        py_code += "        print('Program terminated')\n"
        
        return py_code
    
    def generate_blink_led(self, pin: int = 13, interval: int = 1000) -> Dict[str, str]:
        """Generate simple blinking LED sketch in both C and Python"""
        blocks_json = {
            'blocks': [
                {
                    'type': 'arduino_pin_mode',
                    'fields': {'pin': str(pin), 'mode': 'OUTPUT'}
                },
                {
                    'type': 'arduino_digital_write',
                    'fields': {'pin': str(pin), 'value': 'HIGH'}
                },
                {
                    'type': 'arduino_delay',
                    'fields': {'ms': str(interval)}
                },
                {
                    'type': 'arduino_digital_write',
                    'fields': {'pin': str(pin), 'value': 'LOW'}
                },
                {
                    'type': 'arduino_delay',
                    'fields': {'ms': str(interval)}
                }
            ]
        }
        return self.generate_from_json(blocks_json)


# Global generator instance
generator = ArduinoCodeGenerator()
