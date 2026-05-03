import * as Blockly from 'blockly/core';
import 'blockly/blocks';

let registered = false;

export function registerRoboticsBlocks() {
  if (registered) return;
  registered = true;

  Blockly.Blocks.robot_when_start = {
    init() {
      this.appendDummyInput().appendField('when start');
      this.appendStatementInput('DO').setCheck(null);
      this.setColour('#5b6ee1');
      this.setTooltip('Program entry point. Connect blocks inside to run at startup.');
    }
  };

  createNumberCommandBlock('robot_forward', 'move forward', 'DISTANCE', '#009688');
  createNumberCommandBlock('robot_backward', 'move backward', 'DISTANCE', '#009688');
  createNumberCommandBlock('robot_turn_left', 'turn left', 'ANGLE', '#009688');
  createNumberCommandBlock('robot_turn_right', 'turn right', 'ANGLE', '#009688');
  createNumberCommandBlock('robot_wait', 'wait', 'SECONDS', '#d97706');

  Blockly.Blocks.robot_get_distance = {
    init() {
      this.appendDummyInput().appendField('get distance');
      this.setOutput(true, 'Number');
      this.setColour('#3f7cac');
      this.setTooltip('Returns mocked distance sensor value.');
    }
  };

  Blockly.Blocks.robot_led_on = {
    init() {
      this.appendDummyInput().appendField('LED on');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
    }
  };

  Blockly.Blocks.robot_led_off = {
    init() {
      this.appendDummyInput().appendField('LED off');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
    }
  };

  // VARIABLES
  Blockly.Blocks.robot_set_variable = {
    init() {
      this.appendValueInput('VALUE')
        .setCheck(null)
        .appendField('set')
        .appendField(new Blockly.FieldVariable('item'), 'VAR')
        .appendField('to');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#f97316');
      this.setTooltip('Set a variable to a value.');
    }
  };

  Blockly.Blocks.robot_change_variable = {
    init() {
      this.appendValueInput('DELTA')
        .setCheck('Number')
        .appendField('change')
        .appendField(new Blockly.FieldVariable('item'), 'VAR')
        .appendField('by');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#f97316');
      this.setTooltip('Increase or decrease a numeric variable.');
    }
  };

  Blockly.Blocks.robot_get_variable = {
    init() {
      this.appendDummyInput()
        .appendField(new Blockly.FieldVariable('item'), 'VAR');
      this.setOutput(true, null);
      this.setColour('#f97316');
      this.setTooltip('Get the value of a variable.');
    }
  };

  // FUNCTIONS
  Blockly.Blocks.robot_function_def = {
    init() {
      this.appendDummyInput()
        .appendField('function')
        .appendField(new Blockly.FieldTextInput('my_function'), 'NAME');
      this.appendStatementInput('BODY')
        .setCheck(null)
        .appendField('do');
      this.setColour('#8b5cf6');
      this.setTooltip('Define a custom function.');
      this.contextMenu = false;
    }
  };

  Blockly.Blocks.robot_function_call = {
    init() {
      this.appendDummyInput()
        .appendField('call')
        .appendField(new Blockly.FieldTextInput('my_function'), 'NAME');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#8b5cf6');
      this.setTooltip('Call a function.');
    }
  };

  // OPERATORS
  Blockly.Blocks.robot_math_arithmetic = {
    init() {
      this.appendValueInput('A')
        .setCheck('Number');
      this.appendDummyInput()
        .appendField(new Blockly.FieldDropdown([
          ['+', 'ADD'],
          ['-', 'MINUS'],
          ['×', 'MULTIPLY'],
          ['÷', 'DIVIDE']
        ]), 'OP');
      this.appendValueInput('B')
        .setCheck('Number');
      this.setOutput(true, 'Number');
      this.setColour('#ec4899');
      this.setTooltip('Arithmetic operations.');
    }
  };

  Blockly.Blocks.robot_logic_compare = {
    init() {
      this.appendValueInput('A')
        .setCheck(null);
      this.appendDummyInput()
        .appendField(new Blockly.FieldDropdown([
          ['=', 'EQ'],
          ['≠', 'NEQ'],
          ['<', 'LT'],
          ['≤', 'LTE'],
          ['>', 'GT'],
          ['≥', 'GTE']
        ]), 'OP');
      this.appendValueInput('B')
        .setCheck(null);
      this.setOutput(true, 'Boolean');
      this.setColour('#06b6d4');
      this.setTooltip('Comparison operations.');
    }
  };

  Blockly.Blocks.robot_logic_operation = {
    init() {
      this.appendValueInput('A')
        .setCheck('Boolean');
      this.appendDummyInput()
        .appendField(new Blockly.FieldDropdown([
          ['and', 'AND'],
          ['or', 'OR']
        ]), 'OP');
      this.appendValueInput('B')
        .setCheck('Boolean');
      this.setOutput(true, 'Boolean');
      this.setColour('#06b6d4');
      this.setTooltip('Logical operations.');
    }
  };

  Blockly.Blocks.robot_logic_not = {
    init() {
      this.appendValueInput('BOOL')
        .setCheck('Boolean')
        .appendField('not');
      this.setOutput(true, 'Boolean');
      this.setColour('#06b6d4');
      this.setTooltip('Logical NOT operation.');
    }
  };

  Blockly.Blocks.robot_number = {
    init() {
      this.appendDummyInput()
        .appendField(new Blockly.FieldNumber(0), 'NUM');
      this.setOutput(true, 'Number');
      this.setColour('#fbbf24');
      this.setTooltip('A number value.');
    }
  };

  Blockly.Blocks.robot_text = {
    init() {
      this.appendDummyInput()
        .appendField(new Blockly.FieldTextInput(''), 'TEXT');
      this.setOutput(true, 'String');
      this.setColour('#fbbf24');
      this.setTooltip('A text value.');
    }
  };

  Blockly.Blocks.robot_true = {
    init() {
      this.appendDummyInput().appendField('true');
      this.setOutput(true, 'Boolean');
      this.setColour('#06b6d4');
    }
  };

  Blockly.Blocks.robot_false = {
    init() {
      this.appendDummyInput().appendField('false');
      this.setOutput(true, 'Boolean');
      this.setColour('#06b6d4');
    }
  };

  // ── Sensor blocks ─────────────────────────────────────────────────────────

  Blockly.Blocks.robot_get_ultrasonic = {
    init() {
      this.appendDummyInput().appendField('Get Distance (cm)');
      this.setOutput(true, 'Number');
      this.setColour('#3f7cac');
      this.setTooltip('Returns ultrasonic distance sensor reading in centimetres.');
    }
  };

  Blockly.Blocks.robot_get_ir = {
    init() {
      this.appendDummyInput().appendField('IR Detected?');
      this.setOutput(true, 'Boolean');
      this.setColour('#0e7490');
      this.setTooltip('Returns true when the IR obstacle sensor detects an object.');
    }
  };

  Blockly.Blocks.robot_get_light = {
    init() {
      this.appendDummyInput().appendField('Get Light Level');
      this.setOutput(true, 'Number');
      this.setColour('#b45309');
      this.setTooltip('Returns light intensity (0 = dark, 1023 = bright).');
    }
  };

  Blockly.Blocks.robot_get_temperature = {
    init() {
      this.appendDummyInput().appendField('Get Temperature (\u00b0C)');
      this.setOutput(true, 'Number');
      this.setColour('#dc2626');
      this.setTooltip('Returns temperature reading in degrees Celsius.');
    }
  };

  Blockly.Blocks.robot_get_sound = {
    init() {
      this.appendDummyInput().appendField('Sound Detected?');
      this.setOutput(true, 'Boolean');
      this.setColour('#7c3aed');
      this.setTooltip('Returns true when the sound sensor detects a noise.');
    }
  };

  // ── Output blocks ─────────────────────────────────────────────────────────

  Blockly.Blocks.robot_set_led_brightness = {
    init() {
      this.appendValueInput('VALUE')
        .setCheck('Number')
        .appendField('Set LED brightness');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Set LED brightness (0 = off, 255 = full).');
    }
  };

  Blockly.Blocks.robot_set_led_color = {
    init() {
      this.appendValueInput('R').setCheck('Number').appendField('Set RGB  R');
      this.appendValueInput('G').setCheck('Number').appendField('G');
      this.appendValueInput('B').setCheck('Number').appendField('B');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Set RGB LED colour. Each channel: 0–255.');
    }
  };

  Blockly.Blocks.robot_blink_led = {
    init() {
      this.appendValueInput('TIMES').setCheck('Number').appendField('Blink LED ×');
      this.appendValueInput('DELAY_MS').setCheck('Number').appendField('delay (ms)');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Blink the LED a number of times with a given delay in ms.');
    }
  };

  Blockly.Blocks.robot_fade_led = {
    init() {
      this.appendValueInput('FROM_VAL').setCheck('Number').appendField('Fade LED from');
      this.appendValueInput('TO_VAL').setCheck('Number').appendField('to');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Fade the LED brightness from one value to another (0–255).');
    }
  };

  Blockly.Blocks.robot_play_tone = {
    init() {
      this.appendValueInput('FREQ').setCheck('Number').appendField('Play tone (Hz)');
      this.appendValueInput('DURATION').setCheck('Number').appendField('for (ms)');
      this.setInputsInline(true);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Play a tone at the given frequency (Hz) for the given duration (ms).');
    }
  };

  Blockly.Blocks.robot_stop_sound = {
    init() {
      this.appendDummyInput().appendField('Stop sound');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Stop any currently playing tone.');
    }
  };

  Blockly.Blocks.robot_play_melody = {
    init() {
      this.appendDummyInput()
        .appendField('Play melody')
        .appendField(new Blockly.FieldDropdown([
          ['Twinkle Twinkle',  'twinkle'],
          ['Happy Birthday',   'happy_birthday'],
          ['Mario Theme',      'mario'],
          ['C Major Scale',    'scale'],
          ['Alarm',            'alarm'],
        ]), 'MELODY');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Play a predefined melody through the buzzer.');
    }
  };

  Blockly.Blocks.robot_display_text = {
    init() {
      this.appendValueInput('TEXT')
        .setCheck(null)
        .appendField('Display text');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Send text to the serial monitor or connected display.');
    }
  };

  Blockly.Blocks.robot_clear_display = {
    init() {
      this.appendDummyInput().appendField('Clear display');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#c026d3');
      this.setTooltip('Clear the serial monitor / display.');
    }
  };

  // ── Motor & Servo blocks ──────────────────────────────────────────────────

  Blockly.Blocks.robot_motor_forward = {
    init() {
      this.appendValueInput('SPEED').setCheck('Number').appendField('Motor forward  speed');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#e67e22');
      this.setTooltip('Run motors forward at speed (0–255). Does not stop automatically.');
    }
  };

  Blockly.Blocks.robot_motor_backward = {
    init() {
      this.appendValueInput('SPEED').setCheck('Number').appendField('Motor backward  speed');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#e67e22');
      this.setTooltip('Run motors backward at speed (0–255).');
    }
  };

  Blockly.Blocks.robot_motor_turn_left = {
    init() {
      this.appendValueInput('SPEED').setCheck('Number').appendField('Turn left  speed');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#e67e22');
      this.setTooltip('Spin left motor backward and right motor forward at speed (0–255).');
    }
  };

  Blockly.Blocks.robot_motor_turn_right = {
    init() {
      this.appendValueInput('SPEED').setCheck('Number').appendField('Turn right  speed');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#e67e22');
      this.setTooltip('Spin right motor backward and left motor forward at speed (0–255).');
    }
  };

  Blockly.Blocks.robot_motor_stop = {
    init() {
      this.appendDummyInput().appendField('Stop motors');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#e67e22');
      this.setTooltip('Stop all DC motors immediately.');
    }
  };

  Blockly.Blocks.robot_set_servo = {
    init() {
      this.appendValueInput('ANGLE').setCheck('Number').appendField('Set servo angle °');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour('#e67e22');
      this.setTooltip('Rotate a servo motor to the given angle (0–180 degrees)');
    }
  };

  // ── math_number (built-in Blockly) — register generators elsewhere ────────
  // Block is provided by 'blockly/blocks'; no custom init needed.
}

function createNumberCommandBlock(type: string, label: string, field: string, colour: string) {
  Blockly.Blocks[type] = {
    init() {
      this.appendValueInput(field)
        .setCheck('Number')
        .appendField(label);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(colour);
    }
  };
}
