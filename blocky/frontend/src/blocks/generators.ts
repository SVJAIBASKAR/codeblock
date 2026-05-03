import * as Blockly from 'blockly/core';
import { pythonGenerator, Order } from 'blockly/python';

import './roboticsBlocks';

// EVENT HANDLERS
pythonGenerator.forBlock.robot_when_start = (block) => {
  const body = pythonGenerator.statementToCode(block, 'DO');
  return `def main():\n${body || '    pass\n'}\nmain()\n`;
};

// ROBOT COMMANDS
pythonGenerator.forBlock.robot_forward = (block) => `robot.forward(${numVal(block, 'DISTANCE')})\n`;
pythonGenerator.forBlock.robot_backward = (block) => `robot.backward(${numVal(block, 'DISTANCE')})\n`;
pythonGenerator.forBlock.robot_turn_left = (block) => `robot.turn_left(${numVal(block, 'ANGLE')})\n`;
pythonGenerator.forBlock.robot_turn_right = (block) => `robot.turn_right(${numVal(block, 'ANGLE')})\n`;
pythonGenerator.forBlock.robot_wait = (block) => `robot.wait(${numVal(block, 'SECONDS')})\n`;
pythonGenerator.forBlock.robot_led_on = () => 'robot.led_on()\n';
pythonGenerator.forBlock.robot_led_off = () => 'robot.led_off()\n';

// ── Output ────────────────────────────────────────────────────────────────
pythonGenerator.forBlock.robot_set_led_brightness = (block) => {
  return `robot.set_led_brightness(${numVal(block, 'VALUE')})\n`;
};
pythonGenerator.forBlock.robot_set_led_color = (block) => {
  const r = numVal(block, 'R', '0');
  const g = numVal(block, 'G', '0');
  const b = numVal(block, 'B', '0');
  return `robot.set_led_color(${r}, ${g}, ${b})\n`;
};
pythonGenerator.forBlock.robot_blink_led = (block) => {
  const times = numVal(block, 'TIMES', '3');
  const delay = numVal(block, 'DELAY_MS', '500');
  return `robot.blink_led(${times}, ${delay})\n`;
};
pythonGenerator.forBlock.robot_fade_led = (block) => {
  const from = numVal(block, 'FROM_VAL', '0');
  const to   = numVal(block, 'TO_VAL', '255');
  return `robot.fade_led(${from}, ${to})\n`;
};
pythonGenerator.forBlock.robot_play_tone = (block) => {
  const freq = numVal(block, 'FREQ', '440');
  const dur  = numVal(block, 'DURATION', '500');
  return `robot.play_tone(${freq}, ${dur})\n`;
};
pythonGenerator.forBlock.robot_stop_sound   = () => 'robot.stop_sound()\n';
pythonGenerator.forBlock.robot_play_melody  = (block) => {
  const melody = block.getFieldValue('MELODY') || 'twinkle';
  return `robot.play_melody('${melody}')\n`;
};
pythonGenerator.forBlock.robot_display_text = (block) => {
  const text = pythonGenerator.valueToCode(block, 'TEXT', Order.NONE) || "''";
  return `robot.display(${text})\n`;
};
pythonGenerator.forBlock.robot_clear_display = () => 'robot.clear_display()\n';

// ── Motor & Servo ──────────────────────────────────────────────────────────
pythonGenerator.forBlock.robot_motor_forward = (block) => {
  return `robot.move_forward(${numVal(block, 'SPEED')})\n`;
};
pythonGenerator.forBlock.robot_motor_backward = (block) => {
  return `robot.move_backward(${numVal(block, 'SPEED')})\n`;
};
pythonGenerator.forBlock.robot_motor_turn_left = (block) => {
  return `robot.motor_turn_left(${numVal(block, 'SPEED')})\n`;
};
pythonGenerator.forBlock.robot_motor_turn_right = (block) => {
  return `robot.motor_turn_right(${numVal(block, 'SPEED')})\n`;
};
pythonGenerator.forBlock.robot_motor_stop = () => 'robot.stop()\n';
pythonGenerator.forBlock.robot_set_servo = (block) => {
  const angle = numVal(block, 'ANGLE');
  return `robot.set_servo(${angle})\n`;
};
pythonGenerator.forBlock.robot_get_distance = () => ['robot.get_distance()', Order.FUNCTION_CALL];

// SENSORS
pythonGenerator.forBlock.robot_get_ultrasonic  = () => ['robot.get_ultrasonic()',  Order.FUNCTION_CALL];
pythonGenerator.forBlock.robot_get_ir          = () => ['robot.get_ir()',          Order.FUNCTION_CALL];
pythonGenerator.forBlock.robot_get_light       = () => ['robot.get_light()',       Order.FUNCTION_CALL];
pythonGenerator.forBlock.robot_get_temperature = () => ['robot.get_temperature()', Order.FUNCTION_CALL];
pythonGenerator.forBlock.robot_get_sound       = () => ['robot.get_sound()',       Order.FUNCTION_CALL];

// VARIABLES
pythonGenerator.forBlock.robot_set_variable = (block) => {
  const varName = block.getField('VAR')?.getText() ?? 'variable';
  const value = pythonGenerator.valueToCode(block, 'VALUE', Order.NONE) || '0';
  return `${varName} = ${value}\n`;
};

pythonGenerator.forBlock.robot_change_variable = (block) => {
  const varName = block.getField('VAR')?.getText() ?? 'variable';
  const delta = pythonGenerator.valueToCode(block, 'DELTA', Order.NONE) || '1';
  return `${varName} += ${delta}\n`;
};

pythonGenerator.forBlock.robot_get_variable = (block) => {
  const varName = block.getField('VAR')?.getText() ?? 'variable';
  return [varName, Order.ATOMIC];
};

// FUNCTIONS
pythonGenerator.forBlock.robot_function_def = (block) => {
  const funcName = block.getFieldValue('NAME') || 'my_function';
  const body = pythonGenerator.statementToCode(block, 'BODY');
  const code = `def ${funcName}():\n${body || '    pass'}\n\n`;
  pythonGenerator.definitions_[`fn_${funcName}`] = code;
  return '';
};

pythonGenerator.forBlock.robot_function_call = (block) => {
  const funcName = block.getFieldValue('NAME') || 'my_function';
  return `${funcName}()\n`;
};

// OPERATORS - ARITHMETIC
pythonGenerator.forBlock.robot_math_arithmetic = (block) => {
  const op = block.getFieldValue('OP');
  const a = pythonGenerator.valueToCode(block, 'A', Order.ADDITION) || '0';
  const b = pythonGenerator.valueToCode(block, 'B', Order.ADDITION) || '0';

  let code = '';
  let order = Order.ADDITION;

  switch (op) {
    case 'ADD':
      code = `${a} + ${b}`;
      break;
    case 'MINUS':
      code = `${a} - ${b}`;
      break;
    case 'MULTIPLY':
      code = `${a} * ${b}`;
      order = Order.MULTIPLICATION;
      break;
    case 'DIVIDE':
      code = `${a} / ${b}`;
      order = Order.MULTIPLICATION;
      break;
  }

  return [code, order];
};

// OPERATORS - COMPARISON
pythonGenerator.forBlock.robot_logic_compare = (block) => {
  const op = block.getFieldValue('OP');
  const a = pythonGenerator.valueToCode(block, 'A', Order.RELATIONAL) || '0';
  const b = pythonGenerator.valueToCode(block, 'B', Order.RELATIONAL) || '0';

  let code = '';

  switch (op) {
    case 'EQ':
      code = `${a} == ${b}`;
      break;
    case 'NEQ':
      code = `${a} != ${b}`;
      break;
    case 'LT':
      code = `${a} < ${b}`;
      break;
    case 'LTE':
      code = `${a} <= ${b}`;
      break;
    case 'GT':
      code = `${a} > ${b}`;
      break;
    case 'GTE':
      code = `${a} >= ${b}`;
      break;
  }

  return [code, Order.RELATIONAL];
};

// OPERATORS - LOGICAL
pythonGenerator.forBlock.robot_logic_operation = (block) => {
  const op = block.getFieldValue('OP');
  const a = pythonGenerator.valueToCode(block, 'A', Order.LOGICAL_AND) || 'False';
  const b = pythonGenerator.valueToCode(block, 'B', Order.LOGICAL_AND) || 'False';

  const code = op === 'AND' ? `${a} and ${b}` : `${a} or ${b}`;
  return [code, Order.LOGICAL_AND];
};

pythonGenerator.forBlock.robot_logic_not = (block) => {
  const a = pythonGenerator.valueToCode(block, 'BOOL', Order.LOGICAL_NOT) || 'False';
  return [`not ${a}`, Order.LOGICAL_NOT];
};

// VALUES
pythonGenerator.forBlock.robot_number = (block) => {
  const num = Number(block.getFieldValue('NUM'));
  return [String(num), Order.ATOMIC];
};

// math_number — built-in Blockly number block
pythonGenerator.forBlock.math_number = (block) => {
  const num = Number(block.getFieldValue('NUM'));
  return [String(num), Order.ATOMIC];
};

pythonGenerator.forBlock.robot_text = (block) => {
  const text = block.getFieldValue('TEXT');
  const code = `'${text.replace(/'/g, "\\'")}'`;
  return [code, Order.ATOMIC];
};

pythonGenerator.forBlock.robot_true = () => ['True', Order.ATOMIC];
pythonGenerator.forBlock.robot_false = () => ['False', Order.ATOMIC];

// controls_if and controls_repeat_ext are handled by Blockly's built-in Python generator.
// Overriding them here caused bugs (elseifCount_ undefined on a plain if block).

export function generatePython(workspace: Blockly.Workspace): string {
  pythonGenerator.definitions_ = {};
  const code = pythonGenerator.workspaceToCode(workspace);
  const definitions = Object.values(pythonGenerator.definitions_).join('');
  const full = definitions + code;
  return full.trim().length ? full : '# Add blocks to generate robot Python code.';
}

/** Read a numeric value input (connected block). Falls back to `fallback` when nothing is connected. */
function numVal(block: Blockly.Block, inputName: string, fallback = '0'): string {
  return pythonGenerator.valueToCode(block, inputName, Order.NONE) || fallback;
}
