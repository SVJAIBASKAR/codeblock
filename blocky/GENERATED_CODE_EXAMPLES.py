#!/usr/bin/env python3
"""
Generated Python Code Examples - Advanced Robotics Blockly Programs

This file contains the Python code output from various Blockly programs
demonstrating variables, functions, control flow, and operators.
"""


# ============================================================================
# EXAMPLE 1: Simple Distance-Based Movement with Variables
# ============================================================================

def example_distance_monitoring():
    """
    Program that reads distance and adjusts movement based on the reading.
    
    Generated from Blockly blocks:
    - When Start
    - Get distance sensor
    - Set variable
    - If/Else comparison
    """
    
    def main():
        current_distance = robot.get_distance()
        if current_distance < 20:
            robot.backward(10)
            robot.led_on()
        else:
            robot.forward(current_distance)
            robot.led_off()
        robot.wait(1)

    main()


# ============================================================================
# EXAMPLE 2: Function Definitions with Complex Logic
# ============================================================================

def example_patrol_area():
    """
    Program that defines a patrol function and calls it multiple times.
    
    Features:
    - Function definition
    - Variable assignment
    - Arithmetic operations
    - Loop
    """

    def patrol_side(distance):
        robot.forward(distance)
        robot.turn_right(90)

    def main():
        side_length = 50
        for _ in range(4):
            patrol_side(side_length)
        robot.led_on()
        robot.wait(2)

    main()


# ============================================================================
# EXAMPLE 3: Advanced Variables and Operators
# ============================================================================

def example_adaptive_movement():
    """
    Program demonstrating:
    - Multiple variables
    - Arithmetic operations
    - Complex conditionals (AND/OR)
    - Variable mutation (change by)
    """

    def main():
        base_distance = 30
        multiplier = 2
        total_movement = base_distance * multiplier
        
        sensor_reading = robot.get_distance()
        if sensor_reading > 10 and sensor_reading < 100:
            robot.forward(total_movement)
        else:
            robot.backward(base_distance)
        
        # Decrease movement for next iteration
        total_movement_adjusted = total_movement - 10
        robot.forward(total_movement_adjusted)
        robot.led_on()

    main()


# ============================================================================
# EXAMPLE 4: Nested Control Flow
# ============================================================================

def example_conditional_loop():
    """
    Program with nested if statements inside loops.
    
    Features:
    - Repeat loop
    - Nested if/else
    - Multiple conditions
    """

    def main():
        for _ in range(5):
            distance = robot.get_distance()
            if distance < 30:
                if distance < 15:
                    robot.backward(20)
                else:
                    robot.backward(10)
            else:
                robot.forward(distance)
            robot.turn_right(72)

    main()


# ============================================================================
# EXAMPLE 5: Multiple Functions with Variables
# ============================================================================

def example_multi_function_program():
    """
    Complex program using multiple functions to organize behavior.
    
    Features:
    - Multiple function definitions
    - Function calls between functions (indirect)
    - Shared variable pattern through robot API
    """

    def scan_area():
        robot.forward(50)
        robot.turn_left(90)
        robot.forward(50)
        robot.turn_left(90)
        robot.forward(50)
        robot.turn_left(90)
        robot.forward(50)
        robot.turn_left(90)

    def check_distance():
        distance = robot.get_distance()
        if distance < 25:
            robot.led_on()
        else:
            robot.led_off()

    def main():
        scan_area()
        robot.wait(1)
        check_distance()
        robot.forward(20)

    main()


# ============================================================================
# EXAMPLE 6: Arithmetic and Logic Operations
# ============================================================================

def example_mathematical_operations():
    """
    Program demonstrating all arithmetic and logical operations.
    
    Operations:
    - Addition, subtraction, multiplication, division
    - Comparison: ==, !=, <, >, <=, >=
    - Logic: AND, OR, NOT
    """

    def main():
        a = 50
        b = 10
        
        sum_val = a + b
        diff_val = a - b
        product = a * b
        quotient = a / b
        
        # Complex boolean logic
        is_valid = (diff_val > 20) and (sum_val < 100)
        is_small = (b < 15) or (quotient < 3)
        is_not_equal = not (a == b)
        
        if is_valid and is_small:
            robot.forward(sum_val)
        elif is_not_equal:
            robot.forward(diff_val)
        else:
            robot.backward(10)
        
        robot.turn_right(product / 10)
        robot.led_on()

    main()


# ============================================================================
# EXAMPLE 7: Text and Boolean Values
# ============================================================================

def example_with_all_value_types():
    """
    Program using all value types: numbers, text, and booleans.
    
    Note: Text values are generated but may not be directly used in robot
    commands (for logging or future extensions).
    """

    def main():
        greeting = 'Robot Start'
        is_moving = True
        distance = 100
        
        if is_moving:
            robot.forward(distance)
        
        is_done = False
        if not is_done:
            robot.led_on()

    main()


# ============================================================================
# EXAMPLE 8: Variable Modification Pattern
# ============================================================================

def example_iterative_variable_change():
    """
    Program showing the "change variable by" pattern.
    Decrements a counter in a loop.
    """

    def main():
        countdown = 10
        
        while countdown > 0:
            robot.forward(countdown * 5)
            countdown -= 1  # Change variable (implemented as augmented assignment)
            robot.turn_right(36)
        
        robot.led_on()

    main()


# ============================================================================
# EXECUTION NOTES
# ============================================================================

"""
When these programs are executed:

1. Code Validation:
   - AST is parsed and checked for safety
   - Function definitions are allowed
   - Variable assignments are permitted
   - Robot API calls are verified
   
2. Execution Sandbox:
   - Runs in isolated subprocess
   - 30-second timeout
   - Limited builtins (abs, min, max, round, range)
   - Access to robot API only
   
3. Robot Commands:
   - All movement/sensor/LED commands are tracked
   - Build execution log showing all actions
   - Commands include timing and parameters
   
4. Error Handling:
   - Syntax errors caught during validation
   - Runtime errors reported with traceback
   - Timeout results in error message
   
5. Output:
   - Success message: "Program completed."
   - Command log: Array of robot actions performed
   - Error message (if applicable)
"""
