import { useCallback, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';

import { generatePython } from './blocks/generators';
import { generateArduino } from './blocks/arduinoGenerator';
import { registerRoboticsBlocks } from './blocks/roboticsBlocks';
import { BlocklyEditor } from './components/BlocklyEditor';
import { CodePanel } from './components/CodePanel';
import { HardwarePanel } from './components/HardwarePanel';
import { Header } from './components/Header';
import { ProjectBar } from './components/ProjectBar';
import { RecentProjects } from './components/RecentProjects';
import { SampleProjects } from './components/SampleProjects';
import { SimulationPanel } from './components/SimulationPanel';
import { executeCode } from './services/api';
import {
  autosave,
  blankProject,
  downloadProjectFile,
  importProjectFile,
  loadAutosave,
  loadBlocks,
  loadRecent,
  pushRecent,
  resetWorkspace,
  serializeBlocks,
} from './utils/projectManager';
import type { LocalProject } from './utils/projectManager';
import type { SimulationCommand } from './simulation/types';

registerRoboticsBlocks();

export default function App() {
  const [workspace, setWorkspace] = useState<Blockly.WorkspaceSvg | null>(null);
  const [code, setCode] = useState('');
  const [arduinoCode, setArduinoCode] = useState('');
  const [project, setProject] = useState<LocalProject>(blankProject);
  const [status, setStatus] = useState('Ready');
  const [executionCommands, setExecutionCommands] = useState<SimulationCommand[]>([]);
  const [recentProjects, setRecentProjects] = useState<LocalProject[]>(loadRecent);
  // Track whether there are unsaved changes since last manual save/download
  const savedBlocksRef = useRef<string | null>(null);

  function isDirty(): boolean {
    if (!workspace) return false;
    const current = JSON.stringify(serializeBlocks(workspace));
    return savedBlocksRef.current !== current;
  }

  function markSaved() {
    if (!workspace) return;
    savedBlocksRef.current = JSON.stringify(serializeBlocks(workspace));
  }

  // ── Workspace lifecycle ──────────────────────────────────────────────────

  const handleWorkspaceReady = useCallback((ws: Blockly.WorkspaceSvg) => {
    setWorkspace(ws);
    setCode(generatePython(ws));
    setArduinoCode(generateArduino(ws));

    // Restore auto-save on first load
    const saved = loadAutosave();
    if (saved?.blocks) {
      loadBlocks(ws, saved.blocks);
      setProject(saved);
      setCode(generatePython(ws));
      setArduinoCode(generateArduino(ws));
      setStatus(`Restored "${saved.name}"`);
    }
  }, []);

  const handleWorkspaceChange = useCallback((ws: Blockly.WorkspaceSvg) => {
    const nextCode = generatePython(ws);
    setCode(nextCode);
    setArduinoCode(generateArduino(ws));
    // Auto-save on every workspace mutation
    setProject((prev) => {
      const updated: LocalProject = { ...prev, blocks: serializeBlocks(ws) };
      autosave(updated);
      return updated;
    });
  }, []);

  // ── Project name ─────────────────────────────────────────────────────────

  function handleRename(name: string) {
    setProject((prev) => {
      const updated = { ...prev, name };
      autosave(updated);
      return updated;
    });
  }

  // ── New project ──────────────────────────────────────────────────────────

  function handleNewProject() {
    if (isDirty()) {
      const ok = window.confirm(
        'You have unsaved changes. Create a new project anyway? (unsaved work will be lost)',
      );
      if (!ok) return;
    }
    if (!workspace) return;
    resetWorkspace(workspace);
    const fresh = blankProject();
    setProject(fresh);
    autosave(fresh);
    setCode(generatePython(workspace));
    setArduinoCode(generateArduino(workspace));
    markSaved();
    setStatus('New project created');
  }

  // ── Save project (download) ───────────────────────────────────────────────

  function handleSaveProject() {
    if (!workspace) return;
    const withBlocks: LocalProject = { ...project, blocks: serializeBlocks(workspace) };
    downloadProjectFile(withBlocks);
    pushRecent(withBlocks);
    setRecentProjects(loadRecent());
    markSaved();
    setStatus(`Saved "${withBlocks.name}"`);
  }

  // ── Load project (import from file) ──────────────────────────────────────

  async function handleLoadProject() {
    if (isDirty()) {
      const ok = window.confirm(
        'You have unsaved changes. Load a project anyway? (unsaved work will be lost)',
      );
      if (!ok) return;
    }
    try {
      const imported = await importProjectFile();
      if (!workspace) return;
      try {
        if (imported.blocks) {
          loadBlocks(workspace, imported.blocks);
        } else {
          resetWorkspace(workspace);
        }
      } catch {
        resetWorkspace(workspace);
        setStatus('Project loaded but blocks were invalid — workspace reset.');
        return;
      }
      setProject(imported);
      autosave(imported);
      setCode(generatePython(workspace));
      setArduinoCode(generateArduino(workspace));
      markSaved();
      setStatus(`Loaded "${imported.name}"`);
    } catch (err) {
      if (err instanceof Error) setStatus(`Import failed: ${err.message}`);
    }
  }

  // ── Load from recent list ─────────────────────────────────────────────────

  function handleLoadRecent(recent: LocalProject) {
    if (isDirty()) {
      const ok = window.confirm(
        `Load "${recent.name}"? Unsaved changes will be lost.`,
      );
      if (!ok) return;
    }
    if (!workspace) return;
    try {
      if (recent.blocks) {
        loadBlocks(workspace, recent.blocks);
      } else {
        resetWorkspace(workspace);
      }
    } catch {
      resetWorkspace(workspace);
      setStatus('Recent project had invalid blocks — workspace reset.');
      return;
    }
    setProject(recent);
    autosave(recent);
    setCode(generatePython(workspace));
    setArduinoCode(generateArduino(workspace));
    markSaved();
    setStatus(`Loaded "${recent.name}"`);
  }

  // ── Backend execution ────────────────────────────────────────────────────

  function handleCommandsReceived(cmds: SimulationCommand[]) {
    setExecutionCommands(cmds);
  }

  async function handleRunSample(sampleCode: string) {
    setStatus('Executing sample project…');
    try {
      const response = await executeCode(sampleCode);
      setExecutionCommands(response.commands as SimulationCommand[]);
      setStatus(response.ok ? response.output : response.error ?? 'Execution failed.');
    } catch (err) {
      setStatus(`Execution error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function handleExecute() {
    setStatus('Executing on backend…');
    try {
      const response = await executeCode(code);
      setExecutionCommands(response.commands as SimulationCommand[]);
      setStatus(response.ok ? response.output : response.error ?? 'Execution failed.');
    } catch (err) {
      setStatus(`Execution error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return (
    <div className="app-shell">
      <Header status={status} />
      <ProjectBar
        projectName={project.name}
        updatedAt={project.updatedAt}
        onRename={handleRename}
        onNew={handleNewProject}
        onSave={handleSaveProject}
        onLoad={handleLoadProject}
      />
      <RecentProjects projects={recentProjects} onLoad={handleLoadRecent} />
      <SampleProjects workspace={workspace} onRun={handleRunSample} />
      <main className="workspace-grid">
        <section className="editor-pane" aria-label="Block editor">
          <BlocklyEditor onReady={handleWorkspaceReady} onChange={handleWorkspaceChange} />
        </section>
        <aside className="right-pane">
          <SimulationPanel code={code} backendCommands={executionCommands} onExecute={handleExecute} />
          <HardwarePanel code={code} onCommandsReceived={handleCommandsReceived} />
          <CodePanel code={code} arduinoCode={arduinoCode} projectName={project.name} />
        </aside>
      </main>
    </div>
  );
}
