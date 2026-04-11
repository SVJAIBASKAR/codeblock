# Integration Checklist for Project Persistence

## What You Need to Do

Your blocks are disappearing on refresh because they're not being saved. Here's exactly how to fix it:

---

## ✅ Step 1: Check Your Files Exist

Make sure these files are in `frontend/`:
- [ ] `projectManager.js` - Manages projects and localStorage
- [ ] `blockly-project-persistence.js` - Auto-save and load logic
- [ ] `projects.html` - Your main page

---

## ✅ Step 2: Add Script Tags to projects.html

In your `projects.html`, find your closing `</body>` tag and add these scripts **before** it:

```html
<!-- Project Manager (handles localStorage) -->
<script src="projectManager.js"></script>

<!-- Persistence Logic (auto-save, load, refresh) -->
<script src="blockly-project-persistence.js"></script>
```

**Example location in HTML:**
```html
    <!-- Your other scripts -->
    <script src="main.js"></script>
    
    <!-- Add these two lines: -->
    <script src="projectManager.js"></script>
    <script src="blockly-project-persistence.js"></script>
</body>
</html>
```

---

## ✅ Step 3: Initialize on Page Load

Find where your Blockly workspace is initialized in `projects.html`. Add this code after it:

```javascript
// Initialize project persistence on page load
document.addEventListener('DOMContentLoaded', () => {
    // Load existing project or create new one
    initializeProject();
    
    // Enable auto-save when blocks change
    setupBlocklyAutoSave();
});
```

Or if you already have a page load event, just add these two lines inside it:
```javascript
initializeProject();
setupBlocklyAutoSave();
```

---

## ✅ Step 4: Add Save Button (Optional but Recommended)

Add a save button to your HTML for manual save:

```html
<button id="saveButton" onclick="saveProjectOnChange()">
    💾 Save Project
</button>
```

---

## ✅ Step 5: Display Project Info (Optional)

To show the current project name and save time, add these elements to your HTML:

```html
<div id="projectInfo">
    <h2 id="projectName">Loading...</h2>
    <p>Last Saved: <span id="lastSaved">Never</span></p>
</div>
```

---

## ✅ Step 6: Test It!

1. **Refresh your browser** at `http://localhost:3000/projects.html` (or your URL)
2. **Add a few blocks** to the Blockly workspace
3. **Click Generate Code** (or wait for auto-save)
4. **Refresh the page with F5**
5. **✓ Your blocks should reappear!**

---

## 🔍 If It's Not Working

Open browser console (F12) and run these commands to debug:

```javascript
// See all saved projects
showAllProjects();

// View localStorage contents
debugShowStorageContents();

// Check current project
projectManager.getCurrentProject();

// Manually save
saveProjectOnChange();
```

If you see errors, check:
- Are both script files loaded? (Check Network tab in F12)
- Is Blockly initialized before calling initializeProject()?
- Are there any JavaScript errors? (Check Console tab in F12)

---

## 🎯 What Happens Now

**Before (without persistence):**
```
Add blocks → Refresh page → Blocks disappear ❌
```

**After (with persistence):**
```
Add blocks → Blocks automatically saved to localStorage
→ Refresh page → Blocks restored ✅
```

---

## 📝 Key Functions You Can Use

```javascript
// Auto-save on changes (called automatically)
saveProjectOnChange();

// Manually load blocks from current project
loadBlocksIntoBlockly(workspace.getBlocksByType('controls_if'));

// Generate code (includes save)
generateAndSaveCode();

// Switch to different project
switchToProject('project-id');

// Create new project
createNewProject('My New Project');

// Download project as JSON file
exportCurrentProject();

// Delete current project
deleteCurrentProject();
```

---

## 🔒 Important Notes

1. **localStorage is browser-specific**: Closing browser or clearing cache might lose data
   - Solution: Use **Export** button to backup important projects
   
2. **Auto-save waits 1 second** after last block change to avoid excessive saves
   - You can manually save anytime with the Save button

3. **5-10MB storage limit** per domain
   - Export and delete old projects if you hit the limit

4. **It's safe to refresh anytime** - your project is always saved!

---

## 📊 File Structure After Integration

```
frontend/
├── projects.html                    ← Your main page (needs script tags + init code)
├── projectManager.js                ← Handles project CRUD & localStorage
├── blockly-project-persistence.js   ← Auto-save & load logic
├── main.js                          ← Your existing scripts
└── PERSISTENCE_GUIDE.html           ← Full documentation
```

---

## ✅ Verification Checklist

After integration, verify:

- [ ] Both script files (`projectManager.js` and `blockly-project-persistence.js`) are loaded
- [ ] `initializeProject()` is called on page load
- [ ] `setupBlocklyAutoSave()` is called after Blockly loads
- [ ] Blocks are visible after page refresh
- [ ] Save button works (if added)
- [ ] Project info displays (if added)
- [ ] Console shows no JavaScript errors (F12)

---

## 🆘 Quick Troubleshooting

| Problem | Solution |
|---------|----------|
| Scripts not loading | Check file paths in script tags |
| Functions undefined | Make sure scripts are in correct order |
| Blocks not saving | Call `saveProjectOnChange()` or check errors in console |
| Blocks not loading on refresh | Call `initializeProject()` on page load |
| Storage full error | Export projects and clear old ones |
| Lost all projects | Check if browser cleared cache; restore from export |

---

## 🎓 Full Example projects.html

See `PERSISTENCE_GUIDE.html` for a complete working example HTML file.

---

**That's it! Your projects are now persistent.** 🎉

Questions? Check `blockly-project-persistence.js` for detailed function documentation.
