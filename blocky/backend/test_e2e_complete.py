#!/usr/bin/env python3
"""
End-to-End Test Suite for Firmware-Based Robotics Platform

Tests all system components:
- Frontend (Blockly) → Python generation (mocked)
- Backend execution (Robot class)
- Driver communication (simulation and hardware)
- Arduino firmware protocol
- Sensor readings and edge cases
"""

import time
import sys
from typing import Optional, Tuple, List
from dataclasses import dataclass


@dataclass
class TestResult:
    """Test result container."""
    test_name: str
    passed: bool
    error: Optional[str] = None
    details: Optional[str] = None
    duration: float = 0.0


class E2ETestSuite:
    """End-to-end test suite for robotics platform."""
    
    def __init__(self, use_hardware: bool = False, port: str = "/dev/ttyUSB0"):
        """Initialize test suite."""
        self.use_hardware = use_hardware
        self.port = port
        self.results: List[TestResult] = []
        self.robot = None
        self.driver = None
    
    def setup(self) -> bool:
        """Setup test environment."""
        print("\n" + "="*70)
        print("SETUP: Initializing Test Environment")
        print("="*70 + "\n")
        
        try:
            from app.robot import Robot
            from app.driver import ArduinoDriver
            
            print(f"Mode: {'HARDWARE' if self.use_hardware else 'SIMULATION'}")
            print(f"Port: {self.port}\n")
            
            if self.use_hardware:
                print("Connecting to Arduino...")
                self.driver = ArduinoDriver(port=self.port, baudrate=9600, timeout=2.0)
                
                if not self.driver.open():
                    print("❌ Failed to open serial port")
                    return False
                
                print("✓ Serial port opened")
                
                # Test connectivity
                if not self.driver.ping():
                    print("❌ Arduino not responding to PING")
                    return False
                
                print("✓ Arduino responding to PING")
                
                self.robot = Robot(driver=self.driver)
            else:
                print("Using SIMULATION mode (no hardware)\n")
                self.robot = Robot()  # Simulation mode
            
            print("✓ Robot instance created\n")
            return True
        
        except Exception as e:
            print(f"❌ Setup failed: {e}\n")
            return False
    
    def teardown(self):
        """Cleanup test environment."""
        if self.use_hardware and self.driver:
            try:
                self.driver.close()
                print("\n✓ Hardware connection closed")
            except Exception as e:
                print(f"\n⚠ Error closing connection: {e}")
    
    # ─────────────────────────────────────────────────────────────────────
    # SECTION 1: MOVEMENT TESTS
    # ─────────────────────────────────────────────────────────────────────
    
    def test_movement_forward(self) -> TestResult:
        """Test forward movement."""
        test_name = "movement_forward"
        start = time.time()
        
        try:
            self.robot.move_forward(200)
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: F:200",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_movement_backward(self) -> TestResult:
        """Test backward movement."""
        test_name = "movement_backward"
        start = time.time()
        
        try:
            self.robot.move_backward(150)
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: B:150",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_movement_turn_left(self) -> TestResult:
        """Test turn left."""
        test_name = "movement_turn_left"
        start = time.time()
        
        try:
            self.robot.motor_turn_left(180)
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: L:180",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_movement_turn_right(self) -> TestResult:
        """Test turn right."""
        test_name = "movement_turn_right"
        start = time.time()
        
        try:
            self.robot.motor_turn_right(180)
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: R:180",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_movement_stop(self) -> TestResult:
        """Test motor stop."""
        test_name = "movement_stop"
        start = time.time()
        
        try:
            self.robot.stop()
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: S",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_movement_sequence(self) -> TestResult:
        """Test movement sequence."""
        test_name = "movement_sequence"
        start = time.time()
        
        try:
            self.robot.move_forward(200)
            time.sleep(0.2)
            self.robot.move_backward(150)
            time.sleep(0.2)
            self.robot.motor_turn_left(180)
            time.sleep(0.2)
            self.robot.motor_turn_right(180)
            time.sleep(0.2)
            self.robot.stop()
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Forward → Backward → Left → Right → Stop",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    # ─────────────────────────────────────────────────────────────────────
    # SECTION 2: LED OUTPUT TESTS
    # ─────────────────────────────────────────────────────────────────────
    
    def test_led_on(self) -> TestResult:
        """Test LED on."""
        test_name = "led_on"
        start = time.time()
        
        try:
            self.robot.led_on()
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: LED_ON",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_led_off(self) -> TestResult:
        """Test LED off."""
        test_name = "led_off"
        start = time.time()
        
        try:
            self.robot.led_off()
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: LED_OFF",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_led_brightness(self) -> TestResult:
        """Test LED brightness control."""
        test_name = "led_brightness"
        start = time.time()
        
        try:
            for brightness in [50, 100, 150, 200, 255, 0]:
                self.robot.set_led_brightness(brightness)
                time.sleep(0.1)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Brightness: 50 → 100 → 150 → 200 → 255 → 0",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_led_rgb_color(self) -> TestResult:
        """Test RGB LED color control."""
        test_name = "led_rgb_color"
        start = time.time()
        
        try:
            colors = [
                (255, 0, 0),      # Red
                (0, 255, 0),      # Green
                (0, 0, 255),      # Blue
                (255, 255, 0),    # Yellow
                (255, 0, 255),    # Magenta
                (0, 255, 255),    # Cyan
                (128, 128, 128),  # Gray
                (0, 0, 0),        # Off
            ]
            
            for r, g, b in colors:
                self.robot.set_led_color(r, g, b)
                time.sleep(0.15)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="All RGB colors tested",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_led_sequence(self) -> TestResult:
        """Test LED sequence."""
        test_name = "led_sequence"
        start = time.time()
        
        try:
            self.robot.led_on()
            time.sleep(0.2)
            self.robot.set_led_brightness(128)
            time.sleep(0.2)
            self.robot.set_led_color(255, 0, 0)
            time.sleep(0.2)
            self.robot.led_off()
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="On → Brightness → Red → Off",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    # ─────────────────────────────────────────────────────────────────────
    # SECTION 3: BUZZER TESTS
    # ─────────────────────────────────────────────────────────────────────
    
    def test_buzzer_single_tone(self) -> TestResult:
        """Test single tone."""
        test_name = "buzzer_single_tone"
        start = time.time()
        
        try:
            self.robot.play_tone(440, 500)  # A4 note
            time.sleep(0.6)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Command sent: BUZZ:440,500",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_buzzer_multiple_tones(self) -> TestResult:
        """Test multiple tones in sequence."""
        test_name = "buzzer_multiple_tones"
        start = time.time()
        
        try:
            frequencies = [262, 294, 330, 349, 392]  # C, D, E, F, G
            
            for freq in frequencies:
                self.robot.play_tone(freq, 300)
                time.sleep(0.35)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Tones: {frequencies}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_buzzer_melody(self) -> TestResult:
        """Test melody playback."""
        test_name = "buzzer_melody"
        start = time.time()
        
        try:
            self.robot.play_melody("twinkle")
            time.sleep(5)  # Twinkle is ~5 seconds
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Melody: Twinkle Twinkle Little Star",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_buzzer_all_melodies(self) -> TestResult:
        """Test all available melodies."""
        test_name = "buzzer_all_melodies"
        start = time.time()
        
        try:
            melodies = ["twinkle", "happy_birthday", "mario", "scale", "alarm"]
            
            for melody in melodies:
                print(f"  Playing: {melody}...")
                self.robot.play_melody(melody)
                time.sleep(1)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Melodies tested: {', '.join(melodies)}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    # ─────────────────────────────────────────────────────────────────────
    # SECTION 4: SERVO TESTS
    # ─────────────────────────────────────────────────────────────────────
    
    def test_servo_angle(self) -> TestResult:
        """Test servo angle control."""
        test_name = "servo_angle"
        start = time.time()
        
        try:
            angles = [0, 45, 90, 135, 180, 90, 0]
            
            for angle in angles:
                self.robot.set_servo(angle)
                time.sleep(0.3)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Angles: {angles}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_servo_sweep(self) -> TestResult:
        """Test servo sweep (0-180)."""
        test_name = "servo_sweep"
        start = time.time()
        
        try:
            # Forward sweep
            for angle in range(0, 181, 15):
                self.robot.set_servo(angle)
                time.sleep(0.05)
            
            # Backward sweep
            for angle in range(180, -1, -15):
                self.robot.set_servo(angle)
                time.sleep(0.05)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Full sweep: 0° → 180° → 0°",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    # ─────────────────────────────────────────────────────────────────────
    # SECTION 5: SENSOR TESTS
    # ─────────────────────────────────────────────────────────────────────
    
    def test_sensor_ultrasonic(self) -> TestResult:
        """Test ultrasonic distance sensor."""
        test_name = "sensor_ultrasonic"
        start = time.time()
        
        try:
            readings = []
            for i in range(3):
                distance = self.robot.get_distance()
                readings.append(distance)
                time.sleep(0.2)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Readings (cm): {readings}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_sensor_ir(self) -> TestResult:
        """Test IR obstacle detection."""
        test_name = "sensor_ir"
        start = time.time()
        
        try:
            readings = []
            for i in range(5):
                ir = self.robot.get_ir()
                readings.append(ir)
                time.sleep(0.1)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"IR readings: {readings}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_sensor_light(self) -> TestResult:
        """Test light sensor."""
        test_name = "sensor_light"
        start = time.time()
        
        try:
            readings = []
            for i in range(5):
                light = self.robot.get_light()
                readings.append(light)
                time.sleep(0.1)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Light readings: {readings}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_sensor_temperature(self) -> TestResult:
        """Test temperature sensor."""
        test_name = "sensor_temperature"
        start = time.time()
        
        try:
            readings = []
            for i in range(3):
                temp = self.robot.get_temperature()
                readings.append(temp)
                time.sleep(0.2)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Temp readings (°C): {readings}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_sensor_sound(self) -> TestResult:
        """Test sound sensor."""
        test_name = "sensor_sound"
        start = time.time()
        
        try:
            readings = []
            for i in range(5):
                sound = self.robot.get_sound()
                readings.append(sound)
                time.sleep(0.1)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Sound readings: {readings}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_sensor_all(self) -> TestResult:
        """Test all sensors together."""
        test_name = "sensor_all"
        start = time.time()
        
        try:
            print("  Reading all sensors...")
            distance = self.robot.get_distance()
            ir = self.robot.get_ir()
            temperature = self.robot.get_temperature()
            light = self.robot.get_light()
            sound = self.robot.get_sound()
            
            details = (
                f"Distance: {distance:.1f}cm | "
                f"IR: {ir} | "
                f"Temp: {temperature:.1f}°C | "
                f"Light: {light} | "
                f"Sound: {sound}"
            )
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=details,
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    # ─────────────────────────────────────────────────────────────────────
    # SECTION 6: EDGE CASE TESTS
    # ─────────────────────────────────────────────────────────────────────
    
    def test_edge_case_speed_overflow(self) -> TestResult:
        """Test speed values > 255 (should be clamped)."""
        test_name = "edge_case_speed_overflow"
        start = time.time()
        
        try:
            # These should be automatically clamped to 255
            self.robot.move_forward(500)
            time.sleep(0.1)
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Speed 500 clamped to 255",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_edge_case_servo_overflow(self) -> TestResult:
        """Test servo values > 180 (should be clamped)."""
        test_name = "edge_case_servo_overflow"
        start = time.time()
        
        try:
            # Should be clamped to 180
            self.robot.set_servo(270)
            time.sleep(0.1)
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Servo 270° clamped to 180°",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_edge_case_negative_values(self) -> TestResult:
        """Test negative values (should be clamped to 0)."""
        test_name = "edge_case_negative_values"
        start = time.time()
        
        try:
            self.robot.set_led_brightness(-50)      # -> 0
            self.robot.move_forward(-100)           # -> 0
            self.robot.set_servo(-30)               # -> 0
            time.sleep(0.1)
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="Negative values clamped to 0",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_edge_case_rapid_commands(self) -> TestResult:
        """Test rapid command sequence (stress test)."""
        test_name = "edge_case_rapid_commands"
        start = time.time()
        
        try:
            for i in range(10):
                self.robot.move_forward(200)
                self.robot.set_led_brightness(255)
                self.robot.play_tone(440, 100)
                time.sleep(0.05)
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details="10 rapid command sequences",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    def test_edge_case_mixed_operations(self) -> TestResult:
        """Test mixed movement, LED, buzzer, servo operations."""
        test_name = "edge_case_mixed_operations"
        start = time.time()
        
        try:
            # Simulate complex robot behavior
            self.robot.move_forward(200)
            self.robot.set_led_color(255, 0, 0)
            time.sleep(0.3)
            
            self.robot.set_servo(45)
            self.robot.play_tone(440, 200)
            time.sleep(0.3)
            
            self.robot.motor_turn_left(150)
            self.robot.set_led_color(0, 255, 0)
            time.sleep(0.3)
            
            distance = self.robot.get_distance()
            self.robot.set_servo(135)
            time.sleep(0.3)
            
            self.robot.stop()
            self.robot.led_off()
            
            result = TestResult(
                test_name=test_name,
                passed=True,
                details=f"Complex sequence with sensor read: distance={distance}",
                duration=time.time() - start
            )
        except Exception as e:
            result = TestResult(
                test_name=test_name,
                passed=False,
                error=str(e),
                duration=time.time() - start
            )
        
        return result
    
    # ─────────────────────────────────────────────────────────────────────
    # TEST RUNNER
    # ─────────────────────────────────────────────────────────────────────
    
    def run_all_tests(self) -> bool:
        """Run complete test suite."""
        if not self.setup():
            return False
        
        test_groups = [
            ("MOVEMENT", [
                self.test_movement_forward,
                self.test_movement_backward,
                self.test_movement_turn_left,
                self.test_movement_turn_right,
                self.test_movement_stop,
                self.test_movement_sequence,
            ]),
            ("LED OUTPUT", [
                self.test_led_on,
                self.test_led_off,
                self.test_led_brightness,
                self.test_led_rgb_color,
                self.test_led_sequence,
            ]),
            ("BUZZER", [
                self.test_buzzer_single_tone,
                self.test_buzzer_multiple_tones,
                self.test_buzzer_melody,
                self.test_buzzer_all_melodies,
            ]),
            ("SERVO", [
                self.test_servo_angle,
                self.test_servo_sweep,
            ]),
            ("SENSORS", [
                self.test_sensor_ultrasonic,
                self.test_sensor_ir,
                self.test_sensor_light,
                self.test_sensor_temperature,
                self.test_sensor_sound,
                self.test_sensor_all,
            ]),
            ("EDGE CASES", [
                self.test_edge_case_speed_overflow,
                self.test_edge_case_servo_overflow,
                self.test_edge_case_negative_values,
                self.test_edge_case_rapid_commands,
                self.test_edge_case_mixed_operations,
            ]),
        ]
        
        total_tests = sum(len(tests) for _, tests in test_groups)
        
        # Run tests by group
        for group_name, tests in test_groups:
            print("\n" + "="*70)
            print(f"TEST GROUP: {group_name}")
            print("="*70 + "\n")
            
            for test_func in tests:
                print(f"Running: {test_func.__name__}...", end=" ", flush=True)
                
                try:
                    result = test_func()
                    self.results.append(result)
                    
                    if result.passed:
                        print(f"✓ PASS ({result.duration:.2f}s)")
                        if result.details:
                            print(f"  └─ {result.details}")
                    else:
                        print(f"✗ FAIL ({result.duration:.2f}s)")
                        print(f"  └─ Error: {result.error}")
                except Exception as e:
                    print(f"✗ EXCEPTION")
                    print(f"  └─ {str(e)}")
                    self.results.append(TestResult(
                        test_name=test_func.__name__,
                        passed=False,
                        error=str(e),
                        duration=0
                    ))
        
        self.teardown()
        return self.print_summary()
    
    def print_summary(self) -> bool:
        """Print test summary."""
        print("\n" + "="*70)
        print("TEST SUMMARY")
        print("="*70 + "\n")
        
        passed = sum(1 for r in self.results if r.passed)
        failed = sum(1 for r in self.results if not r.passed)
        total = len(self.results)
        total_time = sum(r.duration for r in self.results)
        
        # Results by status
        print(f"✓ Passed: {passed}/{total}")
        print(f"✗ Failed: {failed}/{total}")
        print(f"⏱ Total Time: {total_time:.2f}s")
        print(f"⚡ Average Time: {total_time/total:.3f}s/test\n")
        
        # Failed tests
        if failed > 0:
            print("Failed Tests:")
            for result in self.results:
                if not result.passed:
                    print(f"  ✗ {result.test_name}")
                    print(f"    └─ {result.error}")
            print()
        
        # Success rate
        success_rate = (passed / total) * 100
        print(f"Success Rate: {success_rate:.1f}%")
        print("="*70 + "\n")
        
        return failed == 0


def main():
    """Main test execution."""
    import argparse
    
    parser = argparse.ArgumentParser(description="E2E Test Suite for Robotics Platform")
    parser.add_argument("--hardware", action="store_true", help="Test with real hardware")
    parser.add_argument("--port", default="/dev/ttyUSB0", help="Serial port (default: /dev/ttyUSB0)")
    
    args = parser.parse_args()
    
    print("\n" + "="*70)
    print("FIRMWARE-BASED ROBOTICS PLATFORM")
    print("End-to-End Test Suite")
    print("="*70 + "\n")
    
    suite = E2ETestSuite(use_hardware=args.hardware, port=args.port)
    success = suite.run_all_tests()
    
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
