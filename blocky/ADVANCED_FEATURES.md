# Blockly-Based Robotics Platform - Advanced Programming Features

This document describes the extended programming capabilities of the robotics platform, including variables, functions, control flow, and operators—similar to Scratch.

---

## Quick Start

### 1. Basic Program Structure

Every program starts with a **"When Start"** block:

```
When Start
  └─ (Your blocks go here)
```

This automatically wraps your code in a `main()` function and calls it.

### 2. Using Variables

Store and manipulate data:

```
When Start
  → Set my_distance to 50
  → Move forward [my_distance]
  → Change my_distance by 10
  → Move forward [my_distance]
```

**Generated Python:**
```python
def main():
    my_distance = 50
    robot.forward(my_distance)
    my_distance += 10
    robot.forward(my_distance)
main()
```

### 3. Creating Functions

Break complex programs into reusable functions:

```
Function: move_square
  → Repeat 4 times:
      → Move forward 100
      → Turn right 90

When Start
  → Call move_square
  → LED on
```

**Generated Python:**
```python
def move_square():
    for _ in range(4):
        robot.forward(100)
        robot.turn_right(90)

def main():
    move_square()
    robot.led_on()
main()
```

### 4. Control Flow with Conditionals

Make decisions based on sensor data:

```
When Start
  → Set distance to Get distance
  → If [distance < 30]:
      → Move backward 20
      → LED on
     Else:
      → Move forward [distance]
      → LED off
```

### 5. Loops and Iteration

Repeat actions a specific number of times:

```
When Start
  → Repeat 5 times:
      → Move forward 50
      → Turn right 72
```

---

## Block Categories

### Events 🔵
- **When Start**: Program entry point

### Variables 🟠
- **Set variable**: Assign a value (`var = value`)
- **Change variable**: Add/subtract (`var += delta`)
- **Get variable**: Read value (use as expression)

### Functions 🟣
- **Define function**: Create a named function block
- **Call function**: Execute a defined function

### Movement ⬜
- **Move forward**: `robot.forward(distance)`
- **Move backward**: `robot.backward(distance)`
- **Turn left**: `robot.turn_left(angle)`
- **Turn right**: `robot.turn_right(angle)`

### Sensors 🔵
- **Get distance**: Read distance sensor (returns number)

### Control Flow 🟡
- **If / Else**: Conditional execution
- **Repeat**: Loop a fixed number of times
- **Wait**: Delay execution

### Operators 🉆

**Arithmetic:**
- `+` Addition
- `-` Subtraction
- `*` Multiplication
- `÷` Division

**Comparison:**
- `=` Equals
- `≠` Not equals
- `<` Less than
- `>` Greater than
- `≤` Less than or equal
- `≥` Greater than or equal

**Logic:**
- `and` Logical AND
- `or` Logical OR
- `not` Logical NOT

### Values 🟡
- **Number**: Numeric literal (10, 3.14, etc.)
- **Text**: String value ('hello', 'robot', etc.)
- **True**: Boolean true
- **False**: Boolean false

### Output 🔴
- **LED on**: Turn LED on
- **LED off**: Turn LED off

---

## Advanced Examples

### Example 1: Adaptive Movement

```blockly
When Start
  → Set base_speed to 30
  → Set acceleration to 5
  → Repeat 3 times:
      → Move forward [base_speed]
      → Change base_speed by [acceleration]
      → Turn right 120
```

### Example 2: Conditional Movement

```blockly
When Start
  → Set distance to Get distance
  → If [ [distance < 20] AND [distance > 5] ]:
      → Move forward [distance]
     Else:
      → Move backward 10
  → LED on
```

### Example 3: Function with Reuse

```blockly
Function: spiral_move
  → Move forward 50
  → Turn right 30
  → Move forward 75
  → Turn right 30
  → Move forward 100
  → Turn right 30

When Start
  → Call spiral_move
  → Wait 1
  → Call spiral_move
  → Call spiral_move
  → LED on
```

### Example 4: Complex Logic

```blockly
When Start
  → Set x to 50
  → Set y to 20
  → Set is_safe to [ [x > 10] OR [y < 100] ]
  → If [NOT [is_safe]]:
      → Move backward 50
     Else:
      → Set move_distance to [x * 2]
      → Move forward [move_distance]
```

---

## Block Connection Rules

Blocks are type-checked to prevent invalid programs:

### Statement Blocks (have previous/next connections)
- Movement commands
- Variable operations (set, change)
- Control flow bodies (if, repeat)
- Function definitions
- Function calls
- LED commands

### Expression Blocks (have output connection)
- Get variable
- Arithmetic operations
- Comparisons
- Logic operations
- Values (number, text, true/false)
- Get distance

### Connection Rules
- **Inputs expect specific types**: Number inputs reject text blocks, Boolean inputs reject arithmetic blocks
- **Visual feedback**: Blocks highlight or reject based on compatibility
- **Type safety**: Invalid connections prevented at UI level

---

## Code Generation Details

### How It Works

1. **Arrange blocks** visually in the editor
2. **Click generate** (or auto-generate on change)
3. **Python code** is produced from the block arrangement
4. **Code is validated** for safety (no imports, no dangerous operations)
5. **Execute** in isolated environment with robot API access

### Generated Code Structure

```python
# 1. User-defined functions (from "define function" blocks)
def my_function():
    ...

def another_function():
    ...

# 2. Main entry point (from "When Start" block)
def main():
    ...

# 3. Program execution
main()
```

### Example Transformation

**Blocks:**
```
Function: double_move
  → Move forward 50
  → Turn left 45

When Start
  → Call double_move
  → LED on
```

**Generated Code:**
```python
def double_move():
    robot.forward(50)
    robot.turn_left(45)

def main():
    double_move()
    robot.led_on()

main()
```

---

## Execution Model

### Execution Sandbox

Your code runs in a secure, isolated environment:

✓ **Allowed:**
- Variable assignments
- Function definitions and calls
- Arithmetic and logical operations
- Robot API calls (forward, backward, turn_left, turn_right, wait, get_distance, led_on, led_off)
- Built-in functions (abs, min, max, round, range)

✗ **Not Allowed:**
- Importing external modules (`import`, `from ... import`)
- Defining classes
- Lambda functions
- Exception handling (try/except)
- File operations
- Network access
- Private attribute access

### Execution Limits

- **Timeout**: 30 seconds (programs must complete within this time)
- **Memory**: Isolated process with system memory constraints
- **Robot State**: Shared across commands in a single execution

### Error Handling

```python
# If your code has errors:
# 1. Syntax errors are caught during validation
# 2. Runtime errors are reported with a traceback
# 3. Timeout results in "Execution timed out" error
# 4. Invalid API calls are prevented by validation
```

---

## Common Patterns

### Pattern 1: Store Sensor Reading

```blockly
When Start
  → Set current_distance to Get distance
  → If [current_distance < 30]:
      → Move backward [current_distance]
```

### Pattern 2: Repeated Action

```blockly
Function: quarter_turn
  → Turn right 90

When Start
  → Repeat 4 times:
      → Call quarter_turn
      → Move forward 50
```

### Pattern 3: Arithmetic-Based Movement

```blockly
When Start
  → Set base to 20
  → Set multiplier to 3
  → Move forward [base * multiplier]
  → Move forward [base + 10]
```

### Pattern 4: Complex Condition

```blockly
When Start
  → Set d to Get distance
  → If [ [d > 10] AND [d < 50] AND [NOT [d == 30]] ]:
      → Move forward [d]
```

---

## Debugging Tips

### 1. View Generated Code
- Generated Python code is displayed in the Code Panel
- Check for unexpected indentation or logic

### 2. Step Through Logic
- Use variables to break complex expressions into simpler steps
- Test each variable assignment

### 3. Test Incrementally
- Start with simple blocks (just movement)
- Add control flow (if/else)
- Add variables and functions
- Combine with operators

### 4. Check Block Connections
- Ensure blocks are properly connected (look for gaps)
- Type compatibility is enforced visually
- If a block won't connect, check its type

### 5. Monitor Robot Simulation
- SimulationPanel shows robot state and commands
- Check command log for execution trace

---

## File Structure

```
/frontend/src/
  /blocks/
    roboticsBlocks.ts    # Block definitions (UI)
    generators.ts        # Python code generator
    toolbox.ts          # Block categories and layout
  /components/
    BlocklyEditor.tsx   # Blockly workspace editor
    CodePanel.tsx       # Generated code display
    
/backend/app/
  executor.py          # Code validation & execution
  robot.py            # Robot API implementation
```

---

## API Reference

### Robot Commands

```javascript
robot.forward(distance: number)          // Move forward
robot.backward(distance: number)         // Move backward
robot.turn_left(angle: number)           // Turn left (degrees)
robot.turn_right(angle: number)          // Turn right (degrees)
robot.wait(seconds: number)              // Wait/sleep
robot.get_distance() -> number           // Read sensor (0-220cm)
robot.led_on()                           // Turn LED on
robot.led_off()                          // Turn LED off
```

### Built-in Functions

```javascript
abs(x)                  // Absolute value
min(a, b, ...)         // Minimum
max(a, b, ...)         // Maximum
round(x)               // Round to nearest integer
range(n)               // Create sequence 0..n-1
```

---

## Next Steps

1. **Start with simple programs** using just movement blocks
2. **Add variables** to parameterize movements
3. **Use sensors** to make decisions with if/else
4. **Create functions** to organize complex behavior
5. **Combine operators** to create sophisticated logic

---

## Troubleshooting

### Q: My program times out
**A:** Complex loops or infinite conditions may exceed the 30-second limit. Simplify logic or add wait statements.

### Q: Variables won't connect to inputs
**A:** Check the block type. Get variable returns a value and connects to value inputs, not statement inputs.

### Q: Function won't execute
**A:** Ensure "Call function" block matches the exact function name from "Define function" block.

### Q: Syntax error after execution
**A:** Block connections may be incomplete. Check that blocks are properly stacked and connected.

### Q: LED commands don't appear
**A:** LED operations are recorded in the command log. Check the SimulationPanel output.

---

## Documentation

- **[EXAMPLES.md](EXAMPLES.md)** - Detailed code examples
- **[PROGRAMMING_MODEL.md](PROGRAMMING_MODEL.md)** - Technical documentation
- **[GENERATED_CODE_EXAMPLES.py](GENERATED_CODE_EXAMPLES.py)** - Python reference

