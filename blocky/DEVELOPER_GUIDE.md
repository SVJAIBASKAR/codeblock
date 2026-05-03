# Quick Reference: Block Implementation Guide

## For Developers Adding New Blocks

### 1. Define a Block (`roboticsBlocks.ts`)

```typescript
Blockly.Blocks.my_new_block = {
  init() {
    this.appendDummyInput()
      .appendField('label text')
      .appendField(new Blockly.FieldNumber(0, 0), 'FIELD_NAME');
    
    // For value inputs:
    this.appendValueInput('INPUT_NAME')
      .setCheck('Number')  // Type: 'Number', 'String', 'Boolean', null for any
      .appendField('label');
    
    // For statement inputs:
    this.appendStatementInput('BODY')
      .appendField('do');
    
    // Set connections
    this.setPreviousStatement(true, null);   // Can stack above
    this.setNextStatement(true, null);       // Can stack below
    this.setOutput(true, 'Number');          // Output connection
    
    // Styling
    this.setColour('#color');
    this.setTooltip('Tooltip text');
  }
};
```

### 2. Add Generator (`generators.ts`)

#### Statement Block
```typescript
pythonGenerator.forBlock.my_new_block = (block) => {
  const value = pythonGenerator.valueToCode(block, 'INPUT_NAME', Order.ASSIGNMENT);
  return `python_code_${value}\n`;
};
```

#### Expression Block
```typescript
pythonGenerator.forBlock.my_new_block = (block) => {
  const value = pythonGenerator.valueToCode(block, 'INPUT_NAME', Order.ATOMIC);
  return [`expression_${value}`, Order.ATOMIC];
};
```

### 3. Add to Toolbox (`toolbox.ts`)

```typescript
{
  kind: 'category',
  name: 'Category Name',
  colour: '#color',
  contents: [
    { kind: 'block', type: 'my_new_block' }
  ]
}
```

### 4. Add Safety (if needed)

Update `executor.py`:
- Add to `ALLOWED_BUILTINS` if calling Python builtins
- Add to `ALLOWED_ROBOT_METHODS` if calling robot methods
- Update validation if special restrictions needed

---

## Block Types Reference

### Input Types
```typescript
this.appendDummyInput()          // No input, just field display
this.appendValueInput('NAME')    // Accepts expression blocks
this.appendStatementInput('NAME') // Accepts statement blocks
```

### Field Types
```typescript
new Blockly.FieldNumber(0, 0)      // Number field
new Blockly.FieldTextInput('')     // Text field
new Blockly.FieldDropdown([...])   // Dropdown
new Blockly.FieldVariable('item')  // Variable selector
```

### Output Types
```typescript
setCheck(null)          // Accept any type
setCheck('Number')      // Accept only Number
setCheck('String')      // Accept only String
setCheck('Boolean')     // Accept only Boolean
```

### Connections
```typescript
setPreviousStatement(true)   // Stackable from above
setNextStatement(true)       // Stackable from below
setOutput(true, 'Type')      // Expression with output
```

---

## Operator Precedence (Order)

```typescript
Order.ATOMIC           // Parenthesized, cannot be further broken
Order.NEW              // New operator
Order.MEMBER           // Structure member
Order.FUNCTION_CALL    // Function call
Order.EXPONENTIATION   // 2^2
Order.UNARY_PLUS       // +x
Order.UNARY_MINUS      // -x
Order.LOGICAL_NOT      // !z
Order.MULTIPLICATION   // * / %
Order.ADDITION         // + -
Order.RELATIONAL       // < <= = != >= >
Order.LOGICAL_AND      // &&
Order.LOGICAL_OR       // ||
Order.CONDITIONAL      // ? :
Order.ASSIGNMENT       // =
Order.COMMA            // ,
```

---

## Code Generation Patterns

### Simple Statement
```typescript
pythonGenerator.forBlock.action = (block) => {
  return `robot.action()\n`;
};
```

### With Field Value
```typescript
pythonGenerator.forBlock.command = (block) => {
  const value = block.getFieldValue('FIELD');
  return `robot.command(${value})\n`;
};
```

### With Value Input
```typescript
pythonGenerator.forBlock.with_param = (block) => {
  const param = pythonGenerator.valueToCode(block, 'PARAM', Order.NONE);
  return `robot.method(${param})\n`;
};
```

### Expression (Array Return)
```typescript
pythonGenerator.forBlock.calc = (block) => {
  const a = pythonGenerator.valueToCode(block, 'A', Order.ADDITION);
  const b = pythonGenerator.valueToCode(block, 'B', Order.ADDITION);
  return [`${a} + ${b}`, Order.ADDITION];
};
```

### With Statement Input (Indented)
```typescript
pythonGenerator.forBlock.control = (block) => {
  const code = pythonGenerator.statementToCode(block, 'DO');
  return `if condition:\n${code}`;
};
```

### Collect Definitions
```typescript
pythonGenerator.forBlock.def_func = (block) => {
  const name = block.getFieldValue('NAME');
  const body = pythonGenerator.statementToCode(block, 'BODY');
  const code = `def ${name}():\n${body || '    pass'}\n\n`;
  pythonGenerator.definitions_[`fn_${name}`] = code;
  return '';  // No inline code
};
```

---

## Testing a New Block

1. **Build the block definition** in `roboticsBlocks.ts`
2. **Create generator** in `generators.ts`
3. **Add to toolbox** in `toolbox.ts`
4. **Test connection types** in Blockly editor
5. **Inspect generated code** in Code Panel
6. **Verify safety** if adding new operations
7. **Test execution** with backend

---

## Common Mistakes

❌ **Forgetting newline at end of statement**
```typescript
// Wrong:
return `robot.forward(10)`;
// Right:
return `robot.forward(10)\n`;
```

❌ **Using undefined Order constant**
```typescript
// Check Order enum in python generator
// Use Order.ATOMIC for unknowns
```

❌ **Not handling missing inputs**
```typescript
// Always provide defaults:
const value = pythonGenerator.valueToCode(block, 'INPUT', Order.NONE) || '0';
```

❌ **Mixed statement/expression returns**
```typescript
// Statements: return string with \n
// Expressions: return [code, order] array
// Don't mix!
```

---

## Existing Block Examples

### Statement Block (Forward)
```typescript
pythonGenerator.forBlock.robot_forward = (block) => 
  `robot.forward(${fieldNumber(block, 'DISTANCE')})\n`;
```

### Expression Block (Get Distance)
```typescript
pythonGenerator.forBlock.robot_get_distance = () => 
  ['robot.get_distance()', Order.FUNCTION_CALL];
```

### Variable Set (Complex)
```typescript
pythonGenerator.forBlock.robot_set_variable = (block) => {
  const varName = block.getFieldValue('VAR');
  const value = pythonGenerator.valueToCode(block, 'VALUE', Order.ASSIGNMENT) || '0';
  return `${varName} = ${value}\n`;
};
```

### Arithmetic (Expression with Precedence)
```typescript
pythonGenerator.forBlock.robot_math_arithmetic = (block) => {
  const op = block.getFieldValue('OP');
  const a = pythonGenerator.valueToCode(block, 'A', Order.MULTIPLICATION) || '0';
  const b = pythonGenerator.valueToCode(block, 'B', Order.MULTIPLICATION) || '0';
  return [`${a} ${opMap[op]} ${b}`, Order.MULTIPLICATION];
};
```

---

## Block Colors

Suggested color scheme:

| Category | Color | Hex |
|----------|-------|-----|
| Events | Blue | #5b6ee1 |
| Variables | Orange | #f97316 |
| Functions | Purple | #8b5cf6 |
| Movement | Teal | #009688 |
| Sensors | Blue-Gray | #3f7cac |
| Control | Amber | #d97706 |
| Operators | Pink | #ec4899 |
| Values | Yellow | #fbbf24 |
| Output | Purple | #c026d3 |

---

## Python Keywords to Avoid in Block Fields

- `def`, `class`, `import`, `from`, `if`, `else`, `for`, `while`, `try`, `except`, `return`, `pass`, `lambda`, `global`, `nonlocal`

These are reserved in Python and appear in generated code.

---

## Validation Checklist

When adding a new block:

- [ ] Block definition has unique type name
- [ ] Block name doesn't conflict with existing
- [ ] Generator returns correct format (string or [array, order])
- [ ] All block fields have defaults
- [ ] Input types specified correctly
- [ ] Output type specified (if expression)
- [ ] Colour assigned from category
- [ ] Tooltip provided
- [ ] Added to toolbox
- [ ] Generated code is valid Python
- [ ] Code generation handles edge cases
- [ ] Executor allows new operations
- [ ] Documentation updated

