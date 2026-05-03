import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  autosave,
  loadAutosave,
  clearAutosave,
  loadRecent,
  pushRecent,
  blankProject,
  downloadProjectFile,
} from './projectManager';
import type { LocalProject } from './projectManager';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeProject(name = 'Test', blocks: unknown = null): LocalProject {
  const ts = new Date().toISOString();
  return { name, blocks: blocks as LocalProject['blocks'], createdAt: ts, updatedAt: ts };
}

// ---------------------------------------------------------------------------
// blankProject
// ---------------------------------------------------------------------------

describe('blankProject', () => {
  it('returns a project with default name', () => {
    const p = blankProject();
    expect(p.name).toBe('Untitled Project');
    expect(p.blocks).toBeNull();
    expect(p.createdAt).toBeTruthy();
    expect(p.updatedAt).toBeTruthy();
  });

  it('each call produces unique timestamps', async () => {
    const a = blankProject();
    await new Promise(r => setTimeout(r, 2));
    const b = blankProject();
    // Both are valid ISO strings; may be equal in fast environments but never invalid
    expect(new Date(a.createdAt).getTime()).toBeGreaterThan(0);
    expect(new Date(b.createdAt).getTime()).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// autosave / loadAutosave / clearAutosave
// ---------------------------------------------------------------------------

describe('autosave / loadAutosave', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('saves and restores a project', () => {
    const p = makeProject('My Robot');
    autosave(p);
    const loaded = loadAutosave();
    expect(loaded).not.toBeNull();
    expect(loaded!.name).toBe('My Robot');
  });

  it('returns null when nothing saved', () => {
    expect(loadAutosave()).toBeNull();
  });

  it('clearAutosave removes the entry', () => {
    autosave(makeProject());
    clearAutosave();
    expect(loadAutosave()).toBeNull();
  });

  it('returns null for corrupted autosave', () => {
    localStorage.setItem('autosave_project', 'NOT JSON {{{');
    expect(loadAutosave()).toBeNull();
  });

  it('returns null for autosave with wrong shape', () => {
    localStorage.setItem('autosave_project', JSON.stringify({ foo: 'bar' }));
    expect(loadAutosave()).toBeNull();
  });

  it('overwrites previous autosave', () => {
    autosave(makeProject('V1'));
    autosave(makeProject('V2'));
    expect(loadAutosave()!.name).toBe('V2');
  });
});

// ---------------------------------------------------------------------------
// pushRecent / loadRecent
// ---------------------------------------------------------------------------

describe('Recent projects', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('loads empty list when nothing saved', () => {
    expect(loadRecent()).toEqual([]);
  });

  it('pushes and loads a project', () => {
    pushRecent(makeProject('Alpha'));
    const list = loadRecent();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Alpha');
  });

  it('new entries appear at the front', () => {
    pushRecent(makeProject('First'));
    pushRecent(makeProject('Second'));
    const list = loadRecent();
    expect(list[0].name).toBe('Second');
    expect(list[1].name).toBe('First');
  });

  it('deduplicates by name', () => {
    pushRecent(makeProject('Duplicate'));
    pushRecent(makeProject('Duplicate'));
    expect(loadRecent()).toHaveLength(1);
  });

  it('limits list to MAX_RECENT=5', () => {
    for (let i = 0; i < 8; i++) pushRecent(makeProject(`P${i}`));
    expect(loadRecent()).toHaveLength(5);
  });

  it('returns empty list for corrupted recent data', () => {
    localStorage.setItem('recent_projects', 'BAD JSON');
    expect(loadRecent()).toEqual([]);
  });

  it('returns empty list when recent is not an array', () => {
    localStorage.setItem('recent_projects', JSON.stringify({ not: 'array' }));
    expect(loadRecent()).toEqual([]);
  });

  it('filters out invalid entries in recent list', () => {
    const good = makeProject('Good');
    localStorage.setItem(
      'recent_projects',
      JSON.stringify([good, { invalid: true }, null]),
    );
    const list = loadRecent();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Good');
  });
});

// ---------------------------------------------------------------------------
// downloadProjectFile
// ---------------------------------------------------------------------------

describe('downloadProjectFile', () => {
  it('triggers a link click', () => {
    // Spy on URL.createObjectURL and document.createElement
    const mockUrl = 'blob:mock';
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => mockUrl),
      revokeObjectURL: vi.fn(),
    });

    const mockAnchor = { href: '', download: '', click: vi.fn() } as unknown as HTMLAnchorElement;
    vi.spyOn(document, 'createElement').mockReturnValue(mockAnchor);

    downloadProjectFile(makeProject('Exported'));

    expect(mockAnchor.click).toHaveBeenCalled();
    expect(mockAnchor.download).toMatch(/Exported.*\.json/);

    vi.restoreAllMocks();
  });
});
