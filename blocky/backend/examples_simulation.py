#!/usr/bin/env python3
"""
Example 1: Simulation Mode (No Hardware) — Test your code locally.

This demonstrates how to use the Robot class in simulation mode,
where commands are logged but not executed on hardware.
"""

from app.robot import Robot, SimulationDriver


def example_led_control():
    """Example: Control LED brightness."""
    print("=== LED Control Example ===\n")
    
    # Create robot in simulation mode (default)
    robot = Robot()
    
    # Turn LED on
    print("Turning LED on...")
    robot.led_on()
    
    # Set brightness to 128
    print("Setting LED brightness to 128...")
    robot.set_led_brightness(128)
    
    # Turn LED off
    print("Turning LED off...")
    robot.led_off()
    
    # Print command log
    print("\nCommand Log (Simulation):")
    for cmd in robot.as_log():
        print(f"  - {cmd['name']}: {cmd['args']}")
    print()


def example_rgb_led():
    """Example: Control RGB LED."""
    print("=== RGB LED Control Example ===\n")
    
    robot = Robot()
    
    # Set color to red
    print("Setting RGB to Red (255, 0, 0)...")
    robot.set_led_color(255, 0, 0)
    
    # Set color to green
    print("Setting RGB to Green (0, 255, 0)...")
    robot.set_led_color(0, 255, 0)
    
    # Set color to blue
    print("Setting RGB to Blue (0, 0, 255)...")
    robot.set_led_color(0, 0, 255)
    
    # Print log
    print("\nCommand Log (Simulation):")
    for cmd in robot.as_log():
        print(f"  - {cmd['name']}: {cmd['args']}")
    print()


def example_motor_control():
    """Example: Control motors."""
    print("=== Motor Control Example ===\n")
    
    robot = Robot()
    
    # Move forward at speed 200
    print("Moving forward at speed 200...")
    robot.move_forward(200)
    
    # Turn left at speed 150
    print("Turning left at speed 150...")
    robot.motor_turn_left(150)
    
    # Stop
    print("Stopping...")
    robot.stop()
    
    # Print log
    print("\nCommand Log (Simulation):")
    for cmd in robot.as_log():
        print(f"  - {cmd['name']}: {cmd['args']}")
    print()


def example_buzzer():
    """Example: Play tones and melodies."""
    print("=== Buzzer Control Example ===\n")
    
    robot = Robot()
    
    # Play a single tone
    print("Playing tone: 440 Hz for 500 ms...")
    robot.play_tone(440, 500)
    
    # Play a melody
    print("Playing melody: Twinkle Twinkle Little Star...")
    robot.play_melody("twinkle")
    
    # Print log
    print("\nCommand Log (Simulation):")
    for cmd in robot.as_log():
        print(f"  - {cmd['name']}: {cmd['args']}")
    print()


def example_servo():
    """Example: Control servo."""
    print("=== Servo Control Example ===\n")
    
    robot = Robot()
    
    # Set servo to various angles
    for angle in [0, 45, 90, 135, 180]:
        print(f"Setting servo angle to {angle}°...")
        robot.set_servo(angle)
    
    # Print log
    print("\nCommand Log (Simulation):")
    for cmd in robot.as_log():
        print(f"  - {cmd['name']}: {cmd['args']}")
    print()


def example_combined_sequence():
    """Example: Combined sequence (LED + Motor + Sound)."""
    print("=== Combined Sequence Example ===\n")
    
    robot = Robot()
    
    print("Starting sequence...")
    
    # LED on
    robot.set_led_color(255, 128, 0)  # Orange
    
    # Move forward
    robot.move_forward(200)
    
    # Play tone
    robot.play_tone(880, 200)
    
    # Servo
    robot.set_servo(45)
    
    # Stop motors
    robot.stop()
    
    # LED off
    robot.led_off()
    
    print("Sequence complete.\n")
    print("Command Log (Simulation):")
    for cmd in robot.as_log():
        print(f"  - {cmd['name']}: {cmd['args']}")
    print()


if __name__ == "__main__":
    print("RoboticBlockly — Simulation Mode Examples\n")
    print("=" * 50)
    print()
    
    example_led_control()
    example_rgb_led()
    example_motor_control()
    example_buzzer()
    example_servo()
    example_combined_sequence()
    
    print("=" * 50)
    print("\nAll examples completed!")
    print("Next: Upload firmware to Arduino and try hardware mode.")
