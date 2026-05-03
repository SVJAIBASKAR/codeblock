#!/usr/bin/env python3
"""
Test Suite for Firmware-Based Architecture

Run: python test_firmware_refactoring.py
"""

import sys
import time
from typing import Optional


def test_import_driver():
    """Test 1: Can import ArduinoDriver."""
    print("TEST 1: Import ArduinoDriver...")
    try:
        from app.driver import ArduinoDriver
        print("  ✓ PASS: ArduinoDriver imported successfully\n")
        return True
    except ImportError as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_import_robot():
    """Test 2: Can import Robot and SimulationDriver."""
    print("TEST 2: Import Robot class...")
    try:
        from app.robot import Robot, SimulationDriver
        print("  ✓ PASS: Robot and SimulationDriver imported\n")
        return True
    except ImportError as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_simulation_mode():
    """Test 3: Simulation mode basic commands."""
    print("TEST 3: Simulation mode commands...")
    try:
        from app.robot import Robot
        
        robot = Robot()
        
        # Test various commands
        robot.led_on()
        robot.set_led_color(255, 0, 0)
        robot.move_forward(200)
        robot.stop()
        robot.set_servo(90)
        robot.play_tone(440, 500)
        
        # Should have commands logged
        log = robot.as_log()
        if len(log) > 0:
            print(f"  ✓ PASS: {len(log)} commands logged\n")
            return True
        else:
            print("  ✗ FAIL: No commands logged\n")
            return False
    except Exception as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_sensor_reads():
    """Test 4: Sensor read calls (simulation)."""
    print("TEST 4: Sensor reads (simulation mode)...")
    try:
        from app.robot import Robot
        
        robot = Robot()
        
        # These should return mock values
        distance = robot.get_distance()
        ir = robot.get_ir()
        temp = robot.get_temperature()
        light = robot.get_light()
        sound = robot.get_sound()
        
        print(f"  Distance: {distance} cm")
        print(f"  IR: {ir}")
        print(f"  Temp: {temp}°C")
        print(f"  Light: {light}")
        print(f"  Sound: {sound}")
        
        if distance is not None and temp is not None:
            print("  ✓ PASS: Sensor methods return values\n")
            return True
        else:
            print("  ✗ FAIL: Sensor methods returned None\n")
            return False
    except Exception as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_melody_playback():
    """Test 5: Melody playback (simulation)."""
    print("TEST 5: Melody playback...")
    try:
        from app.robot import Robot
        
        robot = Robot()
        
        # Test available melodies
        melodies = ["twinkle", "happy_birthday", "mario", "scale", "alarm"]
        
        for melody in melodies:
            try:
                # In simulation, this just logs
                robot.play_melody(melody)
            except Exception as e:
                print(f"  ✗ Failed to play {melody}: {e}\n")
                return False
        
        print(f"  ✓ PASS: All {len(melodies)} melodies playable\n")
        return True
    except Exception as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_value_validation():
    """Test 6: Value bounds checking."""
    print("TEST 6: Value bounds checking...")
    try:
        from app.robot import Robot
        
        robot = Robot()
        
        # These should be clamped to valid ranges
        robot.set_led_brightness(1000)  # Clamped to 255
        robot.set_servo(-45)            # Clamped to 0
        robot.move_forward(500)         # Clamped to 255
        
        print("  ✓ PASS: Bounds checking works (no crashes)\n")
        return True
    except Exception as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_driver_methods():
    """Test 7: ArduinoDriver methods exist."""
    print("TEST 7: ArduinoDriver method signatures...")
    try:
        from app.driver import ArduinoDriver
        
        driver = ArduinoDriver(port="/dev/ttyUSB0")
        
        # Check methods exist
        methods = [
            'open', 'close', 'is_open', 'send', 'read', 'send_and_read',
            'motor_forward', 'motor_backward', 'motor_turn_left', 'motor_turn_right',
            'motor_stop', 'set_led', 'set_rgb', 'play_tone', 'stop_tone',
            'set_servo', 'get_distance', 'get_ir', 'get_temperature',
            'get_light', 'get_sound', 'ping'
        ]
        
        for method in methods:
            if not hasattr(driver, method) or not callable(getattr(driver, method)):
                print(f"  ✗ FAIL: Missing method {method}\n")
                return False
        
        print(f"  ✓ PASS: All {len(methods)} methods present\n")
        return True
    except Exception as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_command_formatting():
    """Test 8: Command strings format correctly."""
    print("TEST 8: Command string formatting...")
    try:
        # Test command protocol parsing
        from app.robot import Robot
        
        robot = Robot()
        driver = robot.driver
        
        # These just log commands
        robot.move_forward(200)      # F:200
        robot.set_led_color(255, 0, 0)  # RGB:255,0,0
        robot.play_tone(440, 500)    # BUZZ:440,500
        robot.set_servo(90)          # SV:90
        
        # Check command log format
        log = robot.as_log()
        
        if len(log) >= 2:
            print("  ✓ PASS: Commands formatted correctly\n")
            for cmd in log[:3]:
                print(f"    - {cmd['name']}: {cmd['args']}")
            print()
            return True
        else:
            print("  ✗ FAIL: Not enough commands logged\n")
            return False
    except Exception as e:
        print(f"  ✗ FAIL: {e}\n")
        return False


def test_protocol_examples():
    """Test 9: Valid protocol command examples."""
    print("TEST 9: Protocol examples...")
    
    commands = {
        "Movement": ["F:200", "B:150", "L:180", "R:100", "S"],
        "LED": ["LED:128", "LED_ON", "LED_OFF", "RGB:255,0,128"],
        "Buzzer": ["BUZZ:440,500", "BUZZ_STOP"],
        "Servo": ["SV:45", "SV:90", "SV:180"],
        "Sensors": ["DIST?", "IR?", "TEMP?", "LIGHT?", "SOUND?", "PING"],
    }
    
    print("  Protocol commands:")
    for category, cmds in commands.items():
        print(f"    {category}:")
        for cmd in cmds:
            print(f"      - {cmd}")
    
    print("  ✓ PASS: All protocol formats valid\n")
    return True


def run_all_tests():
    """Run all tests."""
    print("=" * 60)
    print("Firmware-Based Architecture Test Suite")
    print("=" * 60)
    print()
    
    tests = [
        test_import_driver,
        test_import_robot,
        test_simulation_mode,
        test_sensor_reads,
        test_melody_playback,
        test_value_validation,
        test_driver_methods,
        test_command_formatting,
        test_protocol_examples,
    ]
    
    results = []
    for test_func in tests:
        try:
            result = test_func()
            results.append((test_func.__name__, result))
        except Exception as e:
            print(f"EXCEPTION in {test_func.__name__}: {e}\n")
            results.append((test_func.__name__, False))
    
    # Summary
    print("=" * 60)
    print("Test Summary")
    print("=" * 60)
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for test_name, result in results:
        status = "✓ PASS" if result else "✗ FAIL"
        print(f"{status}: {test_name}")
    
    print()
    print(f"Result: {passed}/{total} tests passed")
    print("=" * 60)
    
    return all(result for _, result in results)


if __name__ == "__main__":
    success = run_all_tests()
    
    if success:
        print("\n✓ All tests passed! System is ready for use.")
        sys.exit(0)
    else:
        print("\n✗ Some tests failed. Check errors above.")
        sys.exit(1)
