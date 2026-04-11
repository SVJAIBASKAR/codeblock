"""
Unit tests for ArduinoCodeGenerator class
Tests code generation from Blockly blocks
"""

import unittest
import sys
import os

# Add backend directory to path for imports
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../backend'))

from code_generator import ArduinoCodeGenerator


class TestArduinoCodeGenerator(unittest.TestCase):
    """Test ArduinoCodeGenerator class"""
    
    def setUp(self):
        """Initialize test fixtures"""
        self.generator = ArduinoCodeGenerator()
    
    def tearDown(self):
        """Reset generator state"""
        self.generator = ArduinoCodeGenerator()
    
    # ============== generate_from_json() Tests ==============
    
    def test_generate_from_json_empty_blocks(self):
        """Test generating code from empty blocks"""
        blocks_json = {'blocks': []}
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('c', result)
        self.assertIn('python', result)
        self.assertEqual(result['language'], 'both')
        # Should have setup and loop functions even when empty
        self.assertIn('void setup()', result['c'])
        self.assertIn('void loop()', result['c'])
    
    def test_generate_from_json_returns_dict(self):
        """Test that generate_from_json returns proper dict structure"""
        blocks_json = {'blocks': []}
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIsInstance(result, dict)
        self.assertEqual(set(result.keys()), {'c', 'python', 'language'})
    
    # ============== Delay Block Tests ==============
    
    def test_process_block_delay_1000ms(self):
        """Test delay block for 1000ms"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_delay',
                'fields': {'ms': '1000'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('delay(1000);', result['c'])
        self.assertIn('time.sleep(1.0)', result['python'])
    
    def test_process_block_delay_500ms(self):
        """Test delay block for 500ms"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_delay',
                'fields': {'ms': '500'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('delay(500);', result['c'])
        self.assertIn('time.sleep(0.5)', result['python'])
    
    def test_process_block_delay_zero(self):
        """Test delay block with zero milliseconds"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_delay',
                'fields': {'ms': '0'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('delay(0);', result['c'])
        self.assertIn('time.sleep(0.0)', result['python'])
    
    # ============== Digital Write Block Tests ==============
    
    def test_process_block_digital_write_high(self):
        """Test digital write block with HIGH value"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_digital_write',
                'fields': {'pin': '13', 'value': 'HIGH'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('digitalWrite(13, HIGH);', result['c'])
        self.assertIn('pin_13 = 1', result['python'])
    
    def test_process_block_digital_write_low(self):
        """Test digital write block with LOW value"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_digital_write',
                'fields': {'pin': '12', 'value': 'LOW'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('digitalWrite(12, LOW);', result['c'])
        self.assertIn('pin_12 = 0', result['python'])
    
    def test_process_block_digital_write_different_pins(self):
        """Test digital write on various pins"""
        for pin in [2, 5, 9, 13]:
            self.generator = ArduinoCodeGenerator()
            blocks_json = {
                'blocks': [{
                    'type': 'arduino_digital_write',
                    'fields': {'pin': str(pin), 'value': 'HIGH'},
                    'values': {}
                }]
            }
            
            result = self.generator.generate_from_json(blocks_json)
            
            self.assertIn(f'digitalWrite({pin}, HIGH);', result['c'])
            self.assertIn(f'pin_{pin} = 1', result['python'])
    
    # ============== Digital Read Block Tests ==============
    
    def test_process_block_digital_read(self):
        """Test digital read block"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_digital_read',
                'fields': {'pin': '2', 'var': 'button_state'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('int button_state = digitalRead(2);', result['c'])
        self.assertIn('button_state = 0  # 0 or 1', result['python'])
    
    # ============== Analog Write Block Tests ==============
    
    def test_process_block_analog_write(self):
        """Test analog write (PWM) block"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_analog_write',
                'fields': {'pin': '3', 'value': '255'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('analogWrite(3, 255);', result['c'])
        self.assertIn('pwm_pin_3 = 255', result['python'])
    
    def test_process_block_analog_write_half_brightness(self):
        """Test analog write with 50% value"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_analog_write',
                'fields': {'pin': '5', 'value': '127'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('analogWrite(5, 127);', result['c'])
        self.assertIn('pwm_pin_5 = 127', result['python'])
    
    # ============== Analog Read Block Tests ==============
    
    def test_process_block_analog_read(self):
        """Test analog read block"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_analog_read',
                'fields': {'pin': 'A0', 'var': 'sensor_value'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('int sensor_value = analogRead(A0);', result['c'])
        self.assertIn('sensor_value = 512  # 0-1023 range', result['python'])
    
    # ============== Serial Print Block Tests ==============
    
    def test_process_block_serial_print(self):
        """Test serial print block"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_serial_print',
                'fields': {'text': 'Hello World'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('Serial.println("Hello World");', result['c'])
        self.assertIn('print("Hello World")', result['python'])
        self.assertIn('Serial.begin(9600);', result['c'])  # Should auto-add setup
    
    def test_process_block_serial_print_special_chars(self):
        """Test serial print with special characters"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_serial_print',
                'fields': {'text': 'Temp: 25°C'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('Temp: 25°C', result['python'])
    
    # ============== If Block Tests ==============
    
    def test_process_block_if_statement(self):
        """Test if statement block"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_if',
                'fields': {'condition': 'x > 5'},
                'values': {'statements': ['digitalWrite(13, HIGH);']}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('if (x > 5) {', result['c'])
        self.assertIn('digitalWrite(13, HIGH);', result['c'])
        self.assertIn('if x > 5:', result['python'])
    
    # ============== Pin Mode Block Tests ==============
    
    def test_process_block_pin_mode_output(self):
        """Test pin mode block for OUTPUT"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_pin_mode',
                'fields': {'pin': '13', 'mode': 'OUTPUT'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('pinMode(13, OUTPUT);', result['c'])
        self.assertIn("pin_13_mode = 'OUTPUT'", result['python'])
    
    def test_process_block_pin_mode_input(self):
        """Test pin mode block for INPUT"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_pin_mode',
                'fields': {'pin': '2', 'mode': 'INPUT'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('pinMode(2, INPUT);', result['c'])
        self.assertIn("pin_2_mode = 'INPUT'", result['python'])
    
    # ============== For Loop Block Tests ==============
    
    def test_process_block_for_loop(self):
        """Test for loop block"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_for_loop',
                'fields': {'var': 'i', 'start': '0', 'end': '10', 'step': '1'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('for (int i = 0; i < 10; i += 1)', result['c'])
        self.assertIn('for i in range(0, 10, 1):', result['python'])
    
    # ============== Multiple Blocks Tests ==============
    
    def test_generate_blink_led(self):
        """Test blink LED code generation"""
        result = self.generator.generate_blink_led(pin=13, interval=1000)
        
        self.assertIn('pinMode', result['c'])
        self.assertIn('digitalWrite', result['c'])
        self.assertIn('delay', result['c'])
        self.assertIn('void setup()', result['c'])
        self.assertIn('void loop()', result['c'])
    
    def test_generate_blink_led_custom_pin(self):
        """Test blink LED with custom pin"""
        result = self.generator.generate_blink_led(pin=9, interval=500)
        
        self.assertIn('pinMode(9', result['c'])
        self.assertIn('digitalWrite(9', result['c'])
        self.assertIn('delay(500)', result['c'])
    
    # ============== Code Structure Tests ==============
    
    def test_c_code_has_setup_and_loop(self):
        """Test that C code always includes setup() and loop()"""
        blocks_json = {'blocks': []}
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('void setup()', result['c'])
        self.assertIn('void loop()', result['c'])
        self.assertIn('{', result['c'])
        self.assertIn('}', result['c'])
    
    def test_python_code_has_functions(self):
        """Test that Python code always includes def functions"""
        blocks_json = {'blocks': []}
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('def setup():', result['python'])
        self.assertIn('def loop():', result['python'])
        self.assertIn('if __name__ == ', result['python'])
    
    def test_python_code_imports_time(self):
        """Test that Python code imports time module"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_delay',
                'fields': {'ms': '100'},
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('import time', result['python'])
    
    # ============== Edge Cases ==============
    
    def test_unknown_block_type_gracefully_ignored(self):
        """Test that unknown block types are gracefully ignored"""
        blocks_json = {
            'blocks': [{
                'type': 'unknown_block_type',
                'fields': {},
                'values': {}
            }]
        }
        
        # Should not raise an exception
        result = self.generator.generate_from_json(blocks_json)
        
        self.assertIn('void setup()', result['c'])
        self.assertIn('void loop()', result['c'])
    
    def test_missing_fields_use_defaults(self):
        """Test that missing fields use default values"""
        blocks_json = {
            'blocks': [{
                'type': 'arduino_delay',
                'fields': {},  # Empty fields
                'values': {}
            }]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        # Should use default value 1000
        self.assertIn('delay(1000);', result['c'])
    
    def test_complex_multiblock_sequence(self):
        """Test generating code from multiple blocks"""
        blocks_json = {
            'blocks': [
                {
                    'type': 'arduino_pin_mode',
                    'fields': {'pin': '13', 'mode': 'OUTPUT'},
                    'values': {}
                },
                {
                    'type': 'arduino_digital_write',
                    'fields': {'pin': '13', 'value': 'HIGH'},
                    'values': {}
                },
                {
                    'type': 'arduino_delay',
                    'fields': {'ms': '1000'},
                    'values': {}
                }
            ]
        }
        
        result = self.generator.generate_from_json(blocks_json)
        
        # Check all code is present
        self.assertIn('pinMode(13, OUTPUT);', result['c'])
        self.assertIn('digitalWrite(13, HIGH);', result['c'])
        self.assertIn('delay(1000);', result['c'])
        # Check structure
        self.assertIn('void setup()', result['c'])
        self.assertIn('void loop()', result['c'])


class TestCodeGeneratorIntegration(unittest.TestCase):
    """Integration tests for code generation"""
    
    def test_generated_c_code_is_valid_structure(self):
        """Test that generated C code has valid structure"""
        generator = ArduinoCodeGenerator()
        blocks_json = {
            'blocks': [
                {'type': 'arduino_pin_mode', 'fields': {'pin': '13', 'mode': 'OUTPUT'}, 'values': {}},
                {'type': 'arduino_digital_write', 'fields': {'pin': '13', 'value': 'HIGH'}, 'values': {}}
            ]
        }
        
        result = generator.generate_from_json(blocks_json)
        
        # Check structure
        self.assertTrue(result['c'].startswith('// Generated'))
        self.assertIn('void setup()', result['c'])
        self.assertIn('void loop()', result['c'])
        # Count braces
        self.assertEqual(result['c'].count('{'), result['c'].count('}'))
    
    def test_generated_python_code_is_valid_structure(self):
        """Test that generated Python code has valid structure"""
        generator = ArduinoCodeGenerator()
        blocks_json = {'blocks': []}
        
        result = generator.generate_from_json(blocks_json)
        
        # Check structure
        self.assertTrue(result['python'].startswith('# Generated'))
        self.assertIn('def setup():', result['python'])
        self.assertIn('def loop():', result['python'])
        self.assertIn('if __name__', result['python'])
        # Check indentation
        self.assertIn('    ', result['python'])


if __name__ == '__main__':
    unittest.main()
