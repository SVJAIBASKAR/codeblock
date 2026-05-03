#!/usr/bin/env python3
"""
Example 2: Hardware Mode — Control real Arduino via serial.

This demonstrates how to use the Robot class with a real ArduinoDriver
connected to a physical Arduino board.
"""

import time
import sys
from app.driver import ArduinoDriver
from app.robot import Robot


def example_hardware_test():
    """Test basic hardware connectivity."""
    print("=== Hardware Connectivity Test ===\n")
    
    # Create driver (specify your serial port)
    # Linux: /dev/ttyUSB0, /dev/ttyACM0
    # Windows: COM3, COM4, etc.
    # macOS: /dev/tty.usbserial-*, /dev/tty.usbmodem*
    port = "/dev/ttyUSB0"
    
    print(f"Connecting to Arduino on {port}...")
    driver = ArduinoDriver(port=port, baudrate=9600, timeout=2.0)
    
    if not driver.open():
        print("Error: Could not open serial port!")
        return False
    
    print("✓ Serial port opened")
    
    # Test PING command
    print("Sending PING command...")
    if driver.ping():
        print("✓ Arduino responded to PING")
    else:
        print("✗ Arduino did not respond")
        driver.close()
        return False
    
    print("✓ Hardware test passed!\n")
    driver.close()
    return True


def example_hardware_led():
    """Control LED on hardware."""
    print("=== Hardware LED Control ===\n")
    
    port = "/dev/ttyUSB0"
    driver = ArduinoDriver(port=port)
    
    if not driver.open():
        print("Error: Could not open serial port!")
        return
    
    robot = Robot(driver=driver)
    
    print("Turning LED on...")
    robot.led_on()
    time.sleep(1)
    
    print("Setting LED brightness to 128...")
    robot.set_led_brightness(128)
    time.sleep(1)
    
    print("Setting RGB to Red...")
    robot.set_led_color(255, 0, 0)
    time.sleep(1)
    
    print("Setting RGB to Green...")
    robot.set_led_color(0, 255, 0)
    time.sleep(1)
    
    print("Setting RGB to Blue...")
    robot.set_led_color(0, 0, 255)
    time.sleep(1)
    
    print("Turning LED off...")
    robot.led_off()
    
    print("✓ LED demo complete\n")
    driver.close()


def example_hardware_motors():
    """Control motors on hardware."""
    print("=== Hardware Motor Control ===\n")
    
    port = "/dev/ttyUSB0"
    driver = ArduinoDriver(port=port)
    
    if not driver.open():
        print("Error: Could not open serial port!")
        return
    
    robot = Robot(driver=driver)
    
    print("Moving forward at speed 200...")
    robot.move_forward(200)
    time.sleep(2)
    
    print("Turning left at speed 150...")
    robot.motor_turn_left(150)
    time.sleep(1)
    
    print("Turning right at speed 150...")
    robot.motor_turn_right(150)
    time.sleep(1)
    
    print("Moving backward at speed 200...")
    robot.move_backward(200)
    time.sleep(2)
    
    print("Stopping...")
    robot.stop()
    
    print("✓ Motor demo complete\n")
    driver.close()


def example_hardware_sensors():
    """Read sensors from hardware."""
    print("=== Hardware Sensor Readings ===\n")
    
    port = "/dev/ttyUSB0"
    driver = ArduinoDriver(port=port)
    
    if not driver.open():
        print("Error: Could not open serial port!")
        return
    
    robot = Robot(driver=driver)
    
    # Read distance
    print("Reading ultrasonic distance...")
    distance = robot.get_distance()
    print(f"  Distance: {distance:.2f} cm")
    
    # Read IR
    print("Reading IR sensor...")
    ir = robot.get_ir()
    print(f"  IR detected: {bool(ir)}")
    
    # Read light
    print("Reading light sensor...")
    light = robot.get_light()
    print(f"  Light level: {light}")
    
    # Read temperature
    print("Reading temperature sensor...")
    temp = robot.get_temperature()
    print(f"  Temperature: {temp:.2f}°C")
    
    # Read sound
    print("Reading sound sensor...")
    sound = robot.get_sound()
    print(f"  Sound detected: {bool(sound)}")
    
    print("✓ Sensor reading complete\n")
    driver.close()


def example_hardware_buzzer():
    """Play tones and melodies on hardware."""
    print("=== Hardware Buzzer Control ===\n")
    
    port = "/dev/ttyUSB0"
    driver = ArduinoDriver(port=port)
    
    if not driver.open():
        print("Error: Could not open serial port!")
        return
    
    robot = Robot(driver=driver)
    
    print("Playing tone: 440 Hz for 500 ms...")
    robot.play_tone(440, 500)
    time.sleep(0.7)
    
    print("Playing melody: Happy Birthday...")
    robot.play_melody("happy_birthday")
    time.sleep(3)
    
    print("✓ Buzzer demo complete\n")
    driver.close()


def example_hardware_servo():
    """Control servo on hardware."""
    print("=== Hardware Servo Control ===\n")
    
    port = "/dev/ttyUSB0"
    driver = ArduinoDriver(port=port)
    
    if not driver.open():
        print("Error: Could not open serial port!")
        return
    
    robot = Robot(driver=driver)
    
    print("Sweeping servo from 0° to 180°...")
    for angle in range(0, 181, 30):
        print(f"  Setting angle to {angle}°...")
        robot.set_servo(angle)
        time.sleep(0.5)
    
    print("Returning to center (90°)...")
    robot.set_servo(90)
    
    print("✓ Servo demo complete\n")
    driver.close()


def example_hardware_full_sequence():
    """Full combined example on hardware."""
    print("=== Full Hardware Sequence ===\n")
    
    port = "/dev/ttyUSB0"
    driver = ArduinoDriver(port=port)
    
    if not driver.open():
        print("Error: Could not open serial port!")
        return
    
    robot = Robot(driver=driver)
    
    try:
        # Light up orange
        print("1. LED: Orange")
        robot.set_led_color(255, 128, 0)
        time.sleep(1)
        
        # Move forward with tone
        print("2. Moving forward with beep...")
        robot.play_tone(880, 200)
        robot.move_forward(200)
        time.sleep(2)
        
        # Servo sweep
        print("3. Servo sweep...")
        for angle in [0, 90, 180, 90]:
            robot.set_servo(angle)
            time.sleep(0.5)
        
        # Stop and turn
        print("4. Turning left...")
        robot.motor_turn_left(200)
        time.sleep(1)
        
        # Read sensor
        print("5. Reading distance...")
        distance = robot.get_distance()
        print(f"   Distance: {distance:.2f} cm")
        time.sleep(0.5)
        
        # Stop
        print("6. Stopping and turning LED off...")
        robot.stop()
        robot.led_off()
        
        print("✓ Full sequence complete!\n")
        
    finally:
        driver.close()


if __name__ == "__main__":
    print("RoboticBlockly — Hardware Mode Examples\n")
    print("=" * 50)
    print()
    
    if len(sys.argv) > 1:
        port = sys.argv[1]
    else:
        port = "/dev/ttyUSB0"
        print(f"Using default port: {port}")
        print("To use a different port, run: python examples_hardware.py /dev/ttyACM0")
        print()
    
    # Run connectivity test first
    if not example_hardware_test():
        print("Cannot run hardware examples without connected Arduino.")
        sys.exit(1)
    
    print("=" * 50)
    print()
    
    # Run examples
    # example_hardware_led()
    # example_hardware_motors()
    # example_hardware_sensors()
    # example_hardware_buzzer()
    # example_hardware_servo()
    # example_hardware_full_sequence()
    
    print("Uncomment examples in the source to run them.")
    print("=" * 50)
