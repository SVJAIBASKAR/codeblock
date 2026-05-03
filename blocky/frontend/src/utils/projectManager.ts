/**
 * projectManager.ts
 *
 * All local project persistence — auto-save, recent list, file import/export.
 * No backend required. Uses:
 *   - localStorage  → auto-save + recent projects list
 *   - Blob API      → file download (.json)
 *   - FileReader    → file import (.json)
 *   - Blockly.serialization.workspaces API → block tree
 */

import * as Blockly from 'blockly/core';

// ─── Types ───────────────────────────────────────────────────────────────────

export type BlocksPayload = ReturnType<typeof Blockly.serialization.workspaces.save>;

export interface LocalProject {
  name: string;
  blocks: BlocksPayload | null;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

// ─── Storage keys ────────────────────────────────────────────────────────────

const KEY_AUTOSAVE = 'autosave_project';
const KEY_RECENT = 'recent_projects';
const MAX_RECENT = 5;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function now(): string {
  return new Date().toISOString();
}

export function blankProject(): LocalProject {
  const ts = now();
  return { name: 'Untitled Project', blocks: null, createdAt: ts, updatedAt: ts };
}

// ─── Auto-save ───────────────────────────────────────────────────────────────

/**
 * Persist the current project to localStorage. Called on every workspace change.
 */
export function autosave(project: LocalProject): void {
  try {
    localStorage.setItem(KEY_AUTOSAVE, JSON.stringify({ ...project, updatedAt: now() }));
  } catch {
    // Storage quota exceeded — silently ignore.
  }
}

/**
 * Load the last auto-saved project. Returns null if nothing was saved.
 */
export function loadAutosave(): LocalProject | null {
  try {
    const raw = localStorage.getItem(KEY_AUTOSAVE);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return isLocalProject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Remove the auto-save entry (e.g. after the user explicitly creates a new project). */
export function clearAutosave(): void {
  localStorage.removeItem(KEY_AUTOSAVE);
}

// ─── Recent projects ──────────────────────────────────────────────────────────

/**
 * Read the recent projects list from localStorage.
 */
export function loadRecent(): LocalProject[] {
  try {
    const raw = localStorage.getItem(KEY_RECENT);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isLocalProject);
  } catch {
    return [];
  }
}

/**
 * Push a project onto the recent list (deduplicated by name, max MAX_RECENT).
 */
export function pushRecent(project: LocalProject): void {
  try {
    const entry: LocalProject = { ...project, updatedAt: now() };
    const existing = loadRecent().filter((p) => p.name !== entry.name);
    const next = [entry, ...existing].slice(0, MAX_RECENT);
    localStorage.setItem(KEY_RECENT, JSON.stringify(next));
  } catch {
    // Storage quota — silently ignore.
  }
}

// ─── Blockly workspace helpers ────────────────────────────────────────────────

/**
 * Serialize a Blockly workspace to a plain-object blocks payload.
 */
export function serializeBlocks(workspace: Blockly.Workspace): BlocksPayload {
  return Blockly.serialization.workspaces.save(workspace);
}

/**
 * Load a blocks payload into a workspace (clears first).
 */
export function loadBlocks(workspace: Blockly.Workspace, blocks: BlocksPayload): void {
  workspace.clear();
  Blockly.serialization.workspaces.load(blocks, workspace);
}

/**
 * Clear a workspace and add only the default `robot_when_start` starter block.
 */
export function resetWorkspace(workspace: Blockly.Workspace): void {
  workspace.clear();
  const startBlock = (workspace as Blockly.WorkspaceSvg).newBlock('robot_when_start');
  startBlock.initSvg();
  (startBlock as Blockly.BlockSvg).render();
  startBlock.moveBy(40, 40);
}

// ─── File download (Save) ─────────────────────────────────────────────────────

/**
 * Download a project as a .json file to the user's default Downloads folder.
 */
export function downloadProjectFile(project: LocalProject): void {
  const filename = `${sanitizeFilename(project.name)}.json`;
  const content = JSON.stringify(project, null, 2);
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// ─── File import (Load) ───────────────────────────────────────────────────────

/**
 * Open a file picker and resolve with the parsed project on success.
 * Rejects with an Error on bad format or parse failure.
 */
export function importProjectFile(): Promise<LocalProject> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';

    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        reject(new Error('No file selected.'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result as string) as unknown;
          if (!isLocalProject(parsed)) {
            reject(new Error('Invalid project file: missing required fields.'));
            return;
          }
          resolve(parsed);
        } catch {
          reject(new Error('File is not valid JSON.'));
        }
      };
      reader.readAsText(file);
    };

    // If the user closes the dialog without picking a file the onchange
    // never fires — this is acceptable (nothing happens).
    input.click();
  });
}

// ─── Validation ──────────────────────────────────────────────────────────────

function isLocalProject(value: unknown): value is LocalProject {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.name === 'string' &&
    'blocks' in obj &&
    typeof obj.createdAt === 'string' &&
    typeof obj.updatedAt === 'string'
  );
}

function sanitizeFilename(name: string): string {
  const stripped = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '').trim();
  return stripped.length > 0 ? stripped : 'project';
}
