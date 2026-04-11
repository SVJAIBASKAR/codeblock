/**
 * PROJECT PERSISTENCE GUIDE
 * How to Save and Restore Projects in localStorage
 * 
 * When you add blocks to a project and refresh the page,
 * this system automatically saves to localStorage and restores on reload.
 */

// ============================================================================
// 1. INITIALIZE PROJECT MANAGER AND SET CURRENT PROJECT
// ============================================================================

const projectManager = new ProjectManager();

/**
 * Initialize or load project on page load
 */
function initializeProject() {
    console.log('🔄 Initializing project...');
    
    // Check if there's a current project saved
    const currentProjectId = projectManager.getCurrentProject();
    
    if (currentProjectId) {
        // Load existing project
        const project = projectManager.getProject(currentProjectId);
        if (project) {
            console.log(`✓ Loaded project: "${project.name}"`);
            loadBlocksIntoBlockly(project.blocklyXml);
            displayProjectInfo(project);
            return;
        }
    }
    
    // Create new project if none exists
    console.log('No existing project found, creating new one...');
    const newProject = projectManager.createNewProject();
    projectManager.setCurrentProject(newProject.id);
    displayProjectInfo(newProject);
}

/**
 * Display current project information on page
 */
function displayProjectInfo(project) {
    console.log(`
        ╔═════════════════════════════════════════╗
        ║         CURRENT PROJECT INFO             ║
        ╠═════════════════════════════════════════╣
        ║ Project Name: ${project.name.padEnd(24)} ║
        ║ Project ID:   ${project.id.substring(0, 24).padEnd(24)} ║
        ║ Created:      ${new Date(project.created).toLocaleString().padEnd(24).substring(0, 24)} ║
        ║ Modified:     ${new Date(project.modified).toLocaleString().padEnd(24).substring(0, 24)} ║
        ║ Blocks:       ${(projectManager.getAllBlockComments(project.id) || {}).length || 0} comments ║
        ╚═════════════════════════════════════════╝
    `);
    
    // Update UI
    document.getElementById('projectName').textContent = project.name;
    document.getElementById('projectId').textContent = project.id;
    document.getElementById('lastSaved').textContent = new Date(project.modified).toLocaleString();
}


// ============================================================================
// 2. SAVE WHEN BLOCKS ARE MODIFIED
// ============================================================================

/**
 * Save project when Blockly workspace changes
 * Call this whenever blocks are added, removed, or modified
 */
function saveProjectOnChange() {
    const currentProjectId = projectManager.getCurrentProject();
    if (!currentProjectId) {
        console.error('No project selected');
        return;
    }
    
    // Get the Blockly workspace XML
    const blocklyXml = Blockly.Xml.domToText(
        Blockly.Xml.workspaceToDom(workspace)
    );
    
    // Save to localStorage
    const updated = projectManager.saveProject(
        currentProjectId,
        blocklyXml,
        null  // Keep existing description
    );
    
    if (updated) {
        console.log(`✅ Project saved: ${updated.name}`);
        showSaveNotification('Project saved!');
        
        // Update the "Last Saved" timestamp
        document.getElementById('lastSaved').textContent = 
            new Date(updated.modified).toLocaleString();
    }
}

/**
 * Show save notification to user
 */
function showSaveNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'save-notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Auto-remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}


// ============================================================================
// 3. LOAD BLOCKS FROM SAVED PROJECT
// ============================================================================

/**
 * Load blocks from saved XML into Blockly workspace
 */
function loadBlocksIntoBlockly(blocklyXml) {
    if (!blocklyXml || blocklyXml === '<xml></xml>') {
        console.log('📦 No blocks to load');
        return;
    }
    
    try {
        const dom = Blockly.Xml.textToDom(blocklyXml);
        workspace.clear();
        Blockly.Xml.domToWorkspace(dom, workspace);
        console.log('📦 Blocks loaded from project');
    } catch (e) {
        console.error('Error loading blocks:', e);
    }
}

/**
 * Export current blocks as XML for code generation
 */
function getBlocksAsJson() {
    const workspace = Blockly.getMainWorkspace();
    const topBlocks = workspace.getTopBlocks(true);
    
    const blocks = topBlocks.map(block => {
        return {
            type: block.type,
            fields: block.inputList
                .filter(input => input.name)
                .reduce((acc, input) => {
                    if (input.fieldRow) {
                        input.fieldRow.forEach(field => {
                            acc[field.name] = field.getValue();
                        });
                    }
                    return acc;
                }, {}),
            values: {}
        };
    });
    
    return { blocks };
}


// ============================================================================
// 4. INTEGRATE WITH BLOCKLY EVENTS
// ============================================================================

/**
 * Set up automatic saving on Blockly changes
 */
function setupBlocklyAutoSave() {
    if (typeof Blockly === 'undefined') {
        console.warn('Blockly not loaded yet');
        return;
    }
    
    workspace = Blockly.getMainWorkspace();
    
    // Listen to all Blockly workspace changes
    workspace.addChangeListener((event) => {
        // Only save on actual content changes (not UI changes)
        if (event.type === Blockly.Events.BLOCK_CREATE ||
            event.type === Blockly.Events.BLOCK_DELETE ||
            event.type === Blockly.Events.BLOCK_CHANGE ||
            event.type === Blockly.Events.BLOCK_MOVE) {
            
            console.log(`🔄 Block change detected: ${event.type}`);
            
            // Debounce saves - wait 1 second after last change
            clearTimeout(window.saveTimeout);
            window.saveTimeout = setTimeout(() => {
                saveProjectOnChange();
            }, 1000);
        }
    });
    
    console.log('✓ Auto-save enabled');
}


// ============================================================================
// 5. MANUAL SAVE BUTTON
// ============================================================================

/**
 * Manual save button handler
 */
document.addEventListener('DOMContentLoaded', () => {
    // Initialize project on page load
    initializeProject();
    setupBlocklyAutoSave();
    
    // Save button
    const saveBtn = document.getElementById('saveButton');
    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            console.log('💾 Manual save button clicked');
            saveProjectOnChange();
        });
    }
    
    // Rename project button
    const renameBtn = document.getElementById('renameButton');
    if (renameBtn) {
        renameBtn.addEventListener('click', () => {
            const newName = prompt('Enter new project name:');
            if (newName) {
                const currentId = projectManager.getCurrentProject();
                projectManager.renameProject(currentId, newName);
                const updated = projectManager.getProject(currentId);
                displayProjectInfo(updated);
            }
        });
    }
});


// ============================================================================
// 6. GENERATE CODE AND SAVE
// ============================================================================

/**
 * Generate code from current blocks and save
 */
async function generateAndSaveCode() {
    console.log('🔨 Generating code...');
    
    // Get current blocks
    const blocksJson = getBlocksAsJson();
    
    try {
        // Send to backend API
        const response = await fetch('http://localhost:8000/api/generate-code', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(blocksJson)
        });
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }
        
        const result = await response.json();
        
        console.log('✓ Code generated');
        console.log('Generated C Code:');
        console.log(result.c_code);
        
        // Save project (if not already auto-saved)
        saveProjectOnChange();
        
        return result;
    } catch (error) {
        console.error('Error generating code:', error);
        showSaveNotification('Error generating code!');
    }
}


// ============================================================================
// 7. PROJECT LIST AND MANAGEMENT
// ============================================================================

/**
 * Display all saved projects
 */
function showAllProjects() {
    const projects = projectManager.getAllProjects();
    
    console.log('📋 All Saved Projects:');
    console.log('════════════════════════════════════');
    
    projects.forEach((project, index) => {
        const blockCount = (projectManager.getAllBlockComments(project.id) || {}).length;
        console.log(`
  ${index + 1}. ${project.name}
     ID: ${project.id}
     Created: ${new Date(project.created).toLocaleString()}
     Modified: ${new Date(project.modified).toLocaleString()}
     Blocks: ${blockCount}
        `);
    });
    
    console.log('════════════════════════════════════');
}

/**
 * Switch to a different saved project
 */
function switchToProject(projectId) {
    const project = projectManager.getProject(projectId);
    
    if (!project) {
        console.error('Project not found:', projectId);
        return;
    }
    
    console.log(`🔄 Switching to project: "${project.name}"`);
    
    // Save current work before switching
    saveProjectOnChange();
    
    // Load new project
    projectManager.setCurrentProject(projectId);
    loadBlocksIntoBlockly(project.blocklyXml);
    displayProjectInfo(project);
}

/**
 * Create a new project
 */
function createNewProject(name) {
    console.log(`📝 Creating new project: "${name}"`);
    
    // Save current project first
    saveProjectOnChange();
    
    // Create new
    const project = projectManager.createNewProject(name);
    projectManager.setCurrentProject(project.id);
    
    // Clear workspace
    workspace.clear();
    
    displayProjectInfo(project);
    showSaveNotification(`Created project: ${name}`);
    
    return project;
}

/**
 * Delete current project
 */
function deleteCurrentProject() {
    const currentId = projectManager.getCurrentProject();
    const project = projectManager.getProject(currentId);
    
    if (!project) return;
    
    const confirmed = confirm(`Delete project "${project.name}"?`);
    if (confirmed) {
        projectManager.deleteProject(currentId);
        console.log('🗑️ Project deleted');
        
        // Create new empty project
        const newProject = projectManager.createNewProject();
        projectManager.setCurrentProject(newProject.id);
        workspace.clear();
        displayProjectInfo(newProject);
    }
}


// ============================================================================
// 8. EXPORT AND IMPORT
// ============================================================================

/**
 * Export current project as JSON file
 */
function exportCurrentProject() {
    const currentId = projectManager.getCurrentProject();
    projectManager.exportProject(currentId);
    showSaveNotification('Project exported!');
}

/**
 * Import project from JSON file
 */
function importProjectFromFile(file) {
    projectManager.importProject(file).then((imported) => {
        if (imported) {
            console.log(`✓ Project imported: "${imported.name}"`);
            projectManager.setCurrentProject(imported.id);
            loadBlocksIntoBlockly(imported.blocklyXml);
            displayProjectInfo(imported);
            showSaveNotification(`Imported: ${imported.name}`);
        }
    });
}


// ============================================================================
// 9. DEBUG UTILITIES
// ============================================================================

/**
 * View current localStorage contents
 */
function debugShowStorageContents() {
    const data = localStorage.getItem('blockly_arduino_projects');
    if (data) {
        const projects = JSON.parse(data);
        console.log('📊 localStorage Contents:');
        console.log(JSON.stringify(projects, null, 2));
    } else {
        console.log('📊 localStorage is empty');
    }
}

/**
 * Clear all saved data (WARNING!)
 */
function debugClearAllData() {
    if (confirm('⚠️ This will delete ALL saved projects. Continue?')) {
        localStorage.clear();
        console.log('🗑️ All data cleared');
        location.reload();
    }
}


// ============================================================================
// EXAMPLE USAGE IN HTML
// ============================================================================
/*

<html>
<head>
    <title>Blockly Arduino Projects</title>
    <style>
        .save-notification {
            position: fixed;
            top: 20px;
            right: 20px;
            background: #4CAF50;
            color: white;
            padding: 15px 20px;
            border-radius: 4px;
            z-index: 1000;
            animation: slideIn 0.3s ease-out;
        }
        @keyframes slideIn {
            from { transform: translateX(400px); }
            to { transform: translateX(0); }
        }
    </style>
</head>
<body>
    <div id="projectInfo">
        <h2 id="projectName">Loading...</h2>
        <p>ID: <span id="projectId"></span></p>
        <p>Last Saved: <span id="lastSaved"></span></p>
    </div>
    
    <div id="controls">
        <button id="saveButton">💾 Save</button>
        <button id="renameButton">✏️ Rename</button>
        <button onclick="generateAndSaveCode()">🔨 Generate Code</button>
        <button onclick="showAllProjects()">📋 All Projects</button>
        <button onclick="exportCurrentProject()">📤 Export</button>
        <button onclick="debugShowStorageContents()">🐛 Debug Storage</button>
    </div>
    
    <div id="blocklyDiv"></div>
    
    <script src="https://blockly.google.com/blockly_compressed.js"></script>
    <script src="projectManager.js"></script>
    <script src="blockly-project-persistence.js"></script>
</body>
</html>

*/
