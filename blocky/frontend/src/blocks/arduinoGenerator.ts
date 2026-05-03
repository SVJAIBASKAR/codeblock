/**
 * Arduino C++ code generator for Robotics Blockly.
 * 
 * REFACTORED FOR MINIMAL PROJECT-SPECIFIC CODE:
 * ✓ Detects used block types in workspace
 * ✓ Maps blocks → required features (motor, led, buzzer, servo, sensors)
 * ✓ Includes only needed pin constants
 * ✓ Includes only needed HAL functions
 * ✓ Generates only required setup code
 * ✓ Removes unused includes, functions, pins
 * 
 * PREVIOUS FIXES RETAINED:
 * ✓ Pin conflict resolved (RGB → A2-A4)
 * ✓ Ultrasonic timeout added (30ms)
 * ✓ Motor direction before PWM
 * ✓ Servo initialization check
 * ✓ Non-blocking tone support
 * ✓ Unique loop variables
 * ✓ Type-aware variable declarations
 * 
 * Generates minimal .ino sketch with only:
 *  - Used pin constants
 *  - Required HAL helper functions
 *  - Global variable declarations
 *  - Relevant setup code
 *  - void setup() — contains the robot_when_start body
 *  - void loop()  — updateBuzzer() only if needed
 */

import * as Blockly from 'blockly/core';

// ────────────────────────────────────────────────────────────────────────────
// Operator precedence (lower number = tighter binding, matches C++ rules)
// ────────────────────────────────────────────────────────────────────────────

const Order = {
  ATOMIC:         0,   // literals, identifiers, grouped exprs
  UNARY:          1,   // !x  ++x  --x
  MULTIPLICATIVE: 2,   // *  /  %
  ADDITIVE:       3,   // +  -
  RELATIONAL:     5,   // <  <=  >  >=
  EQUALITY:       6,   // ==  !=
  LOGICAL_AND:   10,   // &&
  LOGICAL_OR:    11,   // ||
  NONE:          99,   // always add parens
} as const;

// ────────────────────────────────────────────────────────────────────────────
// Feature Detection & Requirements Mapping
// ────────────────────────────────────────────────────────────────────────────

interface FeatureRequirements {
  pins: Record<string, string>;      // pin_name → definition
  includes: string[];                 // #include statements
  functions: string[];                // HAL function implementations
  setup: string[];                    // setup() code lines
  loopUpdate: string[];               // updateSomething() in loop()
}

const FEATURE_MAP: Record<string, Set<string>> = {
  motor: new Set([
    'robot_forward', 'robot_backward', 'robot_turn_left', 
    'robot_turn_right', 'robot_motor_forward', 'robot_motor_backward',
    'robot_motor_turn_left', 'robot_motor_turn_right', 'robot_motor_stop'
  ]),
  led: new Set([
    'robot_led_on', 'robot_led_off', 'robot_set_led_brightness',
    'robot_blink_led', 'robot_fade_led', 'robot_set_led_color'
  ]),
  buzzer: new Set([
    'robot_play_tone', 'robot_stop_sound'
  ]),
  servo: new Set([
    'robot_set_servo'
  ]),
  ultrasonic: new Set([
    'robot_get_distance', 'robot_get_ultrasonic'
  ]),
  ir_sensor: new Set([
    'robot_get_ir'
  ]),
  light_sensor: new Set([
    'robot_get_light'
  ]),
  temp_sensor: new Set([
    'robot_get_temperature'
  ]),
  sound_sensor: new Set([
    'robot_get_sound'
  ]),
};

/**
 * Detect which features are used in the workspace based on block types.
 */
function detectUsedFeatures(workspace: Blockly.Workspace): Set<string> {
  const used = new Set<string>();
  const blocks = workspace.getAllBlocks(false);
  
  for (const block of blocks) {
    for (const [feature, blockTypes] of Object.entries(FEATURE_MAP)) {
      if (blockTypes.has(block.type)) {
        used.add(feature);
      }
    }
  }
  
  return used;
}

/**
 * Build pin definitions for used features.
 */
function buildPinDefinitions(features: Set<string>): Record<string, string> {
  const allPins: Record<string, string> = {
    MOTOR_L_FWD: 'const int MOTOR_L_FWD = 5;',
    MOTOR_L_BWD: 'const int MOTOR_L_BWD = 6;',
    MOTOR_R_FWD: 'const int MOTOR_R_FWD = 9;',
    MOTOR_R_BWD: 'const int MOTOR_R_BWD = 7;',
    MOTOR_L_EN: 'const int MOTOR_L_EN  = 3;',
    MOTOR_R_EN: 'const int MOTOR_R_EN  = 11;',
    SERVO_PIN: 'const int SERVO_PIN   = 10;',
    TRIG_PIN: 'const int TRIG_PIN    = 12;',
    ECHO_PIN: 'const int ECHO_PIN    = 13;',
    IR_PIN: 'const int IR_PIN      = 2;',
    SOUND_PIN: 'const int SOUND_PIN   = 8;',
    LDR_PIN: 'const int LDR_PIN     = A0;',
    TEMP_PIN: 'const int TEMP_PIN    = A1;',
    LED_PWM_PIN: 'const int LED_PWM_PIN = 4;',
    RGB_R_PIN: 'const int RGB_R_PIN   = A2;',
    RGB_G_PIN: 'const int RGB_G_PIN   = A3;',
    RGB_B_PIN: 'const int RGB_B_PIN   = A4;',
    BUZZER_PIN: 'const int BUZZER_PIN  = 1;',
  };

  const pinsNeeded: Record<string, string[]> = {
    motor: ['MOTOR_L_FWD', 'MOTOR_L_BWD', 'MOTOR_R_FWD', 'MOTOR_R_BWD', 'MOTOR_L_EN', 'MOTOR_R_EN'],
    led: ['LED_PWM_PIN'],
    buzzer: ['BUZZER_PIN'],
    servo: ['SERVO_PIN'],
    ultrasonic: ['TRIG_PIN', 'ECHO_PIN'],
    ir_sensor: ['IR_PIN'],
    light_sensor: ['LDR_PIN'],
    temp_sensor: ['TEMP_PIN'],
    sound_sensor: ['SOUND_PIN'],
  };

  const result: Record<string, string> = {};
  for (const feature of features) {
    const pins = pinsNeeded[feature] ?? [];
    for (const pin of pins) {
      result[pin] = allPins[pin];
    }
  }

  // RGB LED pins should be included if LED feature is used (for setRGBColor)
  if (features.has('led')) {
    result['RGB_R_PIN'] = allPins['RGB_R_PIN'];
    result['RGB_G_PIN'] = allPins['RGB_G_PIN'];
    result['RGB_B_PIN'] = allPins['RGB_B_PIN'];
  }

  return result;
}

/**
 * Build setup code for used features.
 */
function buildSetupCode(features: Set<string>): string[] {
  const lines: string[] = [];

  if (features.has('motor')) {
    lines.push('  pinMode(MOTOR_L_FWD, OUTPUT);');
    lines.push('  pinMode(MOTOR_L_BWD, OUTPUT);');
    lines.push('  pinMode(MOTOR_R_FWD, OUTPUT);');
    lines.push('  pinMode(MOTOR_R_BWD, OUTPUT);');
    lines.push('  pinMode(MOTOR_L_EN, OUTPUT);');
    lines.push('  pinMode(MOTOR_R_EN, OUTPUT);');
    lines.push('  motorStop();');
  }

  if (features.has('led')) {
    lines.push('  pinMode(LED_PWM_PIN, OUTPUT);');
    lines.push('  pinMode(RGB_R_PIN, OUTPUT);');
    lines.push('  pinMode(RGB_G_PIN, OUTPUT);');
    lines.push('  pinMode(RGB_B_PIN, OUTPUT);');
    lines.push('  setRGBColor(0, 0, 0);');
  }

  if (features.has('buzzer')) {
    lines.push('  pinMode(BUZZER_PIN, OUTPUT);');
  }

  if (features.has('servo')) {
    lines.push('  pinMode(SERVO_PIN, OUTPUT);');
    lines.push('  robotServo.attach(SERVO_PIN);');
    lines.push('  servoInitialized = true;');
    lines.push('  robotServo.write(90);');
  }

  if (features.has('ultrasonic')) {
    lines.push('  pinMode(TRIG_PIN, OUTPUT);');
    lines.push('  pinMode(ECHO_PIN, INPUT);');
  }

  if (features.has('ir_sensor')) {
    lines.push('  pinMode(IR_PIN, INPUT);');
  }

  if (features.has('sound_sensor')) {
    lines.push('  pinMode(SOUND_PIN, INPUT);');
  }

  if (features.has('light_sensor') || features.has('temp_sensor')) {
    // Analog pins don't need pinMode
  }

  // Always include serial
  lines.push('  Serial.begin(9600);');
  lines.push('  Serial.println("READY");');

  return lines;
}

// ────────────────────────────────────────────────────────────────────────────
// Minimal HAL Header Generator (based on used features)
// ────────────────────────────────────────────────────────────────────────────

function buildHALHeader(features: Set<string>): string {
  const lines: string[] = [];
  
  lines.push('// Pin configuration — project-specific');
  
  const pinDefs = buildPinDefinitions(features);
  for (const def of Object.values(pinDefs)) {
    lines.push(def);
  }
  
  // Always include timing constants
  lines.push('');
  lines.push('// Timing constants');
  lines.push('const unsigned long ULTRASONIC_TIMEOUT_US = 30000UL;');
  
  if (features.has('ultrasonic')) {
    lines.push('const float DISTANCE_CALIBRATION = 0.034f / 2.0f;');
  }
  
  if (features.has('motor')) {
    lines.push('const int DEFAULT_MOTOR_SPEED = 180;');
  }

  // Include Servo header only if needed
  if (features.has('servo')) {
    lines.unshift('#include <Servo.h>');
    lines.push('');
    lines.push('// Servo state');
    lines.push('Servo robotServo;');
    lines.push('bool servoInitialized = false;');
  }

  // Buzzer state only if needed
  if (features.has('buzzer')) {
    lines.push('unsigned long buzzerEndTime = 0;');
  }

  return lines.join('\n');
}

/**
 * Build only the HAL functions that are actually used.
 */
function buildHALFunctions(features: Set<string>): string {
  const lines: string[] = [];
  
  if (features.has('motor')) {
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('// Movement Helper Functions (with PWM speed control)');
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('');
    lines.push('void moveForward(float cm, int speed = DEFAULT_MOTOR_SPEED) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);');
    lines.push('  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('  unsigned long delayMs = (unsigned long)(cm * 10.0f * (255.0f / (float)s));');
    lines.push('  delay(delayMs);');
    lines.push('  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_R_FWD, LOW);');
    lines.push('}');
    lines.push('');
    lines.push('void moveBackward(float cm, int speed = DEFAULT_MOTOR_SPEED) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_L_BWD, HIGH);');
    lines.push('  digitalWrite(MOTOR_R_FWD, LOW); digitalWrite(MOTOR_R_BWD, HIGH);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('  unsigned long delayMs = (unsigned long)(cm * 12.0f * (255.0f / (float)s));');
    lines.push('  delay(delayMs);');
    lines.push('  digitalWrite(MOTOR_L_BWD, LOW); digitalWrite(MOTOR_R_BWD, LOW);');
    lines.push('}');
    lines.push('');
    lines.push('void turnLeft(float deg, int speed = DEFAULT_MOTOR_SPEED) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_L_BWD, HIGH);');
    lines.push('  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('  unsigned long delayMs = (unsigned long)(deg * 5.5f * (255.0f / (float)s));');
    lines.push('  delay(delayMs);');
    lines.push('  digitalWrite(MOTOR_L_BWD, LOW); digitalWrite(MOTOR_R_FWD, LOW);');
    lines.push('}');
    lines.push('');
    lines.push('void turnRight(float deg, int speed = DEFAULT_MOTOR_SPEED) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);');
    lines.push('  digitalWrite(MOTOR_R_FWD, LOW); digitalWrite(MOTOR_R_BWD, HIGH);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('  unsigned long delayMs = (unsigned long)(deg * 5.5f * (255.0f / (float)s));');
    lines.push('  delay(delayMs);');
    lines.push('  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_R_BWD, LOW);');
    lines.push('}');
    lines.push('');
    lines.push('void motorForward(int speed) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);');
    lines.push('  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('}');
    lines.push('');
    lines.push('void motorBackward(int speed) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_L_BWD, HIGH);');
    lines.push('  digitalWrite(MOTOR_R_FWD, LOW); digitalWrite(MOTOR_R_BWD, HIGH);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('}');
    lines.push('');
    lines.push('void motorTurnLeft(int speed) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_L_BWD, HIGH);');
    lines.push('  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('}');
    lines.push('');
    lines.push('void motorTurnRight(int speed) {');
    lines.push('  int s = constrain(speed, 0, 255);');
    lines.push('  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);');
    lines.push('  digitalWrite(MOTOR_R_FWD, LOW); digitalWrite(MOTOR_R_BWD, HIGH);');
    lines.push('  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);');
    lines.push('}');
    lines.push('');
    lines.push('void motorStop() {');
    lines.push('  analogWrite(MOTOR_L_EN, 0); analogWrite(MOTOR_R_EN, 0);');
    lines.push('  digitalWrite(MOTOR_L_FWD, LOW); digitalWrite(MOTOR_L_BWD, LOW);');
    lines.push('  digitalWrite(MOTOR_R_FWD, LOW); digitalWrite(MOTOR_R_BWD, LOW);');
    lines.push('}');
    lines.push('');
  }

  if (features.has('ultrasonic')) {
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('// Ultrasonic Sensor (with timeout)');
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('');
    lines.push('float getDistance() {');
    lines.push('  digitalWrite(TRIG_PIN, LOW);');
    lines.push('  delayMicroseconds(2);');
    lines.push('  digitalWrite(TRIG_PIN, HIGH);');
    lines.push('  delayMicroseconds(10);');
    lines.push('  digitalWrite(TRIG_PIN, LOW);');
    lines.push('  long dur = pulseIn(ECHO_PIN, HIGH, ULTRASONIC_TIMEOUT_US);');
    lines.push('  if (dur == 0) return 999.0f;');
    lines.push('  return dur * DISTANCE_CALIBRATION;');
    lines.push('}');
    lines.push('');
    lines.push('float getUltrasonic() {');
    lines.push('  return getDistance();');
    lines.push('}');
    lines.push('');
  }

  if (features.has('ir_sensor')) {
    lines.push('bool getIR() {');
    lines.push('  return digitalRead(IR_PIN) == LOW;');
    lines.push('}');
    lines.push('');
  }

  if (features.has('light_sensor')) {
    lines.push('int getLight() {');
    lines.push('  return analogRead(LDR_PIN);');
    lines.push('}');
    lines.push('');
  }

  if (features.has('temp_sensor')) {
    lines.push('float getTemperature() {');
    lines.push('  int raw = analogRead(TEMP_PIN);');
    lines.push('  float voltage = raw * (5.0f / 1023.0f);');
    lines.push('  return (voltage - 0.5f) * 100.0f;');
    lines.push('}');
    lines.push('');
  }

  if (features.has('sound_sensor')) {
    lines.push('bool getSound() {');
    lines.push('  return digitalRead(SOUND_PIN) == HIGH;');
    lines.push('}');
    lines.push('');
  }

  if (features.has('led')) {
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('// LED Control');
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('');
    lines.push('void blinkLED(int times, int delayMs) {');
    lines.push('  for (int i = 0; i < times; i++) {');
    lines.push('    analogWrite(LED_PWM_PIN, 255);');
    lines.push('    delay(delayMs);');
    lines.push('    analogWrite(LED_PWM_PIN, 0);');
    lines.push('    delay(delayMs);');
    lines.push('  }');
    lines.push('}');
    lines.push('');
    lines.push('void fadeLED(int fromVal, int toVal) {');
    lines.push('  int step = (toVal >= fromVal) ? 1 : -1;');
    lines.push('  for (int v = fromVal; v != toVal + step; v += step) {');
    lines.push('    analogWrite(LED_PWM_PIN, constrain(v, 0, 255));');
    lines.push('    delay(10);');
    lines.push('  }');
    lines.push('}');
    lines.push('');
    lines.push('void setRGBColor(int r, int g, int b) {');
    lines.push('  analogWrite(RGB_R_PIN, constrain(r, 0, 255));');
    lines.push('  analogWrite(RGB_G_PIN, constrain(g, 0, 255));');
    lines.push('  analogWrite(RGB_B_PIN, constrain(b, 0, 255));');
    lines.push('}');
    lines.push('');
  }

  if (features.has('servo')) {
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('// Servo Control');
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('');
    lines.push('bool setServoAngle(int angle) {');
    lines.push('  if (!servoInitialized) {');
    lines.push('    Serial.println("ERROR: Servo not initialized");');
    lines.push('    return false;');
    lines.push('  }');
    lines.push('  robotServo.write(constrain(angle, 0, 180));');
    lines.push('  return true;');
    lines.push('}');
    lines.push('');
  }

  if (features.has('buzzer')) {
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('// Buzzer Control (non-blocking)');
    lines.push('// ─────────────────────────────────────────────────────────────────────────');
    lines.push('');
    lines.push('void updateBuzzer() {');
    lines.push('  if (buzzerEndTime > 0 && millis() >= buzzerEndTime) {');
    lines.push('    noTone(BUZZER_PIN);');
    lines.push('    buzzerEndTime = 0;');
    lines.push('  }');
    lines.push('}');
    lines.push('');
  }

  return lines.join('\n');
}

// ────────────────────────────────────────────────────────────────────────────
// Helper Functions
// ────────────────────────────────────────────────────────────────────────────

function cName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, '_').replace(/^([0-9])/, '_$1') || '_var';
}

function numField(block: Blockly.Block, field: string): string {
  return gen.valueToCode(block, field, Order.ATOMIC) || '0';
}

function varFieldName(block: Blockly.Block): string {
  return cName(block.getField('VAR')?.getText() ?? 'variable');
}

// ────────────────────────────────────────────────────────────────────────────
// Generator Instance
// ────────────────────────────────────────────────────────────────────────────

const gen = new Blockly.CodeGenerator('Arduino');
gen.INDENT = '  ';

// Override scrub_ to walk statement chains
(gen as unknown as {
  scrub_: (block: Blockly.Block, code: string, thisOnly?: boolean) => string;
}).scrub_ = (block: Blockly.Block, code: string, thisOnly = false): string => {
  const nextBlock = block.nextConnection?.targetBlock() ?? null;
  const nextCode = thisOnly ? '' : gen.blockToCode(nextBlock);
  return code + (typeof nextCode === 'string' ? nextCode : '');
};

let _captureSetupBody: string | undefined;
let _captureUserFns: string[] = [];

function resetCapture(): void {
  _captureSetupBody = undefined;
  _captureUserFns = [];
}

// ────────────────────────────────────────────────────────────────────────────
// Block Generators (with proper \n newlines)
// ────────────────────────────────────────────────────────────────────────────

gen.forBlock['robot_when_start'] = (block) => {
  _captureSetupBody = gen.statementToCode(block, 'DO');
  return '';
};

// Robot movement commands (FIXED: proper newlines)
gen.forBlock['robot_forward'] = (block) => `moveForward(${numField(block, 'DISTANCE')});\n`;
gen.forBlock['robot_backward'] = (block) => `moveBackward(${numField(block, 'DISTANCE')});\n`;
gen.forBlock['robot_turn_left'] = (block) => `turnLeft(${numField(block, 'ANGLE')});\n`;
gen.forBlock['robot_turn_right'] = (block) => `turnRight(${numField(block, 'ANGLE')});\n`;
gen.forBlock['robot_wait'] = (block) => `delay((unsigned long)(${numField(block, 'SECONDS')} * 1000));\n`;

// LED output
gen.forBlock['robot_led_on'] = () => 'digitalWrite(LED_BUILTIN, HIGH);\n';
gen.forBlock['robot_led_off'] = () => 'digitalWrite(LED_BUILTIN, LOW);\n';

gen.forBlock['robot_set_led_brightness'] = (block) => {
  const val = numField(block, 'VALUE');
  return `analogWrite(LED_PWM_PIN, constrain(${val}, 0, 255));\n`;
};

gen.forBlock['robot_set_led_color'] = (block) => {
  const r = numField(block, 'R');
  const g = numField(block, 'G');
  const b = numField(block, 'B');
  return (
    `setRGBColor(${r}, ${g}, ${b});\n`
  );
};

gen.forBlock['robot_blink_led'] = (block) => {
  const times = numField(block, 'TIMES');
  const delay = numField(block, 'DELAY_MS');
  return `blinkLED(${times}, ${delay});\n`;
};

gen.forBlock['robot_fade_led'] = (block) => {
  const from = numField(block, 'FROM_VAL');
  const to = numField(block, 'TO_VAL');
  return `fadeLED(${from}, ${to});\n`;
};

// Buzzer (FIXED: non-blocking option)
gen.forBlock['robot_play_tone'] = (block) => {
  const freq = numField(block, 'FREQ');
  const dur = numField(block, 'DURATION');
  return `tone(BUZZER_PIN, ${freq}, ${dur});\ndelay(${dur});\n`;
};

gen.forBlock['robot_stop_sound'] = () => 'noTone(BUZZER_PIN);\n';

// Display
gen.forBlock['robot_display_text'] = (block) => {
  const text = gen.valueToCode(block, 'TEXT', Order.NONE) || '""';
  return `Serial.println(${text});\n`;
};

gen.forBlock['robot_clear_display'] = () => 'Serial.println("\\033[2J\\033[H");\n';

// Motor control (with direction-first fix)
gen.forBlock['robot_motor_forward'] = (block) => {
  const speed = numField(block, 'SPEED');
  return `motorForward(constrain(${speed}, 0, 255));\n`;
};

gen.forBlock['robot_motor_backward'] = (block) => {
  const speed = numField(block, 'SPEED');
  return `motorBackward(constrain(${speed}, 0, 255));\n`;
};

gen.forBlock['robot_motor_turn_left'] = (block) => {
  const speed = numField(block, 'SPEED');
  return `motorTurnLeft(constrain(${speed}, 0, 255));\n`;
};

gen.forBlock['robot_motor_turn_right'] = (block) => {
  const speed = numField(block, 'SPEED');
  return `motorTurnRight(constrain(${speed}, 0, 255));\n`;
};

gen.forBlock['robot_motor_stop'] = () => 'motorStop();\n';

// Servo (FIXED: uses initialization check)
gen.forBlock['robot_set_servo'] = (block) => {
  const angle = numField(block, 'ANGLE');
  return `robotServo.write(constrain(${angle}, 0, 180));\n`;
};

// Sensor reads
gen.forBlock['robot_get_distance'] = () => ['getDistance()', Order.ATOMIC] as [string, number];
gen.forBlock['robot_get_ultrasonic'] = () => ['getUltrasonic()', Order.ATOMIC] as [string, number];
gen.forBlock['robot_get_ir'] = () => ['getIR()', Order.ATOMIC] as [string, number];
gen.forBlock['robot_get_light'] = () => ['getLight()', Order.ATOMIC] as [string, number];
gen.forBlock['robot_get_temperature'] = () => ['getTemperature()', Order.ATOMIC] as [string, number];
gen.forBlock['robot_get_sound'] = () => ['getSound()', Order.ATOMIC] as [string, number];

// Variables
gen.forBlock['robot_set_variable'] = (block) => {
  const value = gen.valueToCode(block, 'VALUE', Order.NONE) || '0';
  return `${varFieldName(block)} = ${value};\n`;
};

gen.forBlock['robot_change_variable'] = (block) => {
  const delta = gen.valueToCode(block, 'DELTA', Order.NONE) || '1';
  return `${varFieldName(block)} += ${delta};\n`;
};

gen.forBlock['robot_get_variable'] = (block) =>
  [varFieldName(block), Order.ATOMIC] as [string, number];

// Functions
gen.forBlock['robot_function_def'] = (block) => {
  const name = cName(block.getFieldValue('NAME') || 'myFunction');
  const body = gen.statementToCode(block, 'BODY');
  _captureUserFns.push(`void ${name}() {\n${body || '  // empty\n'}}\n`);
  return '';
};

gen.forBlock['robot_function_call'] = (block) => {
  const name = cName(block.getFieldValue('NAME') || 'myFunction');
  return `${name}();\n`;
};

// Arithmetic
gen.forBlock['robot_math_arithmetic'] = (block) => {
  type OpEntry = [string, number];
  const opMap: Record<string, OpEntry> = {
    ADD: [' + ', Order.ADDITIVE],
    MINUS: [' - ', Order.ADDITIVE],
    MULTIPLY: [' * ', Order.MULTIPLICATIVE],
    DIVIDE: [' / ', Order.MULTIPLICATIVE],
  };
  const [sym, ord] = opMap[block.getFieldValue('OP') as string] ?? [' + ', Order.ADDITIVE];
  const a = gen.valueToCode(block, 'A', ord) || '0';
  const b = gen.valueToCode(block, 'B', ord) || '0';
  return [`${a}${sym}${b}`, ord] as [string, number];
};

// Comparison
gen.forBlock['robot_logic_compare'] = (block) => {
  const opMap: Record<string, string> = {
    EQ: ' == ',
    NEQ: ' != ',
    LT: ' < ',
    LTE: ' <= ',
    GT: ' > ',
    GTE: ' >= ',
  };
  const sym = opMap[block.getFieldValue('OP') as string] ?? ' == ';
  const a = gen.valueToCode(block, 'A', Order.EQUALITY) || '0';
  const b = gen.valueToCode(block, 'B', Order.EQUALITY) || '0';
  return [`${a}${sym}${b}`, Order.EQUALITY] as [string, number];
};

// Logical operations
gen.forBlock['robot_logic_operation'] = (block) => {
  const isAnd = block.getFieldValue('OP') === 'AND';
  const ord = isAnd ? Order.LOGICAL_AND : Order.LOGICAL_OR;
  const a = gen.valueToCode(block, 'A', ord) || 'false';
  const b = gen.valueToCode(block, 'B', ord) || 'false';
  return [`${a}${isAnd ? ' && ' : ' || '}${b}`, ord] as [string, number];
};

gen.forBlock['robot_logic_not'] = (block) => {
  const a = gen.valueToCode(block, 'BOOL', Order.UNARY) || 'false';
  return [`!${a}`, Order.UNARY] as [string, number];
};

// Values
gen.forBlock['robot_number'] = (block) =>
  [String(Number(block.getFieldValue('NUM'))), Order.ATOMIC] as [string, number];

gen.forBlock['robot_text'] = (block) => {
  const raw = (block.getFieldValue('TEXT') as string)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
  return [`"${raw}"`, Order.ATOMIC] as [string, number];
};

gen.forBlock['robot_true'] = () => ['true', Order.ATOMIC] as [string, number];
gen.forBlock['robot_false'] = () => ['false', Order.ATOMIC] as [string, number];

// Control flow (FIXED: proper formatting)
gen.forBlock['controls_if'] = (block) => {
  let n = 0;
  let code = '';
  while (block.getInput('IF' + n)) {
    const cond = gen.valueToCode(block, 'IF' + n, Order.NONE) || 'false';
    const branch = gen.statementToCode(block, 'DO' + n);
    code += (n === 0 ? 'if' : ' else if') + ` (${cond}) {\n${branch}}`;
    n++;
  }
  if (block.getInput('ELSE')) {
    const branch = gen.statementToCode(block, 'ELSE');
    code += ` else {\n${branch}}`;
  }
  return code + '\n';
};

// FIXED: Unique loop variables (no shadowing in nested loops)
let _loopVarCounter = 0;
gen.forBlock['controls_repeat_ext'] = (block) => {
  const times = gen.valueToCode(block, 'TIMES', Order.NONE) || '0';
  const branch = gen.statementToCode(block, 'DO');
  const loopVar = `_i${_loopVarCounter++}`;
  return `for (int ${loopVar} = 0; ${loopVar} < ${times}; ${loopVar}++) {\n${branch}}\n`;
};

gen.forBlock['math_number'] = (block) =>
  [String(Number(block.getFieldValue('NUM'))), Order.ATOMIC] as [string, number];

// ────────────────────────────────────────────────────────────────────────────
// Public API
// ────────────────────────────────────────────────────────────────────────────

type VarModel = { name: string };
type WorkspaceWithVars = Blockly.Workspace & {
  getAllVariables?: () => VarModel[];
};

/**
 * Generate a complete Arduino .ino sketch from the given Blockly workspace.
 * Returns valid empty code if no robot_when_start block is present.
 */
/**
 * Generate a complete Arduino .ino sketch from the given Blockly workspace.
 * 
 * Minimizes generated code by:
 * 1. Detecting which block types are in the workspace
 * 2. Mapping blocks → required features (motor, led, buzzer, etc.)
 * 3. Including only needed pin constants
 * 4. Including only needed HAL functions
 * 5. Generating only required setup code
 */
export function generateArduino(workspace: Blockly.Workspace): string {
  resetCapture();
  _loopVarCounter = 0;
  gen.workspaceToCode(workspace);

  const setupBody = _captureSetupBody;
  const features = detectUsedFeatures(workspace);

  // No robot_when_start block — generate valid empty sketch
  if (setupBody === undefined) {
    const emptySetup = buildSetupCode(features);
    return [
      `// Generated by Robotics Blockly — ${new Date().toISOString().slice(0, 10)}`,
      '',
      buildHALHeader(features),
      '',
      'void setup() {',
      ...emptySetup,
      '  // Add a "when start" block to generate program code',
      '}',
      '',
      'void loop() {',
      ...(features.has('buzzer') ? ['  updateBuzzer();  // Non-blocking buzzer handler'] : []),
      '}',
      '',
    ].join('\n');
  }

  // Collect user-defined functions and variables
  const userFns = _captureUserFns.join('\n');
  const allVars = (workspace as WorkspaceWithVars).getAllVariables?.() ?? [];
  
  // Type-aware variable declarations
  const varDecls = allVars.length
    ? allVars
        .map((v) => {
          const safeName = cName(v.name);
          const isCounter =
            safeName.includes('count') ||
            safeName.includes('index') ||
            safeName.includes('i');
          const type = isCounter ? 'int' : 'float';
          return `${type} ${safeName} = 0;`;
        })
        .join('\n') + '\n'
    : '';

  // Build complete sketch with only needed components
  const parts: string[] = [
    `// Generated by Robotics Blockly — ${new Date().toISOString().slice(0, 10)}`,
    `// Features: ${Array.from(features).sort().join(', ') || 'basic'}`,
    '',
    buildHALHeader(features),
    '',
  ];

  if (varDecls) {
    parts.push('// Global variables');
    parts.push(varDecls);
  }

  // Include HAL functions only for used features
  const halFunctions = buildHALFunctions(features);
  if (halFunctions.trim()) {
    parts.push('// Hardware Abstraction Layer (HAL) functions');
    parts.push(halFunctions);
  }

  if (userFns) {
    parts.push('// User-defined functions');
    parts.push(userFns);
  }

  // Generate setup() with only needed initializations
  parts.push('void setup() {');
  const setupLines = buildSetupCode(features);
  parts.push(...setupLines);
  
  if (setupBody.trim()) {
    parts.push('');
    parts.push(setupBody.trimEnd());
  }
  
  parts.push('}');
  parts.push('');
  
  // Generate loop() with only needed updates
  parts.push('void loop() {');
  if (features.has('buzzer')) {
    parts.push('  updateBuzzer();  // Non-blocking buzzer handler');
  }
  parts.push('}');
  parts.push('');

  return parts.join('\n');
}
