# Advanced Robotics Blockly Programming Examples

This document provides examples of the extended Blockly programming model with variables, functions, and advanced control flow.

---

## Example 1: Simple Variable Usage

### Blockly Program
```
When Start:
  -> Set distance to 10
  -> Move forward [distance]
  -> Change distance by 5
  -> Move forward [distance]
```

### Generated Python Code
```python
def main():
    distance = 10
    robot.forward(distance)
    distance += 5
    robot.forward(distance)

main()
```

---

## Example 2: Function Definition and Calls

### Blockly Program
```
Function: scan_area
  -> Move forward 20
  -> Turn left 90
  -> Move forward 20
  -> Turn left 90
  -> Move forward 20
  -> Turn left 90
  -> Move forward 20

When Start:
  -> Call scan_area
  -> Wait 1
  -> Call scan_area
  -> LED on
```

### Generated Python Code
```python
def scan_area():
    robot.forward(20)
    robot.turn_left(90)
    robot.forward(20)
    robot.turn_left(90)
    robot.forward(20)
    robot.turn_left(90)
    robot.forward(20)

def main():
    scan_area()
    robot.wait(1)
    scan_area()
    robot.led_on()

main()
```

---

## Example 3: Control Flow with If/Else

### Blockly Program
```
When Start:
  -> Set distance_reading to Get distance
  -> If [distance_reading < 20]:
       -> Move backward 10
       -> LED on
     Else:
       -> Move forward 10
       -> LED off
  -> Wait 1
```

### Generated Python Code
```python
def main():
    distance_reading = robot.get_distance()
    if distance_reading < 20:
        robot.backward(10)
        robot.led_on()
    else:
        robot.forward(10)
        robot.led_off()
    robot.wait(1)

main()
```

---

## Example 4: Loop with Arithmetic Operations

### Blockly Program
```
When Start:
  -> Repeat [5] times:
       -> Set movement_speed to 10 * [iteration]
       -> Move forward [movement_speed]
       -> Turn right 72
  -> LED on
```

### Generated Python Code
```python
def main():
    for _ in range(5):
        movement_speed = 10 * _
        robot.forward(movement_speed)
        robot.turn_right(72)
    robot.led_on()

main()
```

---

## Example 5: Complex Logic with AND/OR

### Blockly Program
```
When Start:
  -> Set distance to Get distance
  -> If [ [distance > 5] AND [distance < 50] ]:
       -> Move forward [distance]
     Else:
       -> Move backward 10
  -> LED on
```

### Generated Python Code
```python
def main():
    distance = robot.get_distance()
    if distance > 5 and distance < 50:
        robot.forward(distance)
    else:
        robot.backward(10)
    robot.led_on()

main()
```

---

## Example 6: Nested Control Flow

### Blockly Program
```
Function: check_and_move
  -> Set distance to Get distance
  -> If [distance < 30]:
       -> Repeat [3] times:
            -> Move forward 5
            -> Turn left 90

When Start:
  -> Call check_and_move
  -> LED on
  -> Wait 2
```

### Generated Python Code
```python
def check_and_move():
    distance = robot.get_distance()
    if distance < 30:
        for _ in range(3):
            robot.forward(5)
            robot.turn_left(90)

def main():
    check_and_move()
    robot.led_on()
    robot.wait(2)

main()
```

---

## Example 7: All Operators

### Blockly Program
```
When Start:
  -> Set a to 20
  -> Set b to 5
  -> Set sum to [a + b]
  -> Set diff to [a - b]
  -> Set product to [a * b]
  -> Set division to [a / b]
  
  -> If [ [sum > 20] AND [NOT [a == b]] ]:
       -> Move forward [sum]
     Else:
       -> Move backward [diff]
```

### Generated Python Code
```python
def main():
    a = 20
    b = 5
    sum = a + b
    diff = a - b
    product = a * b
    division = a / b
    if sum > 20 and not a == b:
        robot.forward(sum)
    else:
        robot.backward(diff)

main()
```

---

## Block Types Summary

### Event Blocks
- **When Start**: Program entry point that wraps code in a main() function

### Variable Blocks
- **Set variable**: Assign a value to a variable
- **Change variable**: Add/subtract from a numeric variable
- **Get variable**: Read a variable's current value

### Function Blocks
- **Define function**: Create a reusable function with a name
- **Call function**: Execute a defined function

### Control Flow Blocks
- **If/Else**: Conditional execution based on a boolean condition
- **Repeat**: Loop a specified number of times

### Operator Blocks
- **Arithmetic** (+, -, ×, ÷): Mathematical operations on numbers
- **Compare** (=, ≠, <, ≤, >, ≥): Comparison operations returning boolean
- **Logic AND/OR**: Combine boolean conditions
- **Logic NOT**: Negate a boolean value

### Value Blocks
- **Number**: Numeric literal (10, 3.14, etc.)
- **Text**: String literal
- **True/False**: Boolean values

### Robot Blocks
- **Movement**: forward, backward, turn_left, turn_right
- **Sensors**: get_distance
- **Output**: LED on, LED off
- **Wait**: Delay execution

---

## Code Generation Features

1. **Event to Main Function**: "When Start" blocks generate a `main()` function that gets called
2. **Variable Scoping**: Variables are scoped to the main function or called functions
3. **Function Definitions**: Appear at the top of generated code before main()
4. **Proper Indentation**: All control flow and function bodies handle indentation automatically
5. **Type Safety**: Blockly type checking prevents invalid block connections

---

## Execution Model

1. All generated Python code is validated for safety
2. Function definitions from Blockly are allowed
3. User-defined functions can call each other
4. Variables are mutable and can be modified throughout execution
5. The robot object provides all movement, sensor, and LED commands
6. Execution timeout: Code must complete within configured timeout (default 30 seconds)

---

## Tips & Best Practices

1. **Organize with Functions**: Break complex programs into reusable functions
2. **Use Variables**: Store sensor readings and calculations for reuse
3. **Combine Logic**: Use AND/OR/NOT to create complex conditions
4. **Loop Optimization**: Use repeat blocks instead of copying blocks multiple times
5. **Sensor Reading**: Store `get_distance()` in a variable before using it multiple times
