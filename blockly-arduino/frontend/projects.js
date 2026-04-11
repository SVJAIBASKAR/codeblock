/**
 * Projects Dashboard - UI and interactions
 */

let currentContextMenuProject = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOMContentLoaded - Projects page loaded');
    console.log('projectManager exists:', !!window.projectManager);
    
    renderProjects();
    setupEventListeners();
    
    console.log('Projects page initialization complete');
});

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // New project button
    const newProjectBtn = document.getElementById('new-project-btn');
    if (newProjectBtn) {
        newProjectBtn.addEventListener('click', openNewProjectModal);
        console.log('✓ New Project button listener attached');
    } else {
        console.error('✗ New Project button not found');
    }
    
    // Empty new button - only added dynamically in renderUserProjects when needed
    // Don't try to add listener here as it may not exist yet
    
    // Create project button
    const createProjectBtn = document.getElementById('create-project-btn');
    if (createProjectBtn) {
        createProjectBtn.addEventListener('click', createNewProject);
        console.log('✓ Create Project button listener attached');
    } else {
        console.error('✗ Create Project button not found');
    }
    
    // Import button
    const importBtn = document.getElementById('import-btn');
    if (importBtn) {
        importBtn.addEventListener('click', () => {
            document.getElementById('file-input').click();
        });
        console.log('✓ Import button listener attached');
    } else {
        console.warn('⚠ Import button not found');
    }

    const fileInput = document.getElementById('file-input');
    if (fileInput) {
        fileInput.addEventListener('change', handleFileImport);
        console.log('✓ File input listener attached');
    } else {
        console.warn('⚠ File input not found');
    }

    // Search functionality
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.addEventListener('input', filterProjects);
        console.log('✓ Search input listener attached');
    } else {
        console.warn('⚠ Search input not found');
    }

    // Rename modal confirm button - using inline onclick handler, no need for event listener

    // Close modals on escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeAllModals();
            console.log('Modal closed via Escape key');
        }
    });

    // Close modals when clicking outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal(modal.id);
        });
    });
    console.log('✓ Modal outside-click listener attached');

    // Close context menu on click outside (but not on modals or context menu items)
    document.addEventListener('click', (e) => {
        // Don't close context menu if clicking inside the context menu
        if (e.target.closest('.context-menu') !== null) return;
        // Don't close context menu if clicking on a modal
        if (e.target.closest('.modal') !== null) return;
        if (e.target.closest('.project-card') === null) {
            hideContextMenu();
        }
    });
    
    console.log('✓ All event listeners setup complete');
}

/**
 * Render all projects
 */
function renderProjects() {
    const userProjects = projectManager.getUserProjects();
    renderUserProjects(userProjects);
}

/**
 * Render user projects
 */
function renderUserProjects(projects) {
    const grid = document.getElementById('user-projects-grid');
    
    if (projects.length === 0) {
        grid.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <div class="empty-state-icon">📭</div>
                <h3>No projects yet</h3>
                <p>Create your first project to get started!</p>
                <button class="btn btn-primary" id="empty-new-btn">
                    ➕ Create New Project
                </button>
            </div>
        `;
        
        document.getElementById('empty-new-btn').addEventListener('click', openNewProjectModal);
        return;
    }

    grid.innerHTML = projects.map(project => createProjectCard(project)).join('');
    
    // Add event listeners to all project cards
    grid.querySelectorAll('.project-card').forEach(card => {
        const projectId = card.dataset.projectId;

        // Open button
        const openBtn = card.querySelector('[data-open]');
        if (openBtn) {
            openBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openProject(projectId);
            });
        }

        // Rename button
        const renameBtn = card.querySelector('[data-rename]');
        if (renameBtn) {
            renameBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openRenameModal(projectId);
            });
        }

        // Export button
        const exportBtn = card.querySelector('[data-export]');
        if (exportBtn) {
            exportBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                exportProject(projectId);
            });
        }

        // Delete button
        const deleteBtn = card.querySelector('[data-delete]');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteProject(projectId);
            });
        }
    });
}

/**
 * Create project card HTML
 */
function createProjectCard(project) {
    const modified = new Date(project.modified).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });

    return `
        <div class="project-card" data-project-id="${project.id}">
            <div class="project-card-header">📓</div>
            <div class="project-card-body">
                <h3 title="${project.name}">${project.name}</h3>
                <p title="${project.description}">${project.description || 'No description'}</p>
                <div class="project-meta">
                    <div class="project-meta-item">
                        <span>Last modified:</span>
                        <span>${modified}</span>
                    </div>
                </div>
                <div class="project-actions">
                    <button class="btn btn-primary btn-small" data-open style="flex: 1; justify-content: center;">
                        ▶ Open
                    </button>
                </div>
                <div class="project-actions" style="margin-top: 6px;">
                    <button class="btn btn-secondary btn-small" data-rename style="flex: 1; justify-content: center;">
                        ✏️ Rename
                    </button>
                    <button class="btn btn-secondary btn-small" data-export style="flex: 1; justify-content: center;">
                        📤 Export
                    </button>
                    <button class="btn btn-danger btn-small" data-delete style="flex: 1; justify-content: center;">
                        🗑️ Delete
                    </button>
                </div>
            </div>
        </div>
    `;
}

/**
 * Open project in editor
 */
function openProject(projectId) {
    projectManager.setCurrentProject(projectId);
    window.location.href = 'index.html';
}

/**
 * Filter projects by search
 */
function filterProjects() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const projects = projectManager.getUserProjects();
    
    const filtered = projects.filter(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        (p.description && p.description.toLowerCase().includes(searchTerm))
    );

    renderUserProjects(filtered);
}

/**
 * Open new project modal
 */
function openNewProjectModal() {
    console.log('openNewProjectModal() called');
    
    const modal = document.getElementById('new-project-modal');
    const input = document.getElementById('project-name-input');
    
    console.log('Modal elements found:', {
        modal: !!modal,
        input: !!input
    });
    
    if (!modal) {
        console.error('Modal element not found: new-project-modal');
        showToast('Error: Modal not found', 'error');
        return;
    }
    
    openModal('new-project-modal');
    
    if (input) {
        input.focus();
        console.log('Project name input focused');
    } else {
        console.warn('Project name input not found');
    }
}

/**
 * Create new project from modal
 */
function createNewProject() {
    console.log('createNewProject() called');
    
    const nameInput = document.getElementById('project-name-input');
    const descInput = document.getElementById('project-desc-input');
    
    console.log('Inputs found:', {
        nameInput: !!nameInput,
        descInput: !!descInput
    });
    
    if (!nameInput || !descInput) {
        console.error('Modal inputs not found');
        showToast('Error: Modal elements not found', 'error');
        return;
    }
    
    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    
    console.log('Input values:', { name, description });

    if (!name) {
        console.warn('No project name entered');
        showToast('Please enter a project name', 'error');
        nameInput.focus();
        return;
    }

    try {
        console.log('Creating project with name:', name);
        const project = projectManager.createNewProject(name);
        console.log('Project created:', project);
        
        if (description) {
            projectManager.updateProject(project.id, { description });
            console.log('Project description updated');
        }

        closeModal('new-project-modal');
        nameInput.value = '';
        descInput.value = '';

        showToast(`Project "${name}" created! Opening editor...`, 'success');
        
        setTimeout(() => {
            console.log('Opening project:', project.id);
            openProject(project.id);
        }, 500);
    } catch (error) {
        console.error('Error creating project:', error);
        showToast('Error creating project: ' + error.message, 'error');
    }
}

/**
 * Duplicate project
 */
function duplicateProject(projectId) {
    const original = projectManager.getProject(projectId);
    if (!original) return;

    const duplicate = projectManager.duplicateProject(projectId);
    
    showToast(`Project duplicated: "${duplicate.name}"`, 'success');
    renderProjects();
}

/**
 * Delete project
 */
function deleteProject(projectId) {
    const project = projectManager.getProject(projectId);
    if (!project) return;

    if (confirm(`Are you sure you want to delete "${project.name}"? This cannot be undone.`)) {
        projectManager.deleteProject(projectId);
        showToast(`Project "${project.name}" deleted`, 'success');
        renderProjects();
        hideContextMenu();
    }
}

/**
 * Export project
 */
function exportProject(projectId) {
    const project = projectManager.getProject(projectId);
    if (!project) return;

    projectManager.exportProject(projectId);
    showToast(`Project "${project.name}" exported`, 'success');
    hideContextMenu();
}

/**
 * Handle file import
 */
function handleFileImport(e) {
    const file = e.target.files[0];
    if (!file) return;

    projectManager.importProject(file)
        .then(project => {
            showToast(`Project "${project.name}" imported successfully!`, 'success');
            renderProjects();
            e.target.value = ''; // Reset file input
        })
        .catch(error => {
            showToast(`Failed to import project: ${error.message}`, 'error');
            e.target.value = '';
        });
}

/**
 * Show context menu
 */
function showContextMenu(e, projectId) {
    const project = projectManager.getProject(projectId);
    if (!project) return;

    currentContextMenuProject = projectId;

    const contextMenu = document.getElementById('context-menu');
    contextMenu.innerHTML = `
        <div class="context-menu-item" onclick="openProject('${projectId}')">
            ▶ Open
        </div>
        <div class="context-menu-item" onclick="duplicateProject('${projectId}')">
            📋 Duplicate
        </div>
        <div class="context-menu-item" onclick="openRenameModal('${projectId}')">
            ✏️ Rename
        </div>
        <div class="context-menu-item" onclick="exportProject('${projectId}')">
            📥 Export
        </div>
        <div class="context-menu-item danger" onclick="deleteProject('${projectId}')">
            🗑️ Delete
        </div>
    `;

    contextMenu.classList.add('active');
    contextMenu.style.position = 'fixed';
    contextMenu.style.left = e.pageX + 'px';
    contextMenu.style.top = e.pageY + 'px';
}

/**
 * Hide context menu
 */
function hideContextMenu() {
    document.getElementById('context-menu').classList.remove('active');
    currentContextMenuProject = null;
}

/**
 * Open rename modal
 */
function openRenameModal(projectId) {
    const project = projectManager.getProject(projectId);
    if (!project) return;

    currentContextMenuProject = projectId;
    document.getElementById('rename-input').value = project.name;
    
    // Hide context menu without clearing currentContextMenuProject
    document.getElementById('context-menu').classList.remove('active');
    
    openModal('rename-modal');
    document.getElementById('rename-input').focus();
}

/**
 * Confirm rename
 */
function confirmRename(event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    
    console.log('confirmRename() called');
    
    if (!currentContextMenuProject) {
        console.warn('No project selected for rename');
        showToast('Error: No project selected', 'error');
        return;
    }
    
    console.log('Renaming project ID:', currentContextMenuProject);

    const renameInput = document.getElementById('rename-input');
    if (!renameInput) {
        console.error('Rename input element not found');
        showToast('Error: Rename input not found', 'error');
        return;
    }

    const newName = renameInput.value.trim();
    console.log('New name entered:', newName);
    
    if (!newName) {
        console.warn('New name is empty');
        showToast('Please enter a project name', 'error');
        renameInput.focus();
        return;
    }

    try {
        console.log('Calling projectManager.renameProject()');
        const result = projectManager.renameProject(currentContextMenuProject, newName);
        console.log('Rename result:', result);
        
        if (!result) {
            throw new Error('Project not found');
        }
        
        // Clear the input field
        renameInput.value = '';
        
        // Reset the context menu project
        currentContextMenuProject = null;
        
        closeModal('rename-modal');
        showToast('Project renamed successfully', 'success');
        console.log('Rendering projects after rename');
        renderProjects();
    } catch (error) {
        console.error('Error renaming project:', error);
        showToast('Error renaming project: ' + error.message, 'error');
    }
}

/**
 * Open modal
 */
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

/**
 * Close modal
 */
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

/**
 * Close all modals
 */
function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.remove('active');
    });
}

/**
 * Show toast notification
 */
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

/**
 * Navigate to home page
 */
function goHome() {
    try {
        console.log('Navigating to home page (index.html)...');
        window.location.href = 'index.html';
    } catch (error) {
        console.error('Error navigating home:', error);
        alert('Error: Could not navigate to home page');
    }
}
