/**
 * Advanced Features for dsinventek Blockly Arduino IDE
 * Includes: Tutorials, Block Search, Comments, Hardware Panel, Variables Panel, Undo/Redo, Exports
 */

// ========== UNDO/REDO ==========

/**
 * Setup Undo/Redo functionality
 */
function setupUndoRedo() {
    // Blockly has built-in undo/redo - just connect buttons
    document.getElementById('undo-btn').addEventListener('click', () => {
        workspace.undo(false);
        addLog('Action undone', 'info');
    });

    document.getElementById('redo-btn').addEventListener('click', () => {
        workspace.undo(true);
        addLog('Action redone', 'info');
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'z') {
            e.preventDefault();
            workspace.undo(false);
        }
        if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && e.key === 'z')) {
            e.preventDefault();
            workspace.undo(true);
        }
    });
}

// ========== INTERACTIVE TUTORIAL SYSTEM ==========

const tutorials = [
    {
        title: '👋 Welcome to dsinventek!',
        steps: [
            'Welcome to the dsinventek Blockly Arduino IDE! This is an interactive tutorial.',
            'Click "Next →" to learn how to use this platform for Arduino programming.'
        ]
    },
    {
        title: '➕ Create Your First Project',
        steps: [
            'Click the "📁 Projects" button to go to your projects dashboard.',
            'Click "➕ New Project" to create a new project.',
            'Give your project a name and click "Create".'
        ]
    },
    {
        title: '🎨 Drag Blocks to Code',
        steps: [
            'Look at the left panel - these are your block categories.',
            'Click a category to see available blocks.',
            'Drag a block into the white workspace in the middle.',
            'Connect blocks together by dragging them to fit together.'
        ]
    },
    {
        title: '💻 Generate Code',
        steps: [
            'After creating your block sequence, click "Generate Code" button.',
            'See the generated C code for Arduino on the right panel.',
            'Switch to "Python" tab to see Python code for simulation.',
            'This is the code that runs on your Arduino!'
        ]
    },
    {
        title: '🚀 Use Block Search',
        steps: [
            'Browse all blocks in the left panel under "Components".',
            'Type what you\'re looking for (e.g., "LED", "delay", "sensor").',
            'Click a result to add that block to your workspace.',
            'This saves you time finding the right blocks!'
        ]
    },
    {
        title: '💾 Auto-Save Feature',
        steps: [
            'Your project automatically saved every 10 seconds.',
            'You can see "✓ Saved" indicator in the header when saving.',
            'Go to "📊 Dashboard" anytime to see all your projects.',
            'Your work is always safe!'
        ]
    },
    {
        title: '📤 Export Your Code',
        steps: [
            'After generating code, click "📥 Export .ino" to download Arduino file.',
            'Or click "🐍 Export .py" for Python file.',
            'These are ready to use in your projects!',
            'Use these files to upload to real Arduino boards.'
        ]
    },
    {
        title: '🎓 Next Steps',
        steps: [
            'Start by creating a new project from the dashboard.',
            'Drag blocks from the left panel to build your circuit logic.',
            'Drag and drop blocks from the left panel to build your circuit.',
            'Build your own amazing projects! 🎉'
        ]
    }
];

let currentTutorialIndex = 0;

/**
 * Start tutorial
 */
function startTutorial() {
    const overlay = document.getElementById('tutorial-overlay');
    overlay.style.display = 'flex';
    showTutorialStep(0);
}

/**
 * Show tutorial step
 */
function showTutorialStep(index) {
    if (index < 0 || index >= tutorials.length) return;

    currentTutorialIndex = index;
    const tutorial = tutorials[index];
    const content = document.getElementById('tutorial-content');
    const nextBtn = document.getElementById('tutorial-next-btn');
    const prevBtn = document.getElementById('tutorial-prev-btn');
    const progress = document.getElementById('tutorial-progress');

    // Update title and content
    document.getElementById('tutorial-title').textContent = tutorial.title;

    if (Array.isArray(tutorial.steps)) {
        content.innerHTML = tutorial.steps.map(step => 
            `<p style="margin: 10px 0; color: #555;">✓ ${step}</p>`
        ).join('');
    } else {
        content.innerHTML = `<p>${tutorial.steps}</p>`;
    }

    // Update buttons
    prevBtn.disabled = index === 0;
    nextBtn.textContent = index === tutorials.length - 1 ? '✓ Done!' : 'Next →';

    // Update progress dots
    progress.innerHTML = Array.from({ length: tutorials.length }, (_, i) =>
        `<div class="tutorial-dot ${i === index ? 'active' : ''}" onclick="showTutorialStep(${i})"></div>`
    ).join('');

    // Setup button handlers
    prevBtn.onclick = () => showTutorialStep(index - 1);
    if (index === tutorials.length - 1) {
        nextBtn.onclick = closeTutorial;
    } else {
        nextBtn.onclick = () => showTutorialStep(index + 1);
    }
}

/**
 * Close tutorial
 */
function closeTutorial() {
    document.getElementById('tutorial-overlay').style.display = 'none';
    currentTutorialIndex = 0;
}

// ========== HARDWARE COMPONENTS PANEL ==========

/**
 * Update hardware panel with used pins
 */
function updateHardwarePanel() {
    const blocks = workspace.getAllBlocks();
    const usedPins = new Set();

    // Extract pins from blocks
    blocks.forEach(block => {
        if (block.getFieldValue) {
            const pin = block.getFieldValue('pin');
            if (pin) usedPins.add(pin);
        }
    });

    // Update UI
    const hardwarePanel = document.getElementById('hardware-panel');
    if (usedPins.size === 0) {
        hardwarePanel.innerHTML = '<div style="font-size: 12px; color: #999;">No pins in use yet</div>';
        return;
    }

    hardwarePanel.innerHTML = Array.from(usedPins).map(pin => `
        <div class="hardware-item">
            <span>
                <span class="pin-status active"></span>
                Pin <strong>${pin}</strong>
            </span>
            <button class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" onclick="removePinUsage('${pin}')">
                Remove
            </button>
        </div>
    `).join('');
}

/**
 * Remove pin usage (placeholder)
 */
function removePinUsage(pin) {
    addLog(`Cleared pin ${pin}`, 'info');
    updateHardwarePanel();
}

// ========== VARIABLES & DATA PANEL ==========

/**
 * Update variables panel
 */
function updateVariablesPanel() {
    // Get variables from Blockly
    const variables = workspace.getVariableMap().getAllVariables();
    const varsPanel = document.getElementById('variables-panel');

    if (!variables || variables.length === 0) {
        varsPanel.innerHTML = '<div style="font-size: 12px; color: #999;">No variables yet</div>';
        return;
    }

    varsPanel.innerHTML = variables.map(variable => `
        <div class="variable-item">
            <span>
                <strong>${variable.name}</strong>
                <span style="color: #999; font-size: 11px;"> (${variable.type})</span>
            </span>
            <button class="btn-secondary" style="padding: 4px 8px; font-size: 11px;" 
                    onclick="deleteVariable('${variable.id}')">
                Delete
            </button>
        </div>
    `).join('');
}

/**
 * Delete variable
 */
function deleteVariable(varId) {
    workspace.deleteVariable(varId);
    updateVariablesPanel();
    addLog('Variable deleted', 'info');
}

// ========== AUTO CODE COMMENTS ==========

/**
 * Generate code with comments
 */
function generateCodeWithComments() {
    console.log('generateCodeWithComments() called');
    console.log('Opening comments sidebar...');
    openCommentsSidebar();
    
    const blocks = workspace.getAllBlocks();
    console.log('Total blocks found:', blocks.length);
    
    const comments = [];
    const currentProjectId = projectManager.getCurrentProject();
    console.log('Current project ID:', currentProjectId);

    blocks.forEach((block, index) => {
        let autoComment = '';
        
        switch (block.type) {
            case 'arduino_pin_mode':
                const mode = block.getFieldValue('mode');
                const pin = block.getFieldValue('pin');
                autoComment = `Configure pin ${pin} as ${mode}`;
                break;
            case 'arduino_digital_write':
                const pin2 = block.getFieldValue('pin');
                const val = block.getFieldValue('value');
                autoComment = `Set pin ${pin2} to ${val} (LED ON/OFF)`;
                break;
            case 'arduino_delay':
                const ms = block.getFieldValue('ms');
                autoComment = `Wait for ${ms} milliseconds (${ms / 1000} seconds)`;
                break;
            case 'arduino_serial_print':
                const text = block.getFieldValue('text');
                autoComment = `Print to serial: "${text}"`;
                break;
            default:
                autoComment = `${block.type.replace('arduino_', '').replace(/_/g, ' ')}`;
        }

        if (autoComment) {
            const userComment = currentProjectId ? projectManager.getBlockComment(currentProjectId, index) : '';
            
            comments.push({
                block: block.type,
                autoComment: autoComment,
                userComment: userComment,
                index: index
            });
            console.log(`Block ${index} (${block.type}):`, autoComment);
        }
    });

    console.log('Calling displayComments with', comments.length, 'comments');
    displayComments(comments);
}

/**
 * Display comments in sidebar with both auto and manual comments
 */
function displayComments(comments) {
    const commentsList = document.getElementById('comments-list');
    const currentProjectId = projectManager.getCurrentProject();
    
    console.log('displayComments called with', comments.length, 'blocks');
    console.log('Current project ID:', currentProjectId);
    
    if (comments.length === 0) {
        commentsList.innerHTML = '<div style="color: #999; padding: 20px; text-align: center;">No blocks to document</div>';
        return;
    }

    let html = '';
    comments.forEach((c, i) => {
        html += `
        <div class="comment-item">
            <div class="comment-label">📍 Block ${i + 1}: ${c.block.replace('arduino_', '').replace(/_/g, ' ').toUpperCase()}</div>
            
            <!-- Auto-Generated Comment -->
            <div style="margin-bottom: 12px;">
                <div style="font-size: 11px; color: #999; font-weight: 600; margin-bottom: 5px;">📖 What it does:</div>
                <div class="comment-auto" style="background: #f5f5f5; padding: 8px; border-radius: 4px; font-size: 12px; color: #666; border-left: 3px solid #667eea;">
                    ${c.autoComment}
                </div>
            </div>
            
            <!-- User Manual Comment -->
            <div>
                <div style="font-size: 11px; color: #999; font-weight: 600; margin-bottom: 5px;">✍️ Your notes:</div>
                <textarea 
                    id="comment-input-${i}" 
                    class="user-comment-input" 
                    placeholder="Add your notes here... (Why does this matter? What does it control? etc.)"
                    style="width: 100%; min-height: 60px; padding: 8px; border: 1px solid #ddd; border-radius: 4px; font-size: 12px; font-family: inherit; resize: vertical; box-sizing: border-box;"
                >${c.userComment || ''}</textarea>
                <button id="save-btn-${i}" class="save-comment-btn" style="margin-top: 5px; padding: 6px 12px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 11px; font-weight: 600; width: 100%;">
                    💾 Save Note
                </button>
            </div>
        </div>
        `;
    });

    commentsList.innerHTML = html;
    
    // Attach click handlers after HTML is inserted
    comments.forEach((c, i) => {
        const btn = document.getElementById(`save-btn-${i}`);
        if (btn) {
            btn.addEventListener('click', () => {
                saveBlockComment(c.index, currentProjectId);
            });
        }
    });
    
    // Add CSS for comment items
    if (!document.getElementById('comment-styles')) {
        const style = document.createElement('style');
        style.id = 'comment-styles';
        style.textContent = `
            .comment-item {
                padding: 15px;
                border-bottom: 1px solid #eee;
                background: white;
                border-radius: 0;
            }
            .comment-item:hover {
                background: #fafafa;
            }
            .comment-label {
                font-weight: 700;
                color: #333;
                margin-bottom: 10px;
                font-size: 13px;
            }
            .comment-auto {
                line-height: 1.4;
            }
            .user-comment-input {
                display: block;
                box-sizing: border-box;
            }
            .user-comment-input:focus {
                outline: none;
                border-color: #667eea !important;
                box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1) !important;
            }
            .save-comment-btn:hover {
                background: #5568d3 !important;
                transform: translateY(-1px);
            }
            .save-comment-btn:active {
                transform: translateY(0);
            }
        `;
        document.head.appendChild(style);
    }
}

/**
 * Save user comment for a specific block
 */
function saveBlockComment(blockIndex, projectId) {
    console.log('saveBlockComment() called for block:', blockIndex, 'project:', projectId);
    
    // Validation: Check projectId
    if (!projectId) {
        console.error('✗ No project ID provided');
        addLog('Error: No project selected', 'error');
        return;
    }
    
    // Try both ID patterns to be safe
    let textarea = document.getElementById(`comment-input-${blockIndex}`);
    if (!textarea) {
        textarea = document.getElementById(`comment-${blockIndex}`);
    }
    
    if (!textarea) {
        console.error('✗ Comment textarea not found for block index:', blockIndex);
        console.error('  Tried IDs: comment-input-' + blockIndex + ' and comment-' + blockIndex);
        addLog('Error: Could not find comment field', 'error');
        return;
    }
    
    const userComment = textarea.value.trim();
    console.log('User comment text:', userComment.substring(0, 50) + (userComment.length > 50 ? '...' : ''));
    
    try {
        const result = projectManager.saveBlockComment(projectId, blockIndex, userComment);
        
        if (result) {
            console.log('✓ Block comment saved successfully');
            addLog(`✓ Note saved for block ${blockIndex + 1}`, 'success');
            
            // Visual feedback - green border
            textarea.style.borderColor = '#4CAF50';
            textarea.style.borderWidth = '2px';
            
            setTimeout(() => {
                textarea.style.borderColor = '#ddd';
                textarea.style.borderWidth = '1px';
            }, 1500);
        } else {
            console.error('✗ projectManager.saveBlockComment() returned false');
            addLog('Error: Failed to save note', 'error');
        }
    } catch (error) {
        console.error('✗ Exception in saveBlockComment:', error);
        addLog('Error: Exception saving note - ' + error.message, 'error');
    }
}

/**
 * Open comments sidebar
 */
function openCommentsSidebar() {
    const sidebar = document.getElementById('comments-sidebar');
    if (sidebar) {
        sidebar.style.display = 'flex';
        console.log('Comments sidebar opened');
    } else {
        console.error('Comments sidebar element not found');
    }
}

/**
 * Close comments sidebar
 */
function closeCommentsSidebar() {
    document.getElementById('comments-sidebar').style.display = 'none';
}

// ========== EXPORT TO FILES ==========

/**
 * Export to Arduino .ino file
 */
function exportToArduinoFile() {
    const code = document.getElementById('code-display-c').textContent;
    const projectName = currentProject ? currentProject.name.replace(/\s+/g, '_') : 'arduino_project';

    const header = `// ${projectName} - Generated by dsinventek Blockly Arduino IDE
// Visit: https://dsinventek.github.io/blockly-arduino

void setup() {
    Serial.begin(9600);
}

void loop() {
`;

    const fullCode = header + code + '\n}\n';

    downloadFile(fullCode, `${projectName}.ino`, 'text/plain');
    addLog(`Exported to ${projectName}.ino`, 'success');
}

/**
 * Export to Python file
 */
function exportToPythonFile() {
    const code = document.getElementById('code-display-python').textContent;
    const projectName = currentProject ? currentProject.name.replace(/\s+/g, '_') : 'arduino_project';

    const fullCode = `#!/usr/bin/env python3
# ${projectName} - Generated by dsinventek Blockly Arduino IDE
# Simulates Arduino behavior in Python
# To use with real Arduino, install PySerial: pip install pyserial

import time
import serial  # Optional: for real Arduino communication

# Configuration
SERIAL_PORT = '/dev/ttyUSB0'  # Change to your Arduino port (COM3 on Windows)
BAUD_RATE = 9600

# Uncomment to connect to real Arduino:
# ser = serial.Serial(SERIAL_PORT, BAUD_RATE)

${code}

if __name__ == '__main__':
    setup()
    try:
        while True:
            loop()
    except KeyboardInterrupt:
        print('\\nProgram stopped')
`;

    downloadFile(fullCode, `${projectName}.py`, 'text/plain');
    addLog(`Exported to ${projectName}.py`, 'success');
}

/**
 * Helper function to download file
 */
function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

// ========== FULLSCREEN MODE ==========

/**
 * Toggle fullscreen editor
 */
function toggleFullscreen() {
    const container = document.querySelector('.container');
    const sidePanel = document.querySelector('.side-panel');
    const leftPanel = document.querySelector('.left-panel');

    if (document.fullscreenElement) {
        document.exitFullscreen();
        sidePanel.style.display = 'flex';
        leftPanel.style.display = 'flex';
    } else {
        // Hide side panels for more workspace
        sidePanel.style.display = 'none';
        leftPanel.style.display = 'none';
        container.requestFullscreen().catch(err => {
            addLog('Fullscreen request denied', 'error');
        });
    }
}

// ========== INITIALIZATION ==========

/**
 * Initialize all advanced features (call from main.js)
 */
function initializeAdvancedFeatures() {
    setupUndoRedo();
    
    // Attach event listeners
    document.getElementById('comments-btn').addEventListener('click', generateCodeWithComments);
    document.getElementById('fullscreen-btn').addEventListener('click', toggleFullscreen);
    document.getElementById('export-ino-btn').addEventListener('click', exportToArduinoFile);
    document.getElementById('export-py-btn').addEventListener('click', exportToPythonFile);

    // Start tutorial on first visit
    if (!localStorage.getItem('blockly_tutorial_shown')) {
        setTimeout(() => {
            startTutorial();
            localStorage.setItem('blockly_tutorial_shown', 'true');
        }, 1000);
    }

    addLog('Advanced features loaded', 'info');
}
