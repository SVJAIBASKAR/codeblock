/**
 * Custom Blockly blocks for Arduino
 */

Blockly.defineBlocksWithJsonArray([
  {
    "type": "arduino_digital_write",
    "message0": "Set pin %1 to %2",
    "args0": [
      {
        "type": "field_number",
        "name": "pin",
        "value": 13,
        "min": 0,
        "max": 13
      },
      {
        "type": "field_dropdown",
        "name": "value",
        "options": [
          ["HIGH", "HIGH"],
          ["LOW", "LOW"]
        ]
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 230,
    "tooltip": "Set digital pin to HIGH or LOW",
    "helpUrl": ""
  },
  {
    "type": "arduino_delay",
    "message0": "Delay (ms): %1",
    "args0": [
      {
        "type": "field_number",
        "name": "ms",
        "value": 1000,
        "min": 0
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 260,
    "tooltip": "Wait for specified milliseconds",
    "helpUrl": ""
  },
  {
    "type": "arduino_pin_mode",
    "message0": "Set pin %1 mode: %2",
    "args0": [
      {
        "type": "field_number",
        "name": "pin",
        "value": 13,
        "min": 0,
        "max": 13
      },
      {
        "type": "field_dropdown",
        "name": "mode",
        "options": [
          ["OUTPUT", "OUTPUT"],
          ["INPUT", "INPUT"],
          ["INPUT_PULLUP", "INPUT_PULLUP"]
        ]
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 290,
    "tooltip": "Configure pin as input or output",
    "helpUrl": ""
  },
  {
    "type": "arduino_digital_read",
    "message0": "Read digital pin %1 into %2",
    "args0": [
      {
        "type": "field_number",
        "name": "pin",
        "value": 2,
        "min": 0,
        "max": 13
      },
      {
        "type": "field_variable",
        "name": "var",
        "variable": "reading"
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 230,
    "tooltip": "Read digital value from pin",
    "helpUrl": ""
  },
  {
    "type": "arduino_analog_write",
    "message0": "Set PWM pin %1 to %2",
    "args0": [
      {
        "type": "field_number",
        "name": "pin",
        "value": 3,
        "min": 0,
        "max": 13
      },
      {
        "type": "field_number",
        "name": "value",
        "value": 128,
        "min": 0,
        "max": 255
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 230,
    "tooltip": "Write analog value (0-255) to PWM pin",
    "helpUrl": ""
  },
  {
    "type": "arduino_analog_read",
    "message0": "Read analog pin %1 into %2",
    "args0": [
      {
        "type": "field_dropdown",
        "name": "pin",
        "options": [
          ["A0", "A0"],
          ["A1", "A1"],
          ["A2", "A2"],
          ["A3", "A3"],
          ["A4", "A4"],
          ["A5", "A5"]
        ]
      },
      {
        "type": "field_variable",
        "name": "var",
        "variable": "sensor"
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 230,
    "tooltip": "Read analog value from pin (0-1023)",
    "helpUrl": ""
  },
  {
    "type": "arduino_serial_print",
    "message0": "Print to serial: %1",
    "args0": [
      {
        "type": "field_input",
        "name": "text",
        "text": "Hello"
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 160,
    "tooltip": "Print text to serial monitor",
    "helpUrl": ""
  },
  {
    "type": "arduino_for_loop",
    "message0": "For %1 from %2 to %3 step by %4",
    "args0": [
      {
        "type": "field_variable",
        "name": "var",
        "variable": "i"
      },
      {
        "type": "field_number",
        "name": "start",
        "value": 0
      },
      {
        "type": "field_number",
        "name": "end",
        "value": 10
      },
      {
        "type": "field_number",
        "name": "step",
        "value": 1
      }
    ],
    "message1": "do %1",
    "args1": [
      {
        "type": "input_statement",
        "name": "statements"
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 120,
    "tooltip": "Repeat loop with counter",
    "helpUrl": ""
  },
  {
    "type": "arduino_if",
    "message0": "if %1",
    "args0": [
      {
        "type": "field_input",
        "name": "condition",
        "text": "x > 5"
      }
    ],
    "message1": "then %1",
    "args1": [
      {
        "type": "input_statement",
        "name": "statements"
      }
    ],
    "previousStatement": null,
    "nextStatement": null,
    "colour": 210,
    "tooltip": "Execute code if condition is true",
    "helpUrl": ""
  }
]);

// Define code generators
const pythonGenerator = new Blockly.Generator('Python');

pythonGenerator.arduino_digital_write = function(block) {
  const pin = block.getFieldValue('pin');
  const value = block.getFieldValue('value');
  return `digitalWrite(${pin}, ${value});\n`;
};

pythonGenerator.arduino_delay = function(block) {
  const ms = block.getFieldValue('ms');
  return `delay(${ms});\n`;
};

pythonGenerator.arduino_pin_mode = function(block) {
  const pin = block.getFieldValue('pin');
  const mode = block.getFieldValue('mode');
  return `pinMode(${pin}, ${mode});\n`;
};

pythonGenerator.arduino_digital_read = function(block) {
  const pin = block.getFieldValue('pin');
  const varName = block.getFieldValue('var');
  Blockly.Variables.getOrCreateVariablePackage(
      block.workspace, null, varName, '');
  return `int ${varName} = digitalRead(${pin});\n`;
};

pythonGenerator.arduino_analog_write = function(block) {
  const pin = block.getFieldValue('pin');
  const value = block.getFieldValue('value');
  return `analogWrite(${pin}, ${value});\n`;
};

pythonGenerator.arduino_analog_read = function(block) {
  const pin = block.getFieldValue('pin');
  const varName = block.getFieldValue('var');
  Blockly.Variables.getOrCreateVariablePackage(
      block.workspace, null, varName, '');
  return `int ${varName} = analogRead(${pin});\n`;
};

pythonGenerator.arduino_serial_print = function(block) {
  const text = block.getFieldValue('text');
  return `Serial.println("${text}");\n`;
};

pythonGenerator.arduino_for_loop = function(block) {
  const varName = block.getFieldValue('var');
  const start = block.getFieldValue('start');
  const end = block.getFieldValue('end');
  const step = block.getFieldValue('step');
  const statements = pythonGenerator.statementToCode(block, 'statements');
  return `for (int ${varName} = ${start}; ${varName} < ${end}; ${varName} += ${step}) {\n${statements}}\n`;
};

pythonGenerator.arduino_if = function(block) {
  const condition = block.getFieldValue('condition');
  const statements = pythonGenerator.statementToCode(block, 'statements');
  return `if (${condition}) {\n${statements}}\n`;
};
