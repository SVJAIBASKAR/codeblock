/**
 * Project Manager - Handles all project CRUD operations
 * Uses localStorage for persistent storage
 */

class ProjectManager {
    constructor() {
        this.STORAGE_KEY = 'blockly_arduino_projects';
        this.CURRENT_PROJECT_KEY = 'blockly_current_project';
    }

    /**
     * Initialize with default projects if none exist
     */
    initializeDefaultProjects() {
        // Template projects disabled - users create projects from scratch
        // Previous templates: Blinking LED, Serial Print, Button Control, Analog Sensor, LED Brightness
        if (!this.getAllProjects() || this.getAllProjects().length === 0) {
            // Start with empty project list
            this.saveProjects([]);
        }
    }

    /**
     * Create a new blank project
     */
    createNewProject(name = null) {
        const projects = this.getAllProjects();
        const projectCount = projects.filter(p => p.name.startsWith('My Project')).length + 1;
        
        const newProject = {
            id: `proj-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: name || `My Project ${projectCount}`,
            description: '',
            blocklyXml: '<xml></xml>',
            created: new Date().toISOString(),
            modified: new Date().toISOString(),
            isTemplate: false,
            blockComments: {}
        };

        projects.push(newProject);
        this.saveProjects(projects);
        
        return newProject;
    }

    /**
     * Get all projects
     */
    getAllProjects() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            if (!data) {
                console.warn('⚠️ getAllProjects() - No localStorage data found');
                return [];
            }
            const projects = JSON.parse(data);
            console.log('✓ getAllProjects() - Retrieved', projects.length, 'projects from localStorage');
            console.log('  - Storage key:', this.STORAGE_KEY);
            console.log('  - Projects:', projects.map(p => ({id: p.id, name: p.name})));
            return projects;
        } catch (error) {
            console.error('✗ Error parsing projects from localStorage:', error);
            console.error('  - Raw localStorage data length:', localStorage.getItem(this.STORAGE_KEY)?.length || 0);
            return [];
        }
    }

    /**
     * Get all non-template projects
     */
    getUserProjects() {
        return this.getAllProjects().filter(p => !p.isTemplate);
    }



    /**
     * Get project by ID
     */
    getProject(projectId) {
        console.log('getProject() called for ID:', projectId);
        const projects = this.getAllProjects();
        const project = projects.find(p => p.id === projectId);
        
        if (project) {
            console.log('✓ Project found:', {id: project.id, name: project.name, xmlLength: project.blocklyXml?.length || 0});
        } else {
            console.error('✗ Project NOT found with ID:', projectId);
            console.error('  Available project IDs:', projects.map(p => p.id));
        }
        
        return project;
    }

    /**
     * Save project
     */
    saveProject(projectId, blocklyXml, description = null) {
        console.log('saveProject() called for project:', projectId);
        const projects = this.getAllProjects();
        const project = projects.find(p => p.id === projectId);

        if (!project) {
            console.error('✗ Project not found for ID:', projectId);
            return null;
        }
        
        try {
            // Store XML length before saving
            const xmlLengthBefore = project.blocklyXml ? project.blocklyXml.length : 0;
            
            project.blocklyXml = blocklyXml;
            project.modified = new Date().toISOString();
            if (description !== null) project.description = description;
            
            if (!project.blockComments) {
                project.blockComments = {};
            }
            
            console.log('📝 Project data prepared:');
            console.log('   - XML length:', blocklyXml.length, 'chars');
            console.log('   - Block comments:', Object.keys(project.blockComments).length);
            console.log('   - Total projects in storage:', projects.length);
            console.log('Saving projects to localStorage...');
            
            this.saveProjects(projects);
            this.setCurrentProject(projectId);
            
            console.log('✓ Project saved successfully:', project.name);
            console.log('   - ID:', projectId);
            console.log('   - Modified:', project.modified);
            return project;
        } catch (error) {
            console.error('✗ Error in saveProject():', error);
            return null;
        }
    }

    saveBlockComment(projectId, blockIndex, userComment) {
        console.log('saveBlockComment() called for project:', projectId, 'block:', blockIndex);
        
        if (!projectId) {
            console.error('✗ No project ID provided');
            return false;
        }
        
        const projects = this.getAllProjects();
        const project = projects.find(p => p.id === projectId);
        
        if (!project) {
            console.error('✗ Project not found:', projectId);
            return false;
        }
        
        try {
            if (!project.blockComments) {
                project.blockComments = {};
            }
            
            project.blockComments[blockIndex] = userComment;
            project.modified = new Date().toISOString();
            
            console.log('Saving block comments to localStorage');
            this.saveProjects(projects);
            
            console.log('✓ Block comment saved for block', blockIndex);
            return true;
        } catch (error) {
            console.error('✗ Error saving block comment:', error);
            return false;
        }
    }

    getBlockComment(projectId, blockIndex) {
        const project = this.getProject(projectId);
        if (project && project.blockComments) {
            return project.blockComments[blockIndex] || '';
        }
        return '';
    }

    getAllBlockComments(projectId) {
        const project = this.getProject(projectId);
        return project?.blockComments || {};
    }

    /**
     * Update project details
     */
    updateProject(projectId, updates) {
        const projects = this.getAllProjects();
        const project = projects.find(p => p.id === projectId);

        if (project) {
            Object.assign(project, updates, { modified: new Date().toISOString() });
            this.saveProjects(projects);
            return project;
        }

        return null;
    }

    /**
     * Delete project
     */
    deleteProject(projectId) {
        let projects = this.getAllProjects();
        projects = projects.filter(p => p.id !== projectId);
        this.saveProjects(projects);

        // Clear current project if it was deleted
        if (this.getCurrentProject() === projectId) {
            this.clearCurrentProject();
        }

        return true;
    }

    /**
     * Duplicate project
     */
    duplicateProject(projectId) {
        const original = this.getProject(projectId);
        if (!original) return null;

        const duplicate = {
            ...original,
            id: `proj-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: `${original.name} (Copy)`,
            created: new Date().toISOString(),
            modified: new Date().toISOString(),
            isTemplate: false
        };

        const projects = this.getAllProjects();
        projects.push(duplicate);
        this.saveProjects(projects);

        return duplicate;
    }

    /**
     * Rename project
     */
    renameProject(projectId, newName) {
        return this.updateProject(projectId, { name: newName });
    }

    /**
     * Set current project
     */
    setCurrentProject(projectId) {
        console.log('setCurrentProject() called with ID:', projectId);
        try {
            localStorage.setItem(this.CURRENT_PROJECT_KEY, projectId);
            const verified = localStorage.getItem(this.CURRENT_PROJECT_KEY);
            console.log('✓ Current project saved and verified:', verified);
        } catch (error) {
            console.error('✗ Error setting current project:', error);
        }
    }

    /**
     * Get current project ID
     */
    getCurrentProject() {
        const projectId = localStorage.getItem(this.CURRENT_PROJECT_KEY);
        console.log('getCurrentProject() called');
        console.log('  - Current project key:', this.CURRENT_PROJECT_KEY);
        console.log('  - Retrieved project ID:', projectId || 'null');
        return projectId;
    }

    /**
     * Clear current project
     */
    clearCurrentProject() {
        localStorage.removeItem(this.CURRENT_PROJECT_KEY);
    }

    /**
     * Save all projects to localStorage
     */
    saveProjects(projects) {
        try {
            const jsonData = JSON.stringify(projects);
            const sizeKB = (jsonData.length / 1024).toFixed(2);
            
            localStorage.setItem(this.STORAGE_KEY, jsonData);
            
            console.log('✅ localStorage.setItem() successful');
            console.log('   - Storage key:', this.STORAGE_KEY);
            console.log('   - Data size:', sizeKB, 'KB');
            console.log('   - Projects stored:', projects.length);
            console.log('   - Timestamp:', new Date().toISOString());
        } catch (error) {
            console.error('✗ Error saving to localStorage:', error);
            console.error('   - Error type:', error.name);
            console.error('   - Error message:', error.message);
        }
    }

    /**
     * Export project as JSON file
     */
    exportProject(projectId) {
        const project = this.getProject(projectId);
        if (!project) return null;

        const dataStr = JSON.stringify(project, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${project.name.replace(/\s+/g, '-')}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return true;
    }

    /**
     * Import project from JSON file
     */
    importProject(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const project = JSON.parse(e.target.result);
                    
                    // Validate project structure
                    if (!project.name || !project.blocklyXml) {
                        throw new Error('Invalid project format');
                    }

                    // Create new project with imported data
                    const newProject = {
                        ...project,
                        id: `proj-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                        created: new Date().toISOString(),
                        modified: new Date().toISOString(),
                        isTemplate: false
                    };

                    const projects = this.getAllProjects();
                    projects.push(newProject);
                    this.saveProjects(projects);

                    resolve(newProject);
                } catch (error) {
                    reject(error);
                }
            };

            reader.onerror = () => reject(new Error('File read error'));
            reader.readAsText(file);
        });
    }
}

// Create global instance
const projectManager = new ProjectManager();
projectManager.initializeDefaultProjects();
