// EXACT CODE TO ADD TO YOUR projects.html
// This shows where and what to add

/**
 * FIND THIS LOCATION IN YOUR projects.html:
 * 
 * </head>
 * <body>
 *    ... your HTML content ...
 *    ... your Blockly workspace div ...
 *    
 *    <script src="main.js"></script>          ← Your existing script
 *    <script src="projectManager.js"></script> ← ADD THIS
 *    <script src="blockly-project-persistence.js"></script> ← ADD THIS
 * </body>
 * </html>
 */

/**
 * STEP 1: ADD THESE SCRIPT TAGS (before closing </body>)
 * ======================================================
 */

// Add to your projects.html right after <script src="main.js"></script>:

/*
<script src="projectManager.js"></script>
<script src="blockly-project-persistence.js"></script>
*/


/**
 * STEP 2: ADD THIS INITIALIZATION CODE IN YOUR SCRIPT TAG OR main.js
 * ===================================================================
 */

// Add this code to initialize persistence on page load:

document.addEventListener('DOMContentLoaded', () => {
    // Initialize project persistence (loads existing or creates new)
    initializeProject();
    
    // Enable auto-save when blocks are modified
    setupBlocklyAutoSave();
    
    // You can now add blocks and they will persist on refresh!
});


/**
 * STEP 3 (OPTIONAL): ADD SAVE BUTTON TO HTML
 * ============================================
 */

// Add this button somewhere in your projects.html (e.g., near code generation button):

/*
<button id="saveButton" onclick="saveProjectOnChange()" style="padding: 10px 20px; margin: 10px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;">
    💾 Save Project
</button>
*/


/**
 * STEP 4 (OPTIONAL): ADD PROJECT INFO DISPLAY
 * =============================================
 */

// Add this div to show current project name and last save time:

/*
<div id="projectInfo" style="padding: 15px; background: #f0f0f0; margin: 10px 0; border-radius: 4px;">
    <h2 id="projectName" style="margin: 0 0 10px 0;">Loading project...</h2>
    <p style="margin: 0;">
        Last Saved: <span id="lastSaved" style="font-weight: bold;">Never</span>
    </p>
</div>
*/


/**
 * COMPLETE MINIMAL EXAMPLE
 * ========================
 * 
 * Here's a minimal working projects.html:
 */

/*
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Blockly Arduino Projects</title>
    <script src="https://blockly.google.com/blockly_compressed.js"></script>
    <script src="https://blockly.google.com/blocks_compressed.js"></script>
    <script src="https://blockly.google.com/en.js"></script>
</head>
<body style="margin: 0; padding: 20px;">
    
    <h1>🤖 Blockly Arduino Project</h1>
    
    <!-- Project Info -->
    <div id="projectInfo" style="padding: 15px; background: #f0f0f0; margin: 10px 0; border-radius: 4px;">
        <h2 id="projectName" style="margin: 0 0 10px 0;">Loading project...</h2>
        <p style="margin: 0;">Last Saved: <span id="lastSaved">Never</span></p>
    </div>
    
    <!-- Control Buttons -->
    <div style="margin: 20px 0;">
        <button id="saveButton" onclick="saveProjectOnChange()" style="padding: 10px 20px; margin: 5px; background: #4CAF50; color: white; border: none; border-radius: 4px; cursor: pointer;">
            💾 Save Project
        </button>
        <button onclick="generateAndSaveCode()" style="padding: 10px 20px; margin: 5px; background: #2196F3; color: white; border: none; border-radius: 4px; cursor: pointer;">
            🔨 Generate Code
        </button>
    </div>
    
    <!-- Blockly Workspace -->
    <div id="blocklyDiv" style="width: 100%; height: 600px; border: 1px solid #ddd;"></div>
    
    <!-- XML Definition for blocks (if needed) -->
    <xml id="toolbox" style="display: none;">
        <category name="Logic" colour="#FF6B6B">
            <block type="controls_if"></block>
            <block type="logic_compare"></block>
        </category>
        <category name="Loops" colour="#4ECDC4">
            <block type="controls_repeat_ext"></block>
            <block type="controls_whileUntil"></block>
        </category>
    </xml>
    
    <!-- REQUIRED: Project Manager Script -->
    <script src="projectManager.js"></script>
    
    <!-- REQUIRED: Persistence Script -->
    <script src="blockly-project-persistence.js"></script>
    
    <!-- YOUR EXISTING SCRIPTS -->
    <script src="main.js"></script>
    
    <!-- INITIALIZATION SCRIPT -->
    <script>
        // Initialize Blockly workspace
        let workspace = Blockly.createWorkspace('blocklyDiv', {
            toolbox: document.getElementById('toolbox')
        });
        
        // Initialize project persistence
        document.addEventListener('DOMContentLoaded', () => {
            initializeProject();
            setupBlocklyAutoSave();
        });
    </script>
</body>
</html>
*/


/**
 * TESTING YOUR INTEGRATION
 * ========================
 */

// After adding the code above, test with these steps:

/*
1. Add a few blocks to the Blockly workspace
2. Click "Save Project" or wait for auto-save (happens automatically)
3. Refresh the page (F5 or Ctrl+R)
4. ✓ Your blocks should appear again!

If it doesn't work:
1. Open browser console (F12)
2. Run: showAllProjects()
3. Run: debugShowStorageContents()
4. Look for errors in the console

If you see errors, check:
- Both script files are in the frontend/ folder
- Script paths in HTML are correct (no typos)
- Blockly is initialized before project persistence
- No JavaScript errors in the console (F12)
*/


/**
 * AVAILABLE FUNCTIONS
 * ===================
 * 
 * You can call these from the browser console or from your code:
 */

// Core functions
initializeProject();                    // Load existing project or create new
saveProjectOnChange();                  // Save current blocks to localStorage
setupBlocklyAutoSave();                 // Enable auto-save on block changes
loadBlocksIntoBlockly(xmlString);       // Load blocks from XML string

// Project management
createNewProject(name);                 // Create new blank project
switchToProject(projectId);             // Switch to a different project
deleteCurrentProject();                 // Delete current project
getProject(projectId);                  // Get project by ID

// Code generation
generateAndSaveCode();                  // Generate code and save project

// Import/Export
exportCurrentProject();                 // Download project as JSON file
importProjectFromFile();                // Load project from JSON file

// Debug
showAllProjects();                      // Log all projects to console
debugShowStorageContents();             // Show detailed localStorage contents
debugClearAllData();                    // Clear all saved projects (WARNING!)


/**
 * COMMON INTEGRATION ISSUES
 * ==========================
 */

// Issue 1: "projectManager is not defined"
// Solution: Make sure <script src="projectManager.js"></script> is BEFORE other scripts

// Issue 2: "initializeProject is not defined"
// Solution: Make sure <script src="blockly-project-persistence.js"></script> is included

// Issue 3: Blocks not saving on page load
// Solution: Make sure initializeProject() is called AFTER Blockly is initialized

// Issue 4: Auto-save not working
// Solution: Make sure setupBlocklyAutoSave() is called and Blockly workspace exists

// Issue 5: Script paths not working
// Solution: Make sure script tags have correct relative paths:
//   - If projectManager.js is in same folder: <script src="projectManager.js"></script>
//   - If in different folder: <script src="relative/path/projectManager.js"></script>


/**
 * FILE CHECKLIST
 * ==============
 */

// Make sure you have these files in frontend/:
// ✓ projectManager.js          (handles localStorage & CRUD)
// ✓ blockly-project-persistence.js  (handles auto-save & load)
// ✓ projects.html              (your main page with above modifications)

// Optional but helpful:
// ✓ PERSISTENCE_GUIDE.html     (full visual guide & examples)
// ✓ INTEGRATION_CHECKLIST.md   (step-by-step checklist)
// ✓ INTEGRATION_EXAMPLE.js     (this file!)


/**
 * SUCCESS! 🎉
 * ============
 * 
 * Once integrated, your projects will:
 * 
 * ✅ Auto-save when blocks are added/modified
 * ✅ Load on page refresh
 * ✅ Persist across browser restarts
 * ✅ Support multiple projects
 * ✅ Can be exported/imported
 * 
 * No more lost work!
 */
