# IMPLEMENTATION GUIDE: Arduino Code Generation Fixes

**Developer Guide for Applying QA Test Recommendations**

---

## FIX #1: PIN REASSIGNMENT (Critical)

**File:** `frontend/src/blocks/arduinoGenerator.ts`  
**Section:** HAL_HEADER constant (lines 33-39)

**Current Code (BROKEN):**
```typescript
const HAL_HEADER = `#include <Servo.h>

// ── Pin configuration (adjust to your wiring) ─────────────────────────────
const int MOTOR_L_FWD = 5;
const int MOTOR_L_BWD = 6;
const int MOTOR_R_FWD = 9;
const int MOTOR_R_BWD = 7;    // direction pin — digital only, no PWM needed
const int MOTOR_L_EN  = 3;    // L298N ENA — PWM speed for left motor
const int MOTOR_R_EN  = 11;   // L298N ENB — PWM speed for right motor
const int SERVO_PIN   = 10;   // servo signal wire (PWM)
const int TRIG_PIN    = 12;
const int ECHO_PIN    = 13;
const int IR_PIN      = 2;    // digital IR obstacle sensor (active-LOW)
const int SOUND_PIN   = A2;   // digital sound sensor (active-HIGH)
const int LDR_PIN     = A0;   // analog light-dependent resistor
const int TEMP_PIN    = A1;   // analog temperature sensor (NTC / TMP36)
const int LED_PWM_PIN = 4;    // PWM-capable LED output
const int RGB_R_PIN   = 5;    // shared with MOTOR_L_FWD — do not use RGB + motor simultaneously
const int RGB_G_PIN   = 6;    // shared with MOTOR_L_BWD
const int RGB_B_PIN   = A3;   // analog pin used as digital output for RGB blue channel
const int BUZZER_PIN  = 8;    // passive buzzer
```

**Fixed Code:**
```typescript
const HAL_HEADER = `#include <Servo.h>

// ── CORRECTED Pin configuration (conflicts resolved) ────────────────────
const int MOTOR_L_FWD = 5;    // PWM pin — left motor forward
const int MOTOR_L_BWD = 6;    // PWM pin — left motor backward
const int MOTOR_R_FWD = 9;    // PWM pin — right motor forward
const int MOTOR_R_BWD = 7;    // Digital pin — right motor backward
const int MOTOR_L_EN  = 3;    // PWM pin — left motor speed enable
const int MOTOR_R_EN  = 11;   // PWM pin — right motor speed enable
const int SERVO_PIN   = 10;   // PWM pin — servo control signal
const int TRIG_PIN    = 12;   // Digital — ultrasonic trigger
const int ECHO_PIN    = 13;   // Digital — ultrasonic echo
const int IR_PIN      = 2;    // Digital — IR obstacle detector (active-LOW)
const int SOUND_PIN   = 8;    // Digital — sound detector (active-HIGH)
const int LDR_PIN     = A0;   // Analog — light sensor
const int TEMP_PIN    = A1;   // Analog — temperature sensor
const int LED_PWM_PIN = 4;    // PWM — LED brightness
// RGB LED pins REASSIGNED to analog pins — NO CONFLICT!
const int RGB_R_PIN   = A2;   // Analog PWM — red channel ✓
const int RGB_G_PIN   = A3;   // Analog PWM — green channel ✓
const int RGB_B_PIN   = A4;   // NEW: Analog PWM — blue channel ✓
const int BUZZER_PIN  = 1;    // TX pin — WARNING: may conflict with serial

// Timing constants
const unsigned long ULTRASONIC_TIMEOUT_US = 30000UL;  // 30ms timeout
const float DISTANCE_CALIBRATION = 0.034f / 2.0f;
const int DEFAULT_MOTOR_SPEED = 180;  // 0-255
`;
```

---

## FIX #2: ULTRASONIC TIMEOUT (Critical)

**File:** `frontend/src/blocks/arduinoGenerator.ts`  
**Section:** getUltrasonic helper function (around line 90)

**Current Code (BROKEN):**
```typescript
float getUltrasonic() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  return pulseIn(ECHO_PIN, HIGH) * 0.034f / 2.0f;
}
```

**Fixed Code:**
```typescript
float getUltrasonic() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  long dur = pulseIn(ECHO_PIN, HIGH, 30000UL);  // 30ms timeout ✓
  return dur == 0 ? 999.0f : dur * 0.034f / 2.0f;
}
```

---

## FIX #3: MOTOR DIRECTION BEFORE PWM (High Priority)

**File:** `frontend/src/blocks/arduinoGenerator.ts`  
**Section:** Motor control functions (lines ~46-75)

**Current Code (BROKEN):**
```cpp
void moveForward(float cm) {
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_R_FWD, HIGH);
  delay((unsigned long)(cm * 10));
  digitalWrite(MOTOR_L_FWD, LOW);  digitalWrite(MOTOR_R_FWD, LOW);
}

void motorForward(int speed) {
  int s = constrain(speed, 0, 255);
  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);
}
```

**Fixed Code:**
```cpp
void moveForward(float cm, int speed) {
  int s = constrain(speed, 0, 255);
  // 1. Set direction FIRST
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);
  // 2. Then enable PWM
  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);
  // 3. Time movement
  unsigned long delayMs = (unsigned long)(cm * 10.0f * (255.0f / s));
  delay(delayMs);
  // 4. Stop
  digitalWrite(MOTOR_L_FWD, LOW);  digitalWrite(MOTOR_R_FWD, LOW);
}

void motorForward(int speed) {
  int s = constrain(speed, 0, 255);
  // Direction FIRST
  digitalWrite(MOTOR_L_FWD, HIGH); digitalWrite(MOTOR_L_BWD, LOW);
  digitalWrite(MOTOR_R_FWD, HIGH); digitalWrite(MOTOR_R_BWD, LOW);
  // Then PWM
  analogWrite(MOTOR_L_EN, s); analogWrite(MOTOR_R_EN, s);
}
```

---

## FIX #4: SERVO INITIALIZATION CHECK (High Priority)

**File:** `frontend/src/blocks/arduinoGenerator.ts`  
**Section:** HAL_HEADER and block generators

**Add to HAL_HEADER (after pin definitions):**
```cpp
// Servo initialization flag
Servo robotServo;
bool servoInitialized = false;
```

**Add new setup helper function to HAL_HEADER:**
```cpp
bool setServoAngle(int angle) {
  if (!servoInitialized) {
    Serial.println("ERROR: Servo not initialized");
    return false;
  }
  robotServo.write(constrain(angle, 0, 180));
  return true;
}
```

**Update SETUP_PINMODES:**
```typescript
const SETUP_PINMODES = `  pinMode(MOTOR_L_FWD, OUTPUT);
  pinMode(MOTOR_L_BWD, OUTPUT);
  pinMode(MOTOR_R_FWD, OUTPUT);
  pinMode(MOTOR_R_BWD, OUTPUT);
  pinMode(MOTOR_L_EN, OUTPUT);
  pinMode(MOTOR_R_EN, OUTPUT);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(IR_PIN, INPUT);
  pinMode(SOUND_PIN, INPUT);
  pinMode(LED_BUILTIN, OUTPUT);
  pinMode(LED_PWM_PIN, OUTPUT);
  pinMode(RGB_R_PIN, OUTPUT);
  pinMode(RGB_G_PIN, OUTPUT);
  pinMode(RGB_B_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  robotServo.attach(SERVO_PIN);
  servoInitialized = true;  // NEW line
  robotServo.write(90);
  motorStop();
  Serial.begin(9600);
  Serial.println("READY");`;
```

---

## FIX #5: NON-BLOCKING TONE SUPPORT (High Priority)

**File:** `frontend/src/blocks/arduinoGenerator.ts`  
**Section:** HAL_HEADER

**Add to HAL_HEADER (after Servo declaration):**
```cpp
// Non-blocking buzzer state
unsigned long buzzerEndTime = 0;

void updateBuzzer() {
  if (buzzerEndTime > 0 && millis() >= buzzerEndTime) {
    noTone(BUZZER_PIN);
    buzzerEndTime = 0;
  }
}
```

**Update robot_play_tone block generator:**
```typescript
// BEFORE:
gen.forBlock['robot_play_tone'] = (block) => {
  const freq = numField(block, 'FREQ');
  const dur  = numField(block, 'DURATION');
  return `tone(BUZZER_PIN, ${freq}, ${dur});\ndelay(${dur});\n`;
};

// AFTER (option 1: blocking, unchanged):
// Keep as-is for backward compatibility

// AFTER (option 2: non-blocking, recommended):
gen.forBlock['robot_play_tone'] = (block) => {
  const freq = numField(block, 'FREQ');
  const dur  = numField(block, 'DURATION');
  // Use tone() built-in duration parameter (non-blocking)
  return `tone(BUZZER_PIN, ${freq}, ${dur});\n`;
};
```

**Update void loop() generation:**
```typescript
parts.push('void loop() {');
parts.push('  updateBuzzer();  // Non-blocking buzzer handler');
parts.push('}');
```

---

## FIX #6: UNIQUE LOOP VARIABLES (Medium Priority)

**File:** `frontend/src/blocks/arduinoGenerator.ts`  
**Section:** controls_repeat_ext block (line ~155)

**Current Code:**
```typescript
gen.forBlock['controls_repeat_ext'] = (block) => {
  const times = gen.valueToCode(block, 'TIMES', Order.NONE) || '0';
  const branch = gen.statementToCode(block, 'DO');
  return `for (int _count = 0; _count < ${times}; _count++) {\n${branch}}\n`;
};
```

**Fixed Code:**
```typescript
gen.forBlock['controls_repeat_ext'] = (block) => {
  const times = gen.valueToCode(block, 'TIMES', Order.NONE) || '0';
  const branch = gen.statementToCode(block, 'DO');
  
  // Generate unique loop variable per block to avoid shadowing
  const loopVar = `_i${block.id.replace(/[^a-z0-9]/gi, '')}`;
  
  return `for (int ${loopVar} = 0; ${loopVar} < ${times}; ${loopVar}++) {\n${branch}}\n`;
};
```

---

## FIX #7: MOTOR SPEED REGULATION (High Priority)

**File:** `frontend/src/blocks/arduinoGenerator.ts`

**Update robot_forward and robot_backward generators:**

```typescript
// BEFORE:
gen.forBlock['robot_forward'] = (block) => 
  `moveForward(${numField(block, 'DISTANCE')});\n`;

// AFTER (with speed parameter):
gen.forBlock['robot_forward'] = (block) => {
  const distance = numField(block, 'DISTANCE');
  const speed = numField(block, 'SPEED') || 'DEFAULT_MOTOR_SPEED';
  return `moveForward(${distance}, ${speed});\n`;
};
```

**Similarly for backward, turn_left, turn_right:**
```typescript
gen.forBlock['robot_backward'] = (block) => {
  const distance = numField(block, 'DISTANCE');
  const speed = numField(block, 'SPEED') || 'DEFAULT_MOTOR_SPEED';
  return `moveBackward(${distance}, ${speed});\n`;
};

gen.forBlock['robot_turn_left'] = (block) => {
  const angle = numField(block, 'ANGLE');
  const speed = numField(block, 'SPEED') || 'DEFAULT_MOTOR_SPEED';
  return `turnLeft(${angle}, ${speed});\n`;
};

gen.forBlock['robot_turn_right'] = (block) => {
  const angle = numField(block, 'ANGLE');
  const speed = numField(block, 'SPEED') || 'DEFAULT_MOTOR_SPEED';
  return `turnRight(${angle}, ${speed});\n`;
};
```

---

## FIX #8: VARIABLE TYPE INFERENCE (Medium Priority)

**File:** `frontend/src/blocks/arduinoGenerator.ts`  
**Section:** Variable declarations (line ~180)

**Current Code:**
```typescript
const allVars = (workspace as WorkspaceWithVars).getAllVariables?.() ?? [];
const varDecls = allVars.length
  ? allVars.map(v => `float ${cName(v.name)} = 0;`).join('\n') + '\n'
  : '';
```

**Fixed Code:**
```typescript
const allVars = (workspace as WorkspaceWithVars).getAllVariables?.() ?? [];
const varDecls = allVars.length
  ? allVars.map(v => {
      const safeName = cName(v.name);
      // Infer type from variable name patterns
      const isCounter = safeName.includes('count') || 
                       safeName.includes('index') ||
                       safeName.includes('i');
      const type = isCounter ? 'int' : 'float';
      return `${type} ${safeName} = 0;`;
    }).join('\n') + '\n'
  : '';
```

---

## TESTING CHECKLIST AFTER FIXES

- [ ] **Syntax validation:** All 14 sample projects compile without errors
- [ ] **Pin conflict:** No Arduino IDE warnings about pin assignments
- [ ] **Timeout test:** Run Obstacle Avoidance with disconnected sensor — should not hang
- [ ] **RGB LED:** Verify colors display correctly with motors running
- [ ] **Motor accuracy:** Test "Move in Square" — robot should return within 10% of origin
- [ ] **Servo control:** Test "Patrol and Scan" — servo sweeps 30-150° smoothly
- [ ] **Tone timing:** Verify "Tone Melody" doesn't block other operations
- [ ] **Hardware deployment:** Test on Arduino UNO with actual L298N motor driver

---

## DEPLOYMENT CHECKLIST

- [ ] All fixes applied to `arduinoGenerator.ts`
- [ ] Sample projects regenerated with new code
- [ ] Hardware wiring diagram updated (new RGB pin assignments)
- [ ] User documentation updated with pin configuration
- [ ] Calibration procedure documented for custom robots
- [ ] Code reviewed by embedded systems engineer
- [ ] Real hardware testing completed
- [ ] Update version to v1.1.0

---

## ROLLBACK PROCEDURE (If Issues Found)

If new issues arise after deployment:

1. Revert `frontend/src/blocks/arduinoGenerator.ts` to prior commit
2. Rebuild frontend: `npm run build`
3. Clear browser cache
4. Notify users to regenerate Arduino code
5. Post-mortem analysis on specific issue

---

**Estimated Implementation Time:** 3-4 hours  
**Estimated Testing Time:** 4-6 hours  
**Total QA-to-Release Timeline:** 1-2 days

