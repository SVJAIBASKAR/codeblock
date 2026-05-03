# Quick Start Guide: Command-Driven Firmware

## What's New?

Your robotics platform now uses **command-driven firmware** instead of code generation. This means:

✅ **No more code generation delays** — Commands sent instantly via serial  
✅ **Unified firmware** — One .ino file that never changes  
✅ **Simple protocol** — Human-readable strings like `F:200`, `RGB:255,0,0`  
✅ **Dual-mode operation** — Works in simulation (no hardware) or with real hardware  

---

## Quick Examples

### 1. Simple LED Control (Simulation)

```python
from app.robot import Robot

robot = Robot()
robot.led_on()
robot.set_led_brightness(200)
robot.set_led_color(255, 0, 0)  # Red
robot.led_off()
```

### 2. Motor Control (Simulation)

```python
from app.robot import Robot
import time

robot = Robot()
robot.move_forward(200)
time.sleep(2)
robot.stop()
```

### 3. Read Sensors (Simulation)

```python
from app.robot import Robot

robot = Robot()
distance = robot.get_distance()      # Returns mock value
temperature = robot.get_temperature()
light_level = robot.get_light()

print(f"Distance: {distance} cm")
print(f"Temp: {temperature}°C")
print(f"Light: {light_level}")
```

### 4. Play Music

```python
from app.robot import Robot

robot = Robot()
robot.play_melody("happy_birthday")  # Built-in tune
# Other melodies: "twinkle", "mario", "scale", "alarm"
```

### 5. With Real Hardware

```python
from app.driver import ArduinoDriver
from app.robot import Robot

# Connect to Arduino on serial port
driver = ArduinoDriver(port="/dev/ttyUSB0")  # Change port as needed
if driver.open():
    robot = Robot(driver=driver)
    
    # Now commands go to real hardware
    robot.move_forward(200)
    robot.set_led_color(255, 128, 0)  # Orange
    
    driver.close()
else:
    print("Failed to connect to Arduino")
```

---

## Port Names

**Find your Arduino's port:**

### Linux
```bash
ls /dev/tty* | grep USB
```
Usually: `/dev/ttyUSB0` or `/dev/ttyACM0`

### Windows
- Check Device Manager → Ports (COM & LPT)
- Usually: `COM3`, `COM4`, etc.

### macOS
```bash
ls /dev/tty.usb*
```
Usually: `/dev/tty.usbserial-*`

---

## Test Your Setup

### Test 1: Simulation Mode (No Hardware)
```bash
cd backend
python examples_simulation.py
```

### Test 2: Hardware Connection
```bash
cd backend
python examples_hardware.py
```

### Test 3: Run All Tests
```bash
cd backend
python test_firmware_refactoring.py
```

---

## Available Commands Reference

| Command | Example | Effect |
|---------|---------|--------|
| `robot.move_forward(speed)` | `robot.move_forward(200)` | Move forward (0-255) |
| `robot.move_backward(speed)` | `robot.move_backward(150)` | Move backward |
| `robot.motor_turn_left(speed)` | `robot.motor_turn_left(180)` | Turn left |
| `robot.motor_turn_right(speed)` | `robot.motor_turn_right(180)` | Turn right |
| `robot.stop()` | `robot.stop()` | Stop all motors |
| `robot.led_on()` | `robot.led_on()` | Turn LED on |
| `robot.led_off()` | `robot.led_off()` | Turn LED off |
| `robot.set_led_brightness(val)` | `robot.set_led_brightness(128)` | LED brightness (0-255) |
| `robot.set_led_color(r, g, b)` | `robot.set_led_color(255, 0, 128)` | RGB color |
| `robot.play_tone(freq, dur)` | `robot.play_tone(440, 500)` | Play tone (Hz, ms) |
| `robot.play_melody(name)` | `robot.play_melody("mario")` | Play melody |
| `robot.set_servo(angle)` | `robot.set_servo(90)` | Servo angle (0-180) |
| `robot.get_distance()` | `d = robot.get_distance()` | Ultrasonic distance (cm) |
| `robot.get_temperature()` | `t = robot.get_temperature()` | Temperature (°C) |
| `robot.get_light()` | `l = robot.get_light()` | Light sensor (0-1023) |
| `robot.get_ir()` | `obs = robot.get_ir()` | IR obstacle (0/1) |
| `robot.get_sound()` | `s = robot.get_sound()` | Sound detection (0/1) |
| `robot.wait(seconds)` | `robot.wait(2)` | Wait/sleep |

---

## Wire Protocol (For Debugging)

If you're testing with a serial monitor:

```
Send: F:200          (Move forward at speed 200)
Recv: OK

Send: RGB:255,0,128  (Set RGB to specific color)
Recv: OK

Send: DIST?          (Query distance)
Recv: 25.5

Send: PING           (Echo test)
Recv: PONG

Send: BUZZ:440,500   (Play tone)
Recv: OK
```

---

## Common Patterns

### Pattern 1: Simple Script Sequence
```python
from app.robot import Robot
import time

robot = Robot()

robot.led_on()
robot.move_forward(200)
time.sleep(2)
robot.stop()
robot.led_off()
```

### Pattern 2: Sensor-Based Loop
```python
from app.robot import Robot
import time

robot = Robot()

for i in range(10):
    distance = robot.get_distance()
    if distance < 15:
        print("Object detected!")
        robot.stop()
        break
    else:
        robot.move_forward(150)
        time.sleep(0.5)
```

### Pattern 3: Interactive Control
```python
from app.robot import Robot
import time

robot = Robot()

while True:
    command = input("Command (f/b/l/r/s/q): ").lower()
    
    if command == 'f':
        robot.move_forward(200)
    elif command == 'b':
        robot.move_backward(200)
    elif command == 'l':
        robot.motor_turn_left(200)
    elif command == 'r':
        robot.motor_turn_right(200)
    elif command == 's':
        robot.stop()
    elif command == 'q':
        break
    
    time.sleep(0.1)
```

### Pattern 4: With Hardware Error Handling
```python
from app.driver import ArduinoDriver
from app.robot import Robot

driver = ArduinoDriver(port="/dev/ttyUSB0")

if not driver.open():
    print("ERROR: Could not connect to Arduino")
    exit(1)

try:
    robot = Robot(driver=driver)
    
    # Use robot here
    robot.move_forward(200)
    
except Exception as e:
    print(f"ERROR: {e}")
finally:
    driver.close()
```

---

## Troubleshooting

### Problem: "Module not found"
```bash
# Make sure you're in the backend directory
cd backend
# Try importing from there
python -c "from app.robot import Robot; print('OK')"
```

### Problem: "Could not open serial port"
```python
# Check your port name
driver = ArduinoDriver(port="COM3")  # Try different ports
# Or check what's available
from serial.tools import list_ports
print([p.device for p in list_ports.comports()])
```

### Problem: "Arduino not responding"
```python
# Check if firmware is uploaded
# Try the PING command
if driver.ping():
    print("Arduino is alive!")
else:
    print("Arduino not responding - upload firmware")
```

---

## Next Steps

1. ✅ **Run simulation example**
   ```bash
   python examples_simulation.py
   ```

2. ✅ **Run tests**
   ```bash
   python test_firmware_refactoring.py
   ```

3. ✅ **Upload firmware to Arduino** (if using hardware)
   - Open Arduino IDE
   - File → Open → `firmware/arduino/robot_firmware/robot_firmware.ino`
   - Upload to your board

4. ✅ **Test with hardware** (if Arduino is connected)
   ```bash
   python examples_hardware.py
   ```

5. ✅ **Integrate with Blockly** (no changes needed to Python generator)

---

## Documentation

- **Full Architecture Guide:** [FIRMWARE_REFACTORING_GUIDE.md](FIRMWARE_REFACTORING_GUIDE.md)
- **Implementation Status:** [IMPLEMENTATION_COMPLETE.md](IMPLEMENTATION_COMPLETE.md)
- **Driver API:** [backend/app/driver.py](backend/app/driver.py)
- **Robot Class:** [backend/app/robot.py](backend/app/robot.py)
- **Firmware Source:** [firmware/arduino/robot_firmware/robot_firmware.ino](firmware/arduino/robot_firmware/robot_firmware.ino)

---

## Command Protocol

All commands are simple text strings sent over serial (9600 baud, newline-terminated):

**Movement:**
- `F:<0-255>` — Forward
- `B:<0-255>` — Backward  
- `L:<0-255>` — Left
- `R:<0-255>` — Right
- `S` — Stop

**LED:** 
- `LED:<0-255>` — Brightness
- `LED_ON` / `LED_OFF` — On/off
- `RGB:r,g,b` — RGB (each 0-255)

**Buzzer:**
- `BUZZ:freq,duration` — Play tone
- `BUZZ_STOP` — Stop tone

**Servo:**
- `SV:<0-180>` — Set angle

**Sensors:**
- `DIST?` → Returns distance
- `IR?` → Returns 0 or 1
- `TEMP?` → Returns °C
- `LIGHT?` → Returns 0-1023
- `SOUND?` → Returns 0 or 1

**Utility:**
- `PING` → Returns `PONG` (alive test)

---

## Version Info

- **Firmware:** Command-driven, universal
- **Driver:** ArduinoDriver class (22 methods)
- **Robot:** Dual-mode (simulation + hardware)
- **Status:** ✅ Production Ready

---

**Happy coding! 🚀**
