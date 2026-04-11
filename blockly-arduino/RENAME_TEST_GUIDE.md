# Rename Function - Deep Testing Guide

## Function Flow Diagram

```
User Right-Click on Project
          ↓
  openRenameModal(projectId)
          ↓
  Store projectId in: currentContextMenuProject
  Open: rename-modal
  Pre-fill input with current name
          ↓
  User enters new name in rename-input
          ↓
  User clicks Rename button
          ↓
  confirmRename() called
          ↓
  Validate projectId exists
  Get new name from rename-input
  Call: projectManager.renameProject(projectId, newName)
          ↓
  renameProject() calls updateProject()
  updateProject() finds project, applies updates, saves to localStorage
          ↓
  Modal closes
  Toast message shows
  renderProjects() refreshes UI
          ↓
  Grid displays updated project name
```

## Pre-Test Preparation

### 1. Open Developer Console
- Press **F12** in Chrome/Edge
- Go to **Console** tab
- Clear any existing logs with: `console.clear()`

### 2. Verify Current State
Run these in console:
```javascript
// Check all projects in localStorage
projectManager.getAllProjects()

// Check currentContextMenuProject variable
console.log('currentContextMenuProject:', currentContextMenuProject);

// Verify rename-modal exists
console.log('Rename modal element:', document.getElementById('rename-modal'));

// Verify rename-input exists  
console.log('Rename input element:', document.getElementById('rename-input'));
```

---

## Test Case 1: Basic Rename Operation

### Setup
1. Go to http://localhost:3000/projects.html
2. Click **➕ New Project** button
3. Enter project name: `test_project_1`
4. Click **Create** button
5. Verify project appears in grid

### Test Steps

#### Step 1: Open Rename Modal
1. Right-click on **test_project_1** card
2. Click **✏️ Rename** from context menu

**Expected Console Output:**
```
openRenameModal() called
Renaming project ID: proj-[timestamp]-[random]
Modal elements found (or similar success message)
```

**Visual Verification:**
- ✓ Rename modal appears
- ✓ Modal has title "Rename Project"
- ✓ Input field contains: `test_project_1`
- ✓ Input field is focused (cursor visible)

#### Step 2: Change Name
1. Clear the input field: **Ctrl+A**, then **Delete**
2. Type new name: `test_project_renamed`
3. Verify text appears in input

**Expected State:**
- ✓ Input shows: `test_project_renamed`
- ✓ No validation errors appear

#### Step 3: Confirm Rename
1. Click **Rename** button

**Expected Console Output:**
```
confirmRename() called
Renaming project ID: proj-[timestamp]-[random]
New name entered: test_project_renamed
Calling projectManager.renameProject()
Rename result: {id: "proj-...", name: "test_project_renamed", ...}
Rendering projects after rename
```

**Visual Verification:**
- ✓ Modal closes automatically
- ✓ Toast message appears: "Project renamed successfully" (green)
- ✓ Grid refreshes
- ✓ Project card shows: `test_project_renamed`
- ✓ No red error messages

#### Step 4: Verify localStorage
Run in console:
```javascript
const projects = projectManager.getAllProjects();
const renamed = projects.find(p => p.name === 'test_project_renamed');
console.log('Renamed project in storage:', renamed);
```

**Expected Result:**
```javascript
{
  id: "proj-...",
  name: "test_project_renamed",
  description: "",
  blocklyXml: "...",
  created: "...",
  modified: "...",
  isTemplate: false
}
```

---

## Test Case 2: Validation Tests

### Test 2A: Empty Name
1. Right-click renamed project → **Rename**
2. Clear input field completely
3. Click **Rename** button

**Expected Behavior:**
- ✗ Modal stays open
- ✗ Toast shows: "Please enter a project name" (red)
- ✗ Input field is focused
- ✓ No changes to localStorage

**Console Output:**
```
confirmRename() called
New name entered: 
(empty string detected)
Please enter a project name
```

### Test 2B: Whitespace-Only Name
1. Right-click project → **Rename**
2. Delete current text
3. Type: `   ` (only spaces)
4. Click **Rename**

**Expected Behavior:**
- ✗ Modal stays open
- ✗ Toast shows: "Please enter a project name" (red)
- ✓ Input is trimmed (spaces removed)
- ✓ Name not changed in grid or storage

**Console Output:**
```
New name entered:    
(after trim: empty string)
Please enter a project name
```

### Test 2C: Special Characters (Allowed)
1. Right-click project → **Rename**
2. Enter: `My-Project_V2.0`
3. Click **Rename**

**Expected Behavior:**
- ✓ Modal closes
- ✓ Grid updates with: `My-Project_V2.0`
- ✓ No validation errors

### Test 2D: Very Long Name
1. Right-click project → **Rename**
2. Enter: `This is a very long project name with many characters to test display and storage limits`
3. Click **Rename**

**Expected Behavior:**
- ✓ Modal closes
- ✓ Full name stored in localStorage
- ✓ Grid displays name (may be truncated with CSS overflow)

---

## Test Case 3: Context & State Tests

### Test 3A: Multiple Renames
1. Create project: `project_a`
2. Rename to: `project_a_v1`
3. Rename to: `project_a_v2`
4. Rename to: `final_name`

**Expected Behavior:**
- ✓ Each rename completes successfully
- ✓ Grid always shows latest name
- ✓ localStorage has only the latest name
- ✓ No duplicate projects created

**Verify Final State:**
```javascript
projectManager.getAllProjects().map(p => p.name)
// Should show: ["final_name", ...other projects]
```

### Test 3B: Rename Different Projects Sequentially
1. Create: `project_1`, `project_2`, `project_3`
2. Rename `project_1` → `renamed_1`
3. Rename `project_2` → `renamed_2`
4. Rename `project_3` → `renamed_3`

**Expected Behavior:**
- ✓ Each rename affects only the target project
- ✓ Other projects unchanged
- ✓ All stored correctly in localStorage

```javascript
// Final verification
projectManager.getAllProjects().map(p => ({id: p.id, name: p.name}))
```

### Test 3C: Cancel Rename (Escape or close modal)
1. Right-click project → **Rename**
2. Change the name
3. Press **Escape** key (or click outside modal)

**Expected Behavior:**
- ✓ Modal closes
- ✓ Project name NOT changed
- ✓ Original name still displayed in grid
- ✓ localStorage unchanged

---

## Test Case 4: Error Scenarios

### Test 4A: Null currentContextMenuProject
1. Right-click → **Rename**
2. Modal opens
3. Check if `currentContextMenuProject` gets set

Run in console while modal is open:
```javascript
console.log('currentContextMenuProject:', currentContextMenuProject);
console.log('Element check:', {
    renameModal: !!document.getElementById('rename-modal'),
    renameInput: !!document.getElementById('rename-input')
});
```

**Expected:**
- ✓ currentContextMenuProject has project ID
- ✓ Both elements exist (truthy)

### Test 4B: Project Deleted While Renaming
1. Right-click project → **Rename** (modal opens)
2. In another tab/console, delete the project:
   ```javascript
   projectManager.deleteProject(projectId)
   ```
3. Try to rename in the modal

**Expected Behavior:**
- ✗ Error shown: "Error renaming project: Project not found"
- ✗ Modal closes
- ✓ No crashes or infinite loops

**Console Output:**
```
confirmRename() called
Calling projectManager.renameProject()
Error renaming project: Project not found
```

### Test 4C: Rename to Same Name
1. Right-click project: `my_project`
2. Enter same name: `my_project`
3. Click **Rename**

**Expected Behavior:**
- ✓ Modal closes
- ✓ Toast shows: "Project renamed successfully"
- ✓ No harm done (modified timestamp updates, but name same)
- ✓ localStorage updated with new modified date

---

## Test Case 5: UI/UX Tests

### Test 5A: Modal Focus & Keyboard
1. Open rename modal
2. Press **Tab** key (cycles through form elements)
3. Press **Enter** while input is focused

**Expected Behavior:**
- ✓ Input maintains focus
- ✓ Tab navigates to Rename button
- ✓ Enter on button = triggers rename
- ✓ Renaming also possible with keyboard

### Test 5B: Consecutive Renames (Speed Test)
1. Create project: `speed_test`
2. Rename → `speed_test_1` (click immediately)
3. Rename → `speed_test_2` (click immediately)
4. Rename → `speed_test_3` (click immediately)

**Expected Behavior:**
- ✓ All renames complete successfully
- ✓ No race conditions
- ✓ Final name is `speed_test_3`
- ✓ No duplicate projects

### Test 5C: Modal Independence
1. Open rename modal for `project_1`
2. WITHOUT closing modal, create new project `project_2`
3. Try to rename `project_2` (should fail or open second modal)

**Expected Behavior:**
- ① Modal close required before other operations
- ② OR second rename opens second modal (application dependent)
- ✓ No corruption of state

---

## Test Case 6: Integration Tests

### Test 6A: Rename → Edit → Rename Again
1. Create project: `initial_name`
2. **Rename** to: `second_name`
3. Open project in editor (click to edit)
4. Make some Blockly changes
5. Go back to dashboard
6. **Rename** to: `final_name`

**Expected Behavior:**
- ✓ Edit state saved
- ✓ Blockly XML preserved during renames
- ✓ Final name shown: `final_name`
- ✓ Edit still works after rename

**Verify:**
```javascript
// Check that Blockly XML is preserved
const project = projectManager.getAllProjects().find(p => p.name === 'final_name');
console.log('Blockly XML length:', project.blocklyXml.length);
```

### Test 6B: Rename → Delete Flow
1. Create projects: `keep_me`, `delete_me`
2. Rename `delete_me` → `delete_me_renamed`
3. Delete `delete_me_renamed`
4. Verify `keep_me` still intact

**Expected:**
- ✓ Correct project deleted
- ✓ Rename didn't affect deletion
- ✓ Other project unaffected

---

## Logging Verification Checklist

When testing, verify these logs appear in console:

**On Modal Open:**
- [ ] `openRenameModal() called` (if logging added)
- [ ] `Renaming project ID: proj-...`

**On Rename Confirm:**
- [ ] `confirmRename() called`
- [ ] `New name entered: [name]`
- [ ] `Calling projectManager.renameProject()`
- [ ] `Rename result: {id: ..., name: ...}`
- [ ] `Rendering projects after rename`

**Error Cases:**
- [ ] `No project selected for rename` (if project deleted)
- [ ] `Please enter a project name` (if empty)
- [ ] `Error renaming project:` (if exception)

---

## Summary Checklist

### Basic Functionality ✓
- [ ] Rename modal opens on right-click
- [ ] Input pre-filled with current name
- [ ] Rename confirms with button click
- [ ] Grid updates immediately
- [ ] localStorage updated
- [ ] Toast message shows

### Validation ✓
- [ ] Empty name rejected
- [ ] Whitespace trimmed
- [ ] Special characters allowed
- [ ] Long names handled

### Error Handling ✓
- [ ] Error messages display
- [ ] Modal handles missing project
- [ ] Escape key cancels without changes
- [ ] No console errors on success

### Performance ✓
- [ ] Multiple renames work
- [ ] No race conditions
- [ ] localStorage consistent
- [ ] UI responsive

### Integration ✓
- [ ] Editor state preserved
- [ ] Other operations unaffected
- [ ] Blockly XML intact
- [ ] No duplicate projects

---

## Quick Command Reference

### Console Commands for Testing

```javascript
// View all projects
projectManager.getAllProjects()

// Find specific project
projectManager.getAllProjects().find(p => p.name === 'some_name')

// Get current project count
projectManager.getAllProjects().length

// Check currentContextMenuProject
currentContextMenuProject

// Manually trigger rename (for testing)
openRenameModal('proj-...')
document.getElementById('rename-input').value = 'new_name'
confirmRename()

// Clear all projects (reset test)
projectManager.deleteAllProjects() // (if exists)
// OR manually: localStorage.removeItem('projects')

// Trigger modal open
openModal('rename-modal')

// Trigger modal close
closeModal('rename-modal')
```

---

## Expected Pass Criteria

✅ **All tests pass if:**
1. Rename completes without errors
2. Grid updates instantly
3. localStorage reflects changes
4. Modal closes automatically
5. Toast confirms action
6. No console errors
7. Validation works on empty input
8. Multiple renames work sequentially
9. No effect on other projects
10. Blockly data preserved

❌ **Test fails if:**
1. Modal doesn't open
2. Rename button doesn't work
3. Grid doesn't update
4. localStorage has old name
5. Errors appear in console
6. Empty names accepted
7. Other projects affected
8. Modal doesn't close
9. Toast doesn't show
10. Blockly data lost

---

## Notes

- All logs should appear in **Console** (F12)
- Test in **Chrome** or **Edge** for consistency
- Ensure both servers running: http://localhost:3000 & http://localhost:8000
- Use **F5** to refresh page between tests if needed
- Clear console (`console.clear()`) before each major test
