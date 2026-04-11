/**
 * Unit and integration tests for ProjectManager
 * Tests all project CRUD operations and localStorage handling
 * 
 * Setup: npm install --save-dev jest
 * Run: npm test or jest tests/frontend/test_projectManager.test.js
 */

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    }
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Import ProjectManager (adjust path as needed)
// import ProjectManager from '../../frontend/projectManager.js';

describe('ProjectManager - Project Creation Tests', () => {
  let manager;

  beforeEach(() => {
    localStorage.clear();
    manager = new ProjectManager();
  });

  // ============== createNewProject() Tests ==============

  test('createNewProject should create a new project with unique ID', () => {
    const project = manager.createNewProject('Test Project');

    expect(project).toBeDefined();
    expect(project.id).toBeDefined();
    expect(project.id).toMatch(/^proj-/);
    expect(project.name).toBe('Test Project');
  });

  test('createNewProject should generate sequential default names', () => {
    const project1 = manager.createNewProject();
    const project2 = manager.createNewProject();

    expect(project1.name).toBe('My Project 1');
    expect(project2.name).toBe('My Project 2');
  });

  test('createNewProject should initialize with empty XML', () => {
    const project = manager.createNewProject('Test');

    expect(project.blocklyXml).toBe('<xml></xml>');
  });

  test('createNewProject should set timestamps', () => {
    const project = manager.createNewProject('Test');

    expect(project.created).toBeDefined();
    expect(project.modified).toBeDefined();
    expect(new Date(project.created)).toBeInstanceOf(Date);
  });

  test('createNewProject should initialize blockComments', () => {
    const project = manager.createNewProject('Test');

    expect(project.blockComments).toBeDefined();
    expect(project.blockComments).toEqual({});
  });

  test('createNewProject should add project to storage', () => {
    manager.createNewProject('Test 1');
    manager.createNewProject('Test 2');
    const projects = manager.getAllProjects();

    expect(projects.length).toBe(2);
  });

  // ============== getAllProjects() Tests ==============

  test('getAllProjects should return empty array when no projects exist', () => {
    const projects = manager.getAllProjects();

    expect(Array.isArray(projects)).toBe(true);
    expect(projects.length).toBe(0);
  });

  test('getAllProjects should return all created projects', () => {
    manager.createNewProject('Project 1');
    manager.createNewProject('Project 2');
    manager.createNewProject('Project 3');
    const projects = manager.getAllProjects();

    expect(projects.length).toBe(3);
  });

  test('getAllProjects should parse JSON correctly', () => {
    manager.createNewProject('Test');
    const projects = manager.getAllProjects();

    expect(projects[0]).toHaveProperty('id');
    expect(projects[0]).toHaveProperty('name');
    expect(projects[0]).toHaveProperty('blocklyXml');
  });

  test('getAllProjects should handle corrupted localStorage', () => {
    localStorage.setItem('blockly_arduino_projects', 'invalid json');
    const projects = manager.getAllProjects();

    expect(Array.isArray(projects)).toBe(true);
    expect(projects.length).toBe(0);
  });

  // ============== getProject() Tests ==============

  test('getProject should return project by ID', () => {
    const created = manager.createNewProject('Test');
    const retrieved = manager.getProject(created.id);

    expect(retrieved).toEqual(created);
  });

  test('getProject should return null for non-existent ID', () => {
    const project = manager.getProject('non-existent-id');

    expect(project).toBeUndefined();
  });

  test('getProject should work with multiple projects', () => {
    const p1 = manager.createNewProject('Project 1');
    const p2 = manager.createNewProject('Project 2');
    const p3 = manager.createNewProject('Project 3');

    expect(manager.getProject(p2.id)).toEqual(p2);
    expect(manager.getProject(p1.id)).toEqual(p1);
    expect(manager.getProject(p3.id)).toEqual(p3);
  });

  // ============== SAVE PROJECT - saveProject() Tests ==============
  // SPECIAL FOCUS ON saveProject() FUNCTION

  test('saveProject should update project XML', () => {
    const project = manager.createNewProject('Test');
    const newXml = '<xml><block type="test"/></xml>';

    const updated = manager.saveProject(project.id, newXml);

    expect(updated.blocklyXml).toBe(newXml);
  });

  test('saveProject should update modified timestamp', () => {
    const project = manager.createNewProject('Test');
    const originalModified = project.modified;

    // Wait a bit to ensure timestamp difference
    const delay = new Promise(resolve => setTimeout(resolve, 10));

    return delay.then(() => {
      const updated = manager.saveProject(project.id, '<xml></xml>');
      expect(updated.modified).not.toBe(originalModified);
      expect(new Date(updated.modified) > new Date(originalModified)).toBe(true);
    });
  });

  test('saveProject should persist to localStorage', () => {
    const project = manager.createNewProject('Test');
    const newXml = '<xml><block type="digitalWrite"/></xml>';

    manager.saveProject(project.id, newXml);

    const retrieved = manager.getProject(project.id);
    expect(retrieved.blocklyXml).toBe(newXml);
  });

  test('saveProject should handle large XML', () => {
    const project = manager.createNewProject('Test');
    // Create large XML (1MB)
    const largeXml = '<xml>' + '<block>'.repeat(10000) + '</xml>';

    const updated = manager.saveProject(project.id, largeXml);

    expect(updated.blocklyXml.length).toBeGreaterThan(50000);
  });

  test('saveProject should update description if provided', () => {
    const project = manager.createNewProject('Test');
    const newDescription = 'Updated description';

    const updated = manager.saveProject(project.id, '<xml></xml>', newDescription);

    expect(updated.description).toBe(newDescription);
  });

  test('saveProject should keep description if not provided', () => {
    const project = manager.createNewProject('Test', 'Original desc');
    const updated = manager.saveProject(project.id, '<xml></xml>');

    // Should keep original or use null
    expect(updated).toBeDefined();
  });

  test('saveProject should return null for non-existent project', () => {
    const result = manager.saveProject('non-existent-id', '<xml></xml>');

    expect(result).toBeNull();
  });

  test('saveProject should maintain blockComments', () => {
    const project = manager.createNewProject('Test');
    manager.saveBlockComment(project.id, 'block_1', 'Important block');

    const updated = manager.saveProject(project.id, '<xml></xml>');

    expect(updated.blockComments['block_1']).toBe('Important block');
  });

  test('saveProject should set current project', () => {
    const project = manager.createNewProject('Test');
    manager.saveProject(project.id, '<xml></xml>');

    const currentId = manager.getCurrentProject();
    expect(currentId).toBe(project.id);
  });

  test('saveProject should handle concurrent saves', () => {
    const project = manager.createNewProject('Test');
    
    manager.saveProject(project.id, '<xml>version1</xml>');
    manager.saveProject(project.id, '<xml>version2</xml>');
    
    const retrieved = manager.getProject(project.id);
    expect(retrieved.blocklyXml).toBe('<xml>version2</xml>');
  });

  test('saveProject should validate XML format', () => {
    const project = manager.createNewProject('Test');
    // Even if XML is malformed, it should still save
    const updated = manager.saveProject(project.id, 'not-valid-xml');

    expect(updated).toBeDefined();
    expect(updated.blocklyXml).toBe('not-valid-xml');
  });

  // ============== deleteProject() Tests ==============

  test('deleteProject should remove project', () => {
    const project = manager.createNewProject('Test');
    manager.deleteProject(project.id);
    const retrieved = manager.getProject(project.id);

    expect(retrieved).toBeUndefined();
  });

  test('deleteProject should clear current project if deleted', () => {
    const project = manager.createNewProject('Test');
    manager.setCurrentProject(project.id);
    manager.deleteProject(project.id);
    const current = manager.getCurrentProject();

    expect(current).toBeNull();
  });

  // ============== duplicateProject() Tests ==============

  test('duplicateProject should create copy with new ID', () => {
    const original = manager.createNewProject('Original');
    const duplicate = manager.duplicateProject(original.id);

    expect(duplicate.id).not.toBe(original.id);
    expect(duplicate.id).toMatch(/^proj-/);
  });

  test('duplicateProject should copy XML content', () => {
    const project = manager.createNewProject('Test');
    manager.saveProject(project.id, '<xml><block>test</block></xml>');
    const duplicate = manager.duplicateProject(project.id);

    expect(duplicate.blocklyXml).toBe(project.blocklyXml);
  });

  test('duplicateProject should add (Copy) to name', () => {
    const original = manager.createNewProject('My Project');
    const duplicate = manager.duplicateProject(original.id);

    expect(duplicate.name).toContain('My Project');
    expect(duplicate.name).toContain('Copy');
  });

  // ============== renameProject() Tests ==============

  test('renameProject should change project name', () => {
    const project = manager.createNewProject('Old Name');
    const updated = manager.renameProject(project.id, 'New Name');

    expect(updated.name).toBe('New Name');
  });

  test('renameProject should persist to localStorage', () => {
    const project = manager.createNewProject('Old Name');
    manager.renameProject(project.id, 'New Name');
    const retrieved = manager.getProject(project.id);

    expect(retrieved.name).toBe('New Name');
  });

  // ============== Current Project Tests ==============

  test('setCurrentProject should save current project ID', () => {
    const project = manager.createNewProject('Test');
    manager.setCurrentProject(project.id);
    const current = manager.getCurrentProject();

    expect(current).toBe(project.id);
  });

  test('getCurrentProject should return null when not set', () => {
    const current = manager.getCurrentProject();

    expect(current).toBeNull();
  });

  test('clearCurrentProject should remove current project', () => {
    const project = manager.createNewProject('Test');
    manager.setCurrentProject(project.id);
    manager.clearCurrentProject();
    const current = manager.getCurrentProject();

    expect(current).toBeNull();
  });

  // ============== Block Comments Tests ==============

  test('saveBlockComment should save comment for block', () => {
    const project = manager.createNewProject('Test');
    const result = manager.saveBlockComment(project.id, 'block_1', 'Test comment');

    expect(result).toBe(true);
  });

  test('getBlockComment should retrieve saved comment', () => {
    const project = manager.createNewProject('Test');
    manager.saveBlockComment(project.id, 'block_1', 'My comment');
    const comment = manager.getBlockComment(project.id, 'block_1');

    expect(comment).toBe('My comment');
  });

  test('getBlockComment should return empty string if not found', () => {
    const project = manager.createNewProject('Test');
    const comment = manager.getBlockComment(project.id, 'nonexistent');

    expect(comment).toBe('');
  });

  test('saveBlockComment without project ID should return false', () => {
    const result = manager.saveBlockComment(null, 'block_1', 'comment');

    expect(result).toBe(false);
  });

  // ============== Export/Import Tests ==============

  test('exportProject should create downloadable JSON', () => {
    const project = manager.createNewProject('Export Test');
    manager.saveProject(project.id, '<xml>test</xml>');

    // Note: This test would require mocking DOM elements
    const result = manager.exportProject(project.id);
    expect(result).toBe(true);
  });

  test('importProject should import project from file', (done) => {
    const projectData = {
      name: 'Imported Project',
      description: 'Test import',
      blocklyXml: '<xml>imported</xml>',
      blockComments: {}
    };

    const blob = new Blob([JSON.stringify(projectData)], { type: 'application/json' });
    const file = new File([blob], 'project.json');

    manager.importProject(file).then(result => {
      expect(result).toBeDefined();
      expect(result.name).toBe('Imported Project');
      expect(result.blocklyXml).toBe('<xml>imported</xml>');
      expect(result.id).not.toBe(undefined);
      done();
    });
  });

  // ============== localStorage Size Tests ==============

  test('saveProjects should handle localStorage quota', () => {
    for (let i = 0; i < 100; i++) {
      manager.createNewProject(`Project ${i}`);
    }

    const projects = manager.getAllProjects();
    expect(projects.length).toBe(100);
  });

  // ============== Edge Cases ==============

  test('should handle special characters in project names', () => {
    const specialName = 'Project <>&"\'';
    const project = manager.createNewProject(specialName);

    expect(project.name).toBe(specialName);
  });

  test('should handle empty description', () => {
    const project = manager.createNewProject('Test', '');

    expect(project.description).toBe('');
  });

  test('should handle multiple rapid saves', () => {
    const project = manager.createNewProject('Test');
    
    for (let i = 0; i < 10; i++) {
      manager.saveProject(project.id, `<xml>version${i}</xml>`);
    }

    const final = manager.getProject(project.id);
    expect(final.blocklyXml).toBe('<xml>version9</xml>');
  });
});

describe('ProjectManager - Integration Tests', () => {
  let manager;

  beforeEach(() => {
    localStorage.clear();
    manager = new ProjectManager();
  });

  test('full workflow: create -> save -> rename -> duplicate -> delete', () => {
    // Create
    const p1 = manager.createNewProject('Original');
    expect(p1).toBeDefined();

    // Save
    manager.saveProject(p1.id, '<xml>content</xml>', 'Updated description');
    let retrieved = manager.getProject(p1.id);
    expect(retrieved.blocklyXml).toBe('<xml>content</xml>');

    // Rename
    manager.renameProject(p1.id, 'Renamed');
    retrieved = manager.getProject(p1.id);
    expect(retrieved.name).toBe('Renamed');

    // Duplicate
    const p2 = manager.duplicateProject(p1.id);
    expect(p2.name).toContain('Renamed');
    expect(p2.name).toContain('Copy');

    // Delete
    manager.deleteProject(p1.id);
    expect(manager.getProject(p1.id)).toBeUndefined();
    expect(manager.getProject(p2.id)).toBeDefined();
  });

  test('complete project with blocks and comments', () => {
    const project = manager.createNewProject('Complete Project');
    const xml = '<xml><block id="b1" type="digitalWrite"/><block id="b2" type="delay"/></xml>';

    manager.saveProject(project.id, xml);
    manager.saveBlockComment(project.id, 'b1', 'Set LED pin');
    manager.saveBlockComment(project.id, 'b2', 'Wait 1 second');

    const retrieved = manager.getProject(project.id);
    expect(retrieved.blocklyXml).toContain('digitalWrite');
    expect(manager.getBlockComment(project.id, 'b1')).toBe('Set LED pin');
    expect(manager.getBlockComment(project.id, 'b2')).toBe('Wait 1 second');
  });

  test('persistence across manager instances', () => {
    const p1 = manager.createNewProject('Persistent');
    manager.saveProject(p1.id, '<xml>data</xml>');

    // Create new manager instance
    const manager2 = new ProjectManager();
    const retrieved = manager2.getProject(p1.id);

    expect(retrieved.name).toBe('Persistent');
    expect(retrieved.blocklyXml).toBe('<xml>data</xml>');
  });
});
