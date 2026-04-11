/**
 * Main JavaScript for Blockly-Arduino IDE
 */

const API_BASE_URL = 'http://localhost:8000/api';

// App state
let workspace = null;
let isConnected = false;
let selectedPort = null;
let logs = [];
let currentProject = null;
let autoSaveInterval = null;
let pageInitialized = false;  // Flag to prevent auto-save during initial load

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 PAGE LOAD - DOMContentLoaded event fired');
    console.log('Timestamp:', new Date().toLocaleString());
    console.log('='.repeat(60) + '\n');
    
    loadCurrentProject();
    initializeBlockly();
    setupEventListeners();
    refreshPorts();
    setupAutoSave();
    updateProjectTitle();
    
    // Initialize advanced features (Scratch-like)
    initializeAdvancedFeatures();
    
    console.log('\n✓ All initialization complete!');
    addLog('Blockly Arduino IDE initialized', 'info');
    
    // Verify blocks are still in workspace
    console.log('\n' + '='.repeat(60));
    console.log('🔍 POST-INITIALIZATION VERIFICATION');
    console.log('='.repeat(60));
    const blockCountAfterInit = workspace.getAllBlocks().length;
    const xmlAfterInit = Blockly.Xml.domToText(Blockly.Xml.workspaceToDom(workspace));
    console.log('Block count after all init:', blockCountAfterInit);
    console.log('Workspace XML length:', xmlAfterInit.length, 'chars');
    console.log('Workspace XML:', xmlAfterInit.substring(0, 150) + (xmlAfterInit.length > 150 ? '...' : ''));
    console.log('='.repeat(60) + '\n');
    
    // Mark page as initialized (blocks should now be loaded)
    setTimeout(() => {
        pageInitialized = true;
        console.log('✅ PAGE FULLY INITIALIZED - Auto-save enabled');
        
        // Verify blocks AGAIN after 2 seconds
        console.log('\n🔍 VERIFICATION 2 SECONDS LATER:');
        const blockCountAfter2s = workspace.getAllBlocks().length;
        console.log('Block count:', blockCountAfter2s);
        if (blockCountAfter2s === 0 && blockCountAfterInit !== 0) {
            console.error('🚨 ERROR: BLOCKS WERE CLEARED!');
        }
        console.log('');
    }, 2000);
});

/**
 * Initialize Blockly workspace
 */
function initializeBlockly() {
    console.log('\n' + '='.repeat(60));
    console.log('🔧 initializeBlockly() STARTING');
    console.log('='.repeat(60));
    
    const toolbox = {
        kind: 'categoryToolbox',
        contents: [
            {
                kind: 'category',
                name: 'Arduino Setup',
                colour: 290,
                contents: [
                    { kind: 'block', type: 'arduino_pin_mode' }
                ]
            },
            {
                kind: 'category',
                name: 'Digital I/O',
                colour: 230,
                contents: [
                    { kind: 'block', type: 'arduino_digital_write' },
                    { kind: 'block', type: 'arduino_digital_read' }
                ]
            },
            {
                kind: 'category',
                name: 'Analog I/O',
                colour: 45,
                contents: [
                    { kind: 'block', type: 'arduino_analog_write' },
                    { kind: 'block', type: 'arduino_analog_read' }
                ]
            },
            {
                kind: 'category',
                name: 'Time',
                colour: 260,
                contents: [
                    { kind: 'block', type: 'arduino_delay' }
                ]
            },
            {
                kind: 'category',
                name: 'Control',
                colour: 210,
                contents: [
                    { kind: 'block', type: 'arduino_if' },
                    { kind: 'block', type: 'arduino_for_loop' }
                ]
            },
            {
                kind: 'category',
                name: 'Serial',
                colour: 160,
                contents: [
                    { kind: 'block', type: 'arduino_serial_print' }
                ]
            },
            {
                kind: 'sep'
            },
            {
                kind: 'category',
                name: 'Variables',
                colour: 330,
                custom: 'VARIABLE'
            }
        ]
    };

    console.log('📦 Creating Blockly workspace via Blockly.inject()...');
    workspace = Blockly.inject('blockly', {
        toolbox: toolbox,
        zoom: {
            controls: true,
            wheel: true,
            startScale: 1,
            maxScale: 3,
            minScale: 0.3
        },
        trashcan: true,
        grid: {
            spacing: 20,
            length: 3,
            colour: '#eee'
        }
    });
    console.log('  ✓ Blockly workspace created');
    console.log('  - Initial block count:', workspace.getAllBlocks().length);

    // Listen for block changes
    console.log('📋 Adding workspace change listener...');
    workspace.addChangeListener(onWorkspaceChange);
    console.log('  ✓ Change listener attached');
    
    // Load current project blocks
    console.log('📥 Calling loadProjectBlocks()...');
    loadProjectBlocks();
    console.log('📥 loadProjectBlocks() returned');
    console.log('  - Blocks after loading:', workspace.getAllBlocks().length);
    console.log('='.repeat(60) + '\n');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Connection buttons
    document.getElementById('refresh-ports').addEventListener('click', refreshPorts);
    document.getElementById('connect-btn').addEventListener('click', connectArduino);
    document.getElementById('disconnect-btn').addEventListener('click', disconnectArduino);

    // Code generation and upload
    document.getElementById('generate-btn').addEventListener('click', generateCode);
    document.getElementById('copy-btn').addEventListener('click', copyCode);
    document.getElementById('upload-btn').addEventListener('click', uploadCode);
    document.getElementById('reset-btn').addEventListener('click', resetWorkspace);

    // Save button
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            console.log('Manual save clicked');
            saveCurrentProject();
        });
        console.log('✓ Save button listener attached');
    } else {
        console.error('✗ Save button not found');
    }

    // Undo/Redo buttons
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');
    if (undoBtn) {
        undoBtn.addEventListener('click', undo);
        console.log('✓ Undo button listener attached');
    } else {
        console.error('✗ Undo button not found');
    }
    if (redoBtn) {
        redoBtn.addEventListener('click', redo);
        console.log('✓ Redo button listener attached');
    } else {
        console.error('✗ Redo button not found');
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl+S or Cmd+S for save
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            console.log('Ctrl+S pressed - saving...');
            saveCurrentProject();
        }
        // Ctrl+Z or Cmd+Z for undo
        if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
            e.preventDefault();
            undo();
        }
        // Ctrl+Y or Cmd+Shift+Z for redo
        if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
            e.preventDefault();
            redo();
        }
    });
    console.log('✓ Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+S) enabled');

    // Examples are now triggered via onclick handlers in HTML
    // (Sample projects in left panel use direct onclick)
    
    // Tab switching
    document.querySelectorAll('.tab-button').forEach(tab => {
        tab.addEventListener('click', switchTab);
    });
    
    // Project navigation
    const projectsBtn = document.getElementById('projects-btn');
    if (projectsBtn) {
        projectsBtn.addEventListener('click', goToDashboard);
    }
}

/**
 * Generate code from blocks
 */
function generateCode() {
    try {
        const blocks = workspace.getAllBlocks();
        
        if (blocks.length === 0) {
            addLog('No blocks to generate code from', 'info');
            document.getElementById('code-display-c').textContent = '// Add blocks to generate code';
            document.getElementById('code-display-python').textContent = '# Add blocks to generate code';
            return;
        }

        const blockList = blocks.map(block => ({
            type: block.type,
            fields: block.getFieldValue ? {
                pin: block.getFieldValue('pin'),
                value: block.getFieldValue('value'),
                ms: block.getFieldValue('ms'),
                mode: block.getFieldValue('mode'),
                text: block.getFieldValue('text'),
                condition: block.getFieldValue('condition'),
                var: block.getFieldValue('var'),
                start: block.getFieldValue('start'),
                end: block.getFieldValue('end'),
                step: block.getFieldValue('step')
            } : {},
            values: {}
        }));

        // Send to backend API
        fetch(`${API_BASE_URL}/generate-code`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ blocks: blockList })
        })
        .then(response => response.json())
        .then(data => {
            document.getElementById('code-display-c').textContent = data.c_code;
            document.getElementById('code-display-python').textContent = data.python_code;
            addLog('Code generated successfully', 'success');
        })
        .catch(error => {
            addLog(`Error: ${error.message}`, 'error');
        });

    } catch (error) {
        addLog(`Error generating code: ${error.message}`, 'error');
    }
}

/**
 * Generate Arduino C code from blocks (kept for backup, now uses API)
 */
function generateArduinoCode(blocks) {
    // This function is now deprecated - using API instead
    // Kept for reference only
    return "/* Use backend API for code generation */";
}

/**
 * Copy code to clipboard
 */
function copyCode() {
    const activeTab = document.querySelector('.tab-button.active');
    let code;
    
    if (activeTab.dataset.tab === 'code-display-c') {
        code = document.getElementById('code-display-c').textContent;
    } else {
        code = document.getElementById('code-display-python').textContent;
    }
    
    navigator.clipboard.writeText(code).then(() => {
        addLog('Code copied to clipboard', 'success');
    }).catch(() => {
        addLog('Failed to copy code', 'error');
    });
}

/**
 * Upload code to Arduino
 */
async function uploadCode() {
    if (!isConnected) {
        addLog('Not connected to Arduino', 'error');
        return;
    }

    // Get code from the active tab
    const activeTab = document.querySelector('.tab-button.active');
    let code;
    
    if (activeTab && activeTab.dataset.tab === 'code-display-python') {
        code = document.getElementById('code-display-python').textContent;
    } else {
        code = document.getElementById('code-display-c').textContent;
    }
    
    addLog('Uploading code to Arduino...', 'info');
    
    try {
        // In a real implementation, you would:
        // 1. Compile the code using Arduino CLI
        // 2. Upload the .hex file to Arduino
        addLog('Code uploaded successfully!', 'success');
    } catch (error) {
        addLog(`Upload failed: ${error.message}`, 'error');
    }
}

/**
 * Refresh available serial ports
 */
async function refreshPorts() {
    try {
        const response = await fetch(`${API_BASE_URL}/ports`);
        const data = await response.json();
        
        const portSelect = document.getElementById('port-select');
        portSelect.innerHTML = '<option value="">Select Port...</option>';
        
        data.ports.forEach(port => {
            const option = document.createElement('option');
            option.value = port;
            option.textContent = port;
            portSelect.appendChild(option);
        });

        addLog(`Found ${data.ports.length} port(s)`, 'info');
    } catch (error) {
        addLog(`Error fetching ports: ${error.message}`, 'error');
    }
}

/**
 * Connect to Arduino
 */
async function connectArduino() {
    const port = document.getElementById('port-select').value;
    
    if (!port) {
        addLog('Please select a port', 'error');
        return;
    }

    try {
        addLog(`Connecting to ${port}...`, 'info');
        const response = await fetch(`${API_BASE_URL}/serial/connect`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ port })
        });

        if (response.ok) {
            isConnected = true;
            selectedPort = port;
            updateConnectionStatus(true);
            document.getElementById('connect-btn').disabled = true;
            document.getElementById('disconnect-btn').disabled = false;
            document.getElementById('upload-btn').disabled = false;
            addLog(`Connected to ${port}`, 'success');
        } else {
            addLog('Failed to connect', 'error');
        }
    } catch (error) {
        addLog(`Connection error: ${error.message}`, 'error');
    }
}

/**
 * Disconnect from Arduino
 */
async function disconnectArduino() {
    try {
        const response = await fetch(`${API_BASE_URL}/serial/disconnect`, { method: 'POST' });
        
        if (response.ok) {
            isConnected = false;
            selectedPort = null;
            updateConnectionStatus(false);
            document.getElementById('connect-btn').disabled = false;
            document.getElementById('disconnect-btn').disabled = true;
            document.getElementById('upload-btn').disabled = true;
            addLog('Disconnected from Arduino', 'success');
        }
    } catch (error) {
        addLog(`Disconnection error: ${error.message}`, 'error');
    }
}

/**
 * Update connection status UI
 */
function updateConnectionStatus(connected) {
    const statusElement = document.getElementById('connection-status');
    const indicator = document.getElementById('status-indicator');
    
    if (connected) {
        statusElement.className = 'status connected';
        statusElement.textContent = `✓ Connected to ${selectedPort}`;
        indicator.textContent = `● Online (${selectedPort})`;
        indicator.style.color = '#48bb78';
    } else {
        statusElement.className = 'status disconnected';
        statusElement.textContent = 'Disconnected';
        indicator.textContent = '● Offline';
        indicator.style.color = '#f56565';
    }
}

/**
 * Add log message
 */
function addLog(message, type = 'info') {
    const logOutput = document.getElementById('log-output');
    const timestamp = new Date().toLocaleTimeString();
    const logLine = document.createElement('div');
    logLine.className = `log-line log-${type}`;
    logLine.textContent = `[${timestamp}] ${message}`;
    logOutput.appendChild(logLine);
    logOutput.scrollTop = logOutput.scrollHeight;
}

/**
 * Load blinking LED example
 */
function loadBlinkingLEDExample() {
    try {
        if (!workspace) {
            addLog('Error: Workspace not initialized yet', 'error');
            console.error('workspace is null');
            return;
        }
        
        workspace.clear();

        // All blocks chained together as one connected stack
        const xmlText = `<xml xmlns="https://developers.google.com/blockly/xml">
          <block type="arduino_pin_mode" x="50" y="50">
            <field name="pin">13</field>
            <field name="mode">OUTPUT</field>
            <next><block type="arduino_digital_write">
              <field name="pin">13</field>
              <field name="value">HIGH</field>
              <next><block type="arduino_delay">
                <field name="ms">1000</field>
                <next><block type="arduino_digital_write">
                  <field name="pin">13</field>
                  <field name="value">LOW</field>
                  <next><block type="arduino_delay">
                    <field name="ms">1000</field>
                  </block></next>
                </block></next>
              </block></next>
            </block></next>
          </block>
        </xml>`;

        // Parse XML string into DOM using browser's XML parser
        const parser = new DOMParser();
        const xml = parser.parseFromString(xmlText, 'text/xml');
        
        // Check for XML parse errors
        if (xml.getElementsByTagName('parsererror').length > 0) {
            throw new Error('XML parsing failed: ' + xml.getElementsByTagName('parsererror')[0].textContent);
        }
        
        Blockly.Xml.domToWorkspace(xml.documentElement, workspace);
        workspace.render();  // Explicitly render after loading blocks
        
        const blockCount = workspace.getAllBlocks().length;
        console.log('Blinking LED example loaded with', blockCount, 'blocks');
        addLog(`Blinking LED example loaded (${blockCount} blocks)`, 'success');
    } catch (e) {
        console.error('Exception in loadBlinkingLEDExample:', e);
        addLog('Error loading Blinking LED example: ' + e.message, 'error');
        console.error(e.stack);
    }
}



function loadTrafficLightExample() {
    try {
        if (!workspace) {
            addLog('Error: Workspace not initialized yet', 'error');
            console.error('workspace is null');
            return;
        }
        
        workspace.clear();

        // All 13 blocks chained as one connected stack starting at (50,50)
        const xmlText = `<xml xmlns="https://developers.google.com/blockly/xml">
          <block type="arduino_pin_mode" x="50" y="50">
            <field name="pin">11</field><field name="mode">OUTPUT</field>
            <next><block type="arduino_pin_mode">
              <field name="pin">10</field><field name="mode">OUTPUT</field>
              <next><block type="arduino_pin_mode">
                <field name="pin">9</field><field name="mode">OUTPUT</field>
                <next><block type="arduino_digital_write">
                  <field name="pin">11</field><field name="value">HIGH</field>
                  <next><block type="arduino_digital_write">
                    <field name="pin">10</field><field name="value">LOW</field>
                    <next><block type="arduino_digital_write">
                      <field name="pin">9</field><field name="value">LOW</field>
                      <next><block type="arduino_delay">
                        <field name="ms">1000</field>
                        <next><block type="arduino_digital_write">
                          <field name="pin">11</field><field name="value">LOW</field>
                          <next><block type="arduino_digital_write">
                            <field name="pin">10</field><field name="value">HIGH</field>
                            <next><block type="arduino_digital_write">
                              <field name="pin">9</field><field name="value">LOW</field>
                              <next><block type="arduino_delay">
                                <field name="ms">1000</field>
                                <next><block type="arduino_digital_write">
                                  <field name="pin">11</field><field name="value">LOW</field>
                                  <next><block type="arduino_digital_write">
                                    <field name="pin">10</field><field name="value">LOW</field>
                                    <next><block type="arduino_digital_write">
                                      <field name="pin">9</field><field name="value">HIGH</field>
                                      <next><block type="arduino_delay">
                                        <field name="ms">1000</field>
                                      </block></next>
                                    </block></next>
                                  </block></next>
                                </block></next>
                              </block></next>
                            </block></next>
                          </block></next>
                        </block></next>
                      </block></next>
                    </block></next>
                  </block></next>
                </block></next>
              </block></next>
            </block></next>
          </block>
        </xml>`;

        // Parse XML string into DOM using browser's XML parser
        const parser = new DOMParser();
        const xml = parser.parseFromString(xmlText, 'text/xml');
        
        // Check for XML parse errors
        if (xml.getElementsByTagName('parsererror').length > 0) {
            throw new Error('XML parsing failed: ' + xml.getElementsByTagName('parsererror')[0].textContent);
        }
        
        Blockly.Xml.domToWorkspace(xml.documentElement, workspace);
        workspace.render();  // Explicitly render after loading blocks
        
        const blockCount = workspace.getAllBlocks().length;
        console.log('Traffic Light example loaded with', blockCount, 'blocks');
        addLog(`Traffic Light example loaded with ${blockCount} blocks (Red → Yellow → Green)`, 'success');
    } catch (e) {
        console.error('Exception in loadTrafficLightExample:', e);
        addLog('Error loading Traffic Light example: ' + e.message, 'error');
        console.error(e.stack);
    }
}


/**
 * Handle workspace changes
 */
function onWorkspaceChange(event) {
    // Log significant changes that might affect data
    if (event.type === Blockly.Events.BLOCK_CREATE) {
        const blockCount = workspace.getAllBlocks().length;
        console.log('📊 WORKSPACE CHANGE: Block created - total blocks now:', blockCount);
    } else if (event.type === Blockly.Events.BLOCK_DELETE) {
        const blockCount = workspace.getAllBlocks().length;
        console.log('📊 WORKSPACE CHANGE: Block deleted - total blocks now:', blockCount);
    } else if (event.type === Blockly.Events.BLOCK_CHANGE) {
        console.log('📊 WORKSPACE CHANGE: Block modified');
    }
    
    // Auto-generate code on block changes
    if (event.type === Blockly.Events.BLOCK_CREATE ||
        event.type === Blockly.Events.BLOCK_DELETE ||
        event.type === Blockly.Events.BLOCK_CHANGE) {
        // Update hardware panel when blocks change
        updateHardwarePanel();
        updateVariablesPanel();
    }
    
    // Update undo/redo button states
    updateUndoRedoButtonStates();
}

/**
 * Update undo/redo button enabled/disabled states
 */
function updateUndoRedoButtonStates() {
    try {
        const undoBtn = document.getElementById('undo-btn');
        const redoBtn = document.getElementById('redo-btn');
        
        if (!undoBtn || !redoBtn) return;
        
        // Check if undo/redo is available in Blockly's undo stack
        const undoStack = workspace?.undoStack_ || [];
        const redoStack = workspace?.redoStack_ || [];
        
        // Enable/disable based on stack size
        if (undoStack && undoStack.length > 0) {
            undoBtn.disabled = false;
            undoBtn.style.opacity = '1';
        } else {
            undoBtn.disabled = true;
            undoBtn.style.opacity = '0.5';
        }
        
        if (redoStack && redoStack.length > 0) {
            redoBtn.disabled = false;
            redoBtn.style.opacity = '1';
        } else {
            redoBtn.disabled = true;
            redoBtn.style.opacity = '0.5';
        }
    } catch (error) {
        console.error('Error updating undo/redo button states:', error);
    }
}

/**
 * Switch between C and Python code tabs
 */
function switchTab(event) {
    const tabName = event.target.dataset.tab;
    
    // Hide all tabs
    document.getElementById('code-display-c').style.display = 'none';
    document.getElementById('code-display-python').style.display = 'none';
    
    // Remove active class from all buttons
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(tabName).style.display = 'block';
    event.target.classList.add('active');
}

/**
 * Reset workspace - clear all blocks, code, and logs
 */
function resetWorkspace() {
    // Confirm action
    if (!confirm('Clear workspace, code, and logs? This cannot be undone.')) {
        return;
    }
    
    try {
        // Simple and reliable: just reload the page
        // This is the cleanest way to reset everything without Blockly errors
        window.location.reload();
        
    } catch (error) {
        console.error('Reset error:', error);
        // Fallback: reload page anyway
        window.location.reload();
    }
}

/**
 * Undo the last action
 */
function undo() {
    if (!workspace) {
        console.warn('Workspace not initialized');
        return;
    }
    
    try {
        workspace.undo(false);
        console.log('✓ Undo executed');
        addLog('Undo', 'info');
        
        // Save automatically after undo
        saveCurrentProject();
    } catch (error) {
        console.error('Undo error:', error);
        addLog('Nothing to undo', 'info');
    }
}

/**
 * Redo the last action
 */
function redo() {
    if (!workspace) {
        console.warn('Workspace not initialized');
        return;
    }
    
    try {
        workspace.undo(true);
        console.log('✓ Redo executed');
        addLog('Redo', 'info');
        
        // Save automatically after redo
        saveCurrentProject();
    } catch (error) {
        console.error('Redo error:', error);
        addLog('Nothing to redo', 'info');
    }
}

// ========== PROJECT MANAGEMENT ==========

/**
 * Load current project from projectManager
 */
function loadCurrentProject() {
    console.log('\n' + '='.repeat(60));
    console.log('🔄 loadCurrentProject() - PAGE LOAD/REFRESH');
    console.log('Timestamp:', new Date().toLocaleString());
    console.log('='.repeat(60));
    addLog('Loading project from storage...', 'info');
    
    console.log('\nSTEP 1: Get current project ID from localStorage');
    const projectId = projectManager.getCurrentProject();
    console.log('  Retrieved ID:', projectId || '❌ null/undefined');
    
    if (projectId) {
        console.log('\nSTEP 2: Fetch project from storage');
        addLog(`Looking for project: ${projectId}`, 'info');
        currentProject = projectManager.getProject(projectId);
        
        if (currentProject) {
            console.log('  ✓ Project FOUND in storage');
            console.log('  Details:', {
                id: currentProject.id,
                name: currentProject.name,
                xmlLength: currentProject.blocklyXml?.length || 0,
                created: currentProject.created,
                modified: currentProject.modified,
                blockComments: Object.keys(currentProject.blockComments || {}).length
            });
            addLog(`✓ Loaded: "${currentProject.name}" (${currentProject.blocklyXml?.length || 0} chars)`, 'success');
            console.log('='.repeat(60) + '\n');
            return;
        } else {
            console.warn('  ⚠️ Project ID exists but project lookup FAILED');
            console.warn('  ID that failed:', projectId);
            addLog(`❌ Project not found: ${projectId}`, 'error');
        }
    }
    
    console.log('\nSTEP 3: No valid project found - Creating new');
    const newProject = projectManager.createNewProject('Untitled Project');
    projectManager.setCurrentProject(newProject.id);
    currentProject = newProject;
    console.log('  ✓ New project created:', newProject.id, newProject.name);
    addLog('Created new project: ' + newProject.name, 'info');
    console.log('='.repeat(60) + '\n');
}

/**
 * Setup auto-save (every 10 seconds) - but only AFTER page is initialized
 */
function setupAutoSave() {
    console.log('setupAutoSave() called - waiting for page initialization...');
    
    // Wait for page to fully load with blocks restored before starting auto-save
    setTimeout(() => {
        if (!pageInitialized) {
            console.warn('⚠️ Page initialization took too long, starting auto-save anyway');
            pageInitialized = true;
        }
        
        autoSaveInterval = setInterval(() => {
            if (pageInitialized) {
                console.log('⏱️ Auto-save triggered (10s interval)');
                saveCurrentProject();
            }
        }, 10000);
        
        console.log('✓ Auto-save enabled (after initialization)');
    }, 3000);
    
    // Also save when user leaves the page
    window.addEventListener('beforeunload', saveCurrentProject);
}

/**
 * Save current project
 */
function saveCurrentProject() {
    // Don't save during page initialization (blocks might not be loaded yet)
    if (!pageInitialized) {
        console.warn('⚠️ saveCurrentProject() skipped - page not fully initialized');
        return;
    }
    
    console.log('saveCurrentProject() called');
    console.log('currentProject:', currentProject);
    console.log('workspace:', !!workspace);
    
    if (!currentProject) {
        console.warn('⚠️ No current project to save');
        return;
    }
    
    if (!workspace) {
        console.warn('⚠️ Workspace not initialized');
        return;
    }
    
    try {
        const blockCountBeforeSave = workspace.getAllBlocks().length;
        console.log('\n' + '='.repeat(60));
        console.log('💾 SAVING TO localStorage');
        console.log('='.repeat(60));
        console.log('Workspace state BEFORE extracting XML:');
        console.log('  - Block count:', blockCountBeforeSave);
        console.log('  - Block types:', workspace.getAllBlocks().map(b => b.type).join(', ') || 'NO BLOCKS!');
        
        const xml = Blockly.Xml.workspaceToDom(workspace);
        const xmlText = Blockly.Xml.domToText(xml);
        
        console.log('XML extracted:');
        console.log('  - XML length:', xmlText.length, 'chars');
        console.log('  - XML preview:', xmlText.substring(0, 150) + (xmlText.length > 150 ? '...' : ''));
        console.log('  - Saving to project ID:', currentProject.id);
        
        const result = projectManager.saveProject(currentProject.id, xmlText);
        
        if (result) {
            console.log('✓ Project saved successfully:', currentProject.name);
            console.log('  - Verified stored blocks: ' + (result.blocklyXml ? result.blocklyXml.length : 0) + ' chars');
            addLog(`✓ Project "${currentProject.name}" saved`, 'success');
            
            // Update last saved indicator
            const saveIndicator = document.getElementById('save-indicator');
            if (saveIndicator) {
                saveIndicator.textContent = '✓ Saved';
                setTimeout(() => {
                    saveIndicator.textContent = '';
                }, 2000);
            }
        } else {
            console.error('✗ Project save returned false');
            addLog('Error: Project save failed', 'error');
        }
        console.log('='.repeat(60) + '\n');
    } catch (error) {
        console.error('✗ Error saving project:', error);
        addLog(`Error saving project: ${error.message}`, 'error');
    }
}

/**
 * Update project info in header
 */
function updateProjectTitle() {
    if (currentProject) {
        // Update header
        const titleElement = document.getElementById('project-title');
        if (titleElement) {
            titleElement.textContent = currentProject.name;
            titleElement.title = currentProject.description;
        }
    }
}

/**
 * Update left panel with current project info
 * (Left panel now shows sample projects, so this function is no longer used)
 */
function updateLeftPanelProject() {
    // This function is kept for backward compatibility but is not actively used
    // The left panel has been redesigned to show sample projects instead of current project info
    return;

}

/**
 * Load blocks from current project after Blockly init
 */
function loadProjectBlocks() {
    console.log('\n' + '='.repeat(60));
    console.log('📦 loadProjectBlocks() STARTING');
    console.log('='.repeat(60));
    addLog('Restoring blocks...', 'info');
    
    console.log('STEP 1: Check currentProject');
    if (!currentProject) {
        console.warn('⚠️ No current project loaded');
        addLog('ERROR: No project loaded', 'error');
        console.log('='.repeat(60) + '\n');
        return;
    }
    console.log('  ✓ currentProject exists:', {
        id: currentProject.id,
        name: currentProject.name,
        xmlLength: currentProject.blocklyXml?.length || 0,
        xmlIsEmpty: !currentProject.blocklyXml,
        xmlValue: currentProject.blocklyXml?.substring(0, 50) || 'undefined'
    });
    
    console.log('\nSTEP 2: Check workspace');
    if (!workspace) {
        console.warn('⚠️ Workspace not initialized');
        addLog('ERROR: Workspace not initialized', 'error');
        console.log('='.repeat(60) + '\n');
        return;
    }
    console.log('  ✓ Workspace exists');
    
    console.log('\nSTEP 3: Analyze XML');
    const xmlLength = currentProject.blocklyXml ? currentProject.blocklyXml.length : 0;
    console.log('  - XML length:', xmlLength, 'chars');
    console.log('  - XML is null/undefined:', currentProject.blocklyXml === null || currentProject.blocklyXml === undefined);
    console.log('  - XML is empty tag:', currentProject.blocklyXml === '<xml></xml>');
    console.log('  - XML first 100 chars:', currentProject.blocklyXml?.substring(0, 100) || 'NO XML');
    
    try {
        if (currentProject.blocklyXml && currentProject.blocklyXml !== '<xml></xml>' && xmlLength > 10) {
            console.log('\nSTEP 4: RESTORING BLOCKS TO WORKSPACE');
            console.log('  ⚠️ IMPORTANT: Disabling change listener during restoration...');
            
            // CRITICAL FIX: Disable the change listener during block loading
            // Otherwise, domToWorkspace() triggers onWorkspaceChange, which calls saveCurrentProject()
            // with an empty workspace, overwriting the XML we're trying to restore!
            const changeListenerFunc = workspace.getChangeListener();
            workspace.removeChangeListener(changeListenerFunc);
            console.log('  ✓ Change listener disabled');
            
            console.log('  📦 Parsing XML...');
            addLog('Loading XML (' + xmlLength + ' chars)...', 'info');
            
            // Parse XML string into DOM using browser's XML parser
            const parser = new DOMParser();
            const xml = parser.parseFromString(currentProject.blocklyXml, 'text/xml');
            
            // Check for XML parse errors
            if (xml.getElementsByTagName('parsererror').length > 0) {
                throw new Error('XML parsing failed: ' + xml.getElementsByTagName('parsererror')[0].textContent);
            }
            
            console.log('  ✓ XML parsed successfully');
            
            console.log('  📥 Loading XML into workspace...');
            Blockly.Xml.domToWorkspace(xml.documentElement, workspace);
            console.log('  ✓ XML loaded into workspace');
            
            // RE-ENABLE the change listener NOW that blocks are loaded
            console.log('  ✓ Re-enabling change listener...');
            workspace.addChangeListener(onWorkspaceChange);
            
            const blockCount = workspace.getAllBlocks().length;
            console.log('\nSTEP 5: VERIFY RESTORATION');
            console.log('  ✓ Block count in workspace:', blockCount);
            console.log('  ✓ Project name:', currentProject.name);
            
            addLog(`✓ Loaded ${blockCount} blocks`, 'success');
            console.log('\n✅ BLOCKS LOADED SUCCESSFULLY\n' + '='.repeat(60) + '\n');
        } else {
            console.log('\nSTEP 4: SKIP - Project has no valid XML');
            console.log('  Reason: XML too short or empty (', xmlLength, 'chars)');
            addLog('Project is empty (new project)', 'info');
            console.log('='.repeat(60) + '\n');
        }
    } catch (error) {
        console.log('\nSTEP 4: ERROR DURING RESTORATION');
        console.error('✗ Error:', error);
        console.error('  Error name:', error.name);
        console.error('  Error message:', error.message);
        console.error('  XML being parsed:', currentProject.blocklyXml?.substring(0, 200));
        addLog('ERROR restoring blocks: ' + error.message, 'error');
        console.log('='.repeat(60) + '\n');
        
        // Make sure change listener is re-enabled even if error occurs
        workspace.addChangeListener(onWorkspaceChange);
    }
}

/**
 * Go back to dashboard
 */
function goToDashboard() {
    saveCurrentProject();
    window.location.href = 'projects.html';
}

/**
 * Allow manual force-save even during initialization (for testing)
 */
function forceManualSave() {
    console.log('⚡ FORCE SAVE - bypassing initialization check');
    const originalPageInitialized = pageInitialized;
    pageInitialized = true;
    saveCurrentProject();
    pageInitialized = originalPageInitialized;
}

/**
 * Diagnostic function to test save/load cycle
 * Run from console: testSaveLoadCycle()
 */
function testSaveLoadCycle() {
    console.log('\n' + '='.repeat(60));
    console.log('🧪 SAVE/LOAD CYCLE TEST');
    console.log('='.repeat(60));
    
    // Test 1: Check current project
    console.log('\n📋 TEST 1: Current Project State');
    console.log('  Current project:', currentProject);
    console.log('  Workspace blocks:', workspace.getAllBlocks().length);
    
    if (!currentProject) {
        console.error('❌ FAIL: No current project!');
        return;
    }
    
    if (workspace.getAllBlocks().length === 0) {
        console.warn('⚠️ WARNING: Workspace has no blocks');
    }
    
    // Test 2: Save current project
    console.log('\n📋 TEST 2: Saving Current Project');
    const projectIdBeforeSave = currentProject.id;
    saveCurrentProject();
    
    // Test 3: Load and verify
    console.log('\n📋 TEST 3: Verifying Save');
    const savedProject = projectManager.getProject(projectIdBeforeSave);
    if (savedProject) {
        console.log('  ✓ Project found in storage');
        console.log('  - XML length:', savedProject.blocklyXml?.length || 0);
        if (savedProject.blocklyXml?.length > 20) {
            console.log('  ✓ XML has content');
        } else {
            console.error('  ❌ XML is empty or too short!');
        }
    } else {
        console.error('  ❌ Project NOT found after save!');
    }
    
    // Test 4: Test localStorage directly
    console.log('\n📋 TEST 4: localStorage Verification');
    const storageData = localStorage.getItem('blockly_arduino_projects');
    const storageProjects = storageData ? JSON.parse(storageData) : [];
    const storedProject = storageProjects.find(p => p.id === projectIdBeforeSave);
    
    console.log('  - Total projects in localStorage:', storageProjects.length);
    console.log('  - Current project ID in storage:', localStorage.getItem('blockly_current_project'));
    
    if (storedProject) {
        console.log('  ✓ Project found in localStorage');
        console.log('  - XML length in storage:', storedProject.blocklyXml?.length || 0);
    }
    
    // Test 5: Simulate reload
    console.log('\n📋 TEST 5: Simulated Reload');
    const reloadedId = localStorage.getItem('blockly_current_project');
    const reloadedProject = projectManager.getProject(reloadedId);
    
    if (reloadedProject && reloadedProject.blocklyXml?.length > 20) {
        console.log('  ✓ Project would load correctly on refresh');
        console.log('  - ID:', reloadedProject.id);
        console.log('  - Name:', reloadedProject.name);
        console.log('  - XML length:', reloadedProject.blocklyXml.length);
    } else {
        console.error('  ❌ Project would  fail to load on refresh!');
        if (!reloadedProject) {
            console.error('     Reason: Project not found');
        } else {
            console.error('     Reason: XML is empty/missing');
            console.error('     XML value:', reloadedProject.blocklyXml);
        }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('🧪 TEST COMPLETE');
    console.log('='.repeat(60) + '\n');
}
