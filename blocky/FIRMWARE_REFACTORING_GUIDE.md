# Firmware-Based Architecture: Complete Refactoring Guide

## Overview

The robotics platform has been redesigned from a **code-generation model** to a **command-driven firmware model**.

### Before (Code Generation Model)
```
Blockly UI
    ↓
TypeScript Generator (arduinoGenerator.ts)
    ↓
Generates Arduino .ino file (per project)
    ↓
Arduino IDE (compile required)
    ↓
Upload to hardware
```

**Problems with code generation:**
- Flash memory wasted (1000+ bytes per project)
- Compilation delay between projects
- Mix of logic in two places (generated code + backend simulation)
- Difficult to update/fix

### After (Command-Driven Model)
```
Blockly UI
    ↓
Backend (FastAPI)
    ↓
Robot class (Python) → ArduinoDriver (serial)
    ↓
Static Arduino Firmware (pre-installed, never changes)
    ↓
Hardware Control & Sensors
```

**Benefits:**
- ✅ Single unified firmware (flash-efficient)
- ✅ No compilation per project
- ✅ Fast execution (instant commands via serial)
- ✅ Easy to update/fix (update firmware once, affects all projects)
- ✅ Clean separation: Blockly → Python → Serial → Firmware

---

## Architecture Components

### 1. Arduino Firmware (`firmware/arduino/robot_firmware/robot_firmware.ino`)

**Protocol: String-based command format (newline-terminated)**

#### Movement Commands
```
F:<speed>    - Move forward (speed 0-255)
B:<speed>    - Move backward
L:<speed>    - Turn left
R:<speed>    - Turn right
S            - Stop motors
```

#### LED Control
```
LED:<0-255>  - Set LED brightness
LED_ON       - LED full brightness
LED_OFF      - LED off
RGB:r,g,b    - Set RGB color (each 0-255)
```

#### Buzzer
```
BUZZ:f,d     - Play tone (frequency Hz, duration ms)
BUZZ_STOP    - Stop tone playback
```

#### Servo
```
SV:<0-180>   - Set servo angle (degrees)
```

#### Sensors (Query Commands)
```
DIST?        - Get ultrasonic distance (cm)
IR?          - Get IR sensor (0=no object, 1=object)
TEMP?        - Get temperature (°C)
LIGHT?       - Get light sensor (0-1023)
SOUND?       - Get sound sensor (0=quiet, 1=sound)
PING         - Echo test (responds with PONG)
```

#### Responses
- **Success:** `OK`
- **Sensor data:** Numeric value (e.g., `25.5`, `512`)
- **Error:** `ERR:description`

### 2. Backend Driver (`backend/app/driver.py`)

**ArduinoDriver class** handles serial communication.

```python
from app.driver import ArduinoDriver
from app.robot import Robot

# Open connection to hardware
driver = ArduinoDriver(port="/dev/ttyUSB0", baudrate=9600)
driver.open()

# Create robot with hardware driver
robot = Robot(driver=driver)

# Use like normal
robot.move_forward(200)
robot.set_led_color(255, 0, 0)

driver.close()
```

**Methods:**
- `open()` → Connect to serial port
- `send(cmd)` → Send command string
- `read()` → Read response
- `send_and_read(cmd)` → Combined send+read
- `close()` → Disconnect

### 3. Backend Robot Class (`backend/app/robot.py`)

**Updated to use driver abstraction.**

**Simulation Mode (Default):**
```python
from app.robot import Robot

# Create in simulation mode (no hardware required)
robot = Robot()

robot.move_forward(200)           # Logged, not executed
robot.set_led_color(255, 0, 0)   # Logged, not executed
robot.get_distance()              # Returns mock value

# See what commands were sent
print(robot.as_log())
```

**Hardware Mode:**
```python
from app.driver import ArduinoDriver
from app.robot import Robot

# Create with hardware driver
driver = ArduinoDriver(port="/dev/ttyUSB0")
driver.open()
robot = Robot(driver=driver)

robot.move_forward(200)           # Sends F:200 to Arduino
robot.set_led_color(255, 0, 0)   # Sends RGB:255,0,0
distance = robot.get_distance()   # Sends DIST?, reads response

driver.close()
```

**Available Methods:**
- Movement: `move_forward()`, `move_backward()`, `motor_turn_left()`, `motor_turn_right()`, `stop()`
- LED: `led_on()`, `led_off()`, `set_led_brightness()`, `set_led_color()`
- Buzzer: `play_tone()`, `play_melody()`, `stop_sound()`
- Servo: `set_servo()`
- Sensors: `get_distance()`, `get_ir()`, `get_temperature()`, `get_light()`, `get_sound()`

---

## Step-by-Step Migration

### Step 1: Verify Firmware is Uploaded

The new firmware must be loaded on the Arduino:

1. Open `firmware/arduino/robot_firmware/robot_firmware.ino` in Arduino IDE
2. Select Board: `Arduino Uno` (or `ESP32` for ESP32)
3. Select Port: e.g., `/dev/ttyUSB0`
4. Click **Upload**
5. Wait for "Done uploading"

### Step 2: Test Hardware Connection

Run the connectivity test:

```bash
cd backend
python -m examples_hardware
```

This will:
1. Open serial port
2. Send `PING` command
3. Check for `PONG` response
4. Report success/failure

If it fails:
- Check USB cable connection
- Check serial port name (use `ls /dev/tty*` on Linux)
- Verify baud rate is 9600
- Check Arduino IDE can upload (proves port works)

### Step 3: Test Commands

Run the simulation examples first (no hardware needed):

```bash
cd backend
python examples_simulation.py
```

Then test hardware examples (one at a time, uncomment in file):

```bash
cd backend
python examples_hardware.py
```

### Step 4: Remove Arduino Code Generation from Frontend

Currently, the Blockly editor has an "Arduino" tab that generates code. This is no longer needed.

**In `frontend/src/blocks/arduinoGenerator.ts`:**
- Disable or delete the `generateArduino()` export
- Remove Arduino tab from Blockly UI

**In `frontend/src/components/BlocklyEditor.tsx`:**
- Remove or hide the Arduino code panel
- Keep only Python code generation

### Step 5: Update Blockly Python Generator

The Python code generator should continue to generate Robot class calls:

```python
robot = Robot()
robot.move_forward(200)
robot.set_led_color(255, 0, 0)
```

No changes needed if it already does this.

---

## Testing Checklist

### Physical Hardware Testing

- [ ] Firmware uploaded and responds to PING
- [ ] Motors respond to F:, B:, L:, R:, S commands
- [ ] LED responds to LED:, RGB: commands
- [ ] Buzzer plays tones with BUZZ: command
- [ ] Servo moves with SV: command
- [ ] Ultrasonic returns distance with DIST?
- [ ] IR sensor returns value with IR?
- [ ] Temperature sensor works with TEMP?
- [ ] Light sensor works with LIGHT?
- [ ] Sound sensor works with SOUND?

### Backend Testing

- [ ] `ArduinoDriver.send()` sends commands correctly
- [ ] `ArduinoDriver.read()` parses responses
- [ ] `Robot` methods call driver methods
- [ ] Simulation mode logs commands to `robot.as_log()`
- [ ] Hardware mode sends commands to firmware

### Frontend Testing

- [ ] Blockly generates Python-only code (no Arduino)
- [ ] Generated Python code contains `robot.` calls
- [ ] Backend executor runs generated code successfully
- [ ] Can switch between projects without recompiling

---

## Troubleshooting

### Problem: Serial Port Not Found

**Solution:**
- Linux: `ls /dev/tty* | grep USB` or `grep ACM`
- Windows: Check Device Manager → COM ports
- macOS: `ls /dev/tty.usb*`

### Problem: Firmware Doesn't Respond

**Check:**
1. Is device plugged in and powered?
2. Can you upload sketches in Arduino IDE?
3. Try different USB cable
4. Try different USB port on computer
5. Reset Arduino (press RESET button)

### Problem: Sensor Reads Wrong Value

**Check:**
1. Sensor wiring (pin configuration in .ino)
2. Sensor is connected to correct pin
3. Sensor has required pins (ground, 5V, signal)
4. RC filter capacitors installed for analog sensors

### Problem: Motor Doesn't Move

**Check:**
1. Motor has power (5V supply connected?)
2. Motor pins match L298N wiring (pins 5,6,9,7)
3. Enable pins have PWM (pins 3,11)
4. Motor turning freely (no mechanical jam)

### Problem: Commands Sent But No Response

**Check:**
1. Serial port is open: `driver.is_open()`
2. Baud rate is 9600
3. Newline character is sent (automatic in driver)
4. Response buffer has data: check with serial monitor

---

## Complete Example: LED Blink

### Hardware Mode

```python
import time
from app.driver import ArduinoDriver
from app.robot import Robot

# Connect
driver = ArduinoDriver(port="/dev/ttyUSB0")
driver.open()
robot = Robot(driver=driver)

# Blink 5 times
for i in range(5):
    robot.led_on()
    time.sleep(0.5)
    robot.led_off()
    time.sleep(0.5)

driver.close()
print("Done!")
```

### Generated Python from Blockly

```python
robot = Robot()
for i in range(5):
    robot.led_on()
    robot.wait(0.5)
    robot.led_off()
    robot.wait(0.5)
```

When the backend executes this:
1. If **simulation mode** (default): Commands logged to `robot.as_log()`
2. If **hardware mode** (driver provided): Commands sent via serial

---

## Performance Improvements

| Metric | Before (Code Gen) | After (Command-Driven) |
|--------|-------------------|------------------------|
| Project size | ~1KB Arduino .ino | ~80 bytes command strings |
| Compile time | 3-5 seconds | 0 (instant) |
| Memory per project | Wasted in EEPROM | None (reusable firmware) |
| Project switch | Requires recompile | Instant execution |
| Bug fixes | Update generator | Update firmware once |

---

## Next Steps

1. ✅ Firmware uploaded and tested
2. ✅ Backend driver created and working
3. ✅ Robot class updated to use driver
4. ⏳ Remove Arduino code generation from frontend
5. ⏳ Update Blockly generators (Python-only)
6. ⏳ Comprehensive documentation and examples
7. ⏳ CI/CD tests for serial protocol

---

## References

- Firmware source: `firmware/arduino/robot_firmware/robot_firmware.ino`
- Driver source: `backend/app/driver.py`
- Robot class: `backend/app/robot.py`
- Examples: `backend/examples_simulation.py`, `backend/examples_hardware.py`
- Arduino protocol: Standard serial (9600 baud, newline-terminated)
