import { useState } from 'react';
import * as Blockly from 'blockly/core';
import { ChevronDown, ChevronUp, FolderOpen, Play } from 'lucide-react';

import { SAMPLE_PROJECTS, type Difficulty, type SampleProject } from '../data/sampleProjects';
import { deserializeWorkspace } from '../services/projectSerializer';

interface Props {
  workspace: Blockly.WorkspaceSvg | null;
  onRun: (code: string) => void;
}

const DIFFICULTY_CLASS: Record<Difficulty, string> = {
  Beginner: 'sp-badge--beginner',
  Intermediate: 'sp-badge--intermediate',
  Advanced: 'sp-badge--advanced',
  Expert: 'sp-badge--expert',
};

export function SampleProjects({ workspace, onRun }: Props) {
  const [open, setOpen] = useState(false);

  function loadProject(proj: SampleProject) {
    if (!workspace) return;
    deserializeWorkspace(workspace, proj.blocks);
  }

  function runProject(proj: SampleProject) {
    loadProject(proj);
    onRun(proj.code);
  }

  return (
    <div className="sample-projects">
      <button
        className="sp-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="sp-toggle-label">
          Sample Projects
          <span className="sp-count">{SAMPLE_PROJECTS.length}</span>
        </span>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {open && (
        <div className="sp-shelf" role="list">
          {SAMPLE_PROJECTS.map((proj) => (
            <article key={proj.id} className="sp-card" role="listitem">
              <div className="sp-card-top">
                <span className={`sp-badge ${DIFFICULTY_CLASS[proj.difficulty]}`}>
                  {proj.difficulty}
                </span>
                <h3 className="sp-card-name">{proj.name}</h3>
              </div>

              <p className="sp-card-desc">{proj.description}</p>

              <div className="sp-concepts">
                {proj.concepts.map((c) => (
                  <span key={c} className="sp-concept">
                    {c}
                  </span>
                ))}
              </div>

              <div className="sp-card-actions">
                <button
                  className="sp-btn sp-btn--load"
                  onClick={() => loadProject(proj)}
                  disabled={!workspace}
                  title="Load blocks into workspace"
                >
                  <FolderOpen size={14} />
                  Load
                </button>
                <button
                  className="sp-btn sp-btn--run"
                  onClick={() => runProject(proj)}
                  disabled={!workspace}
                  title="Load blocks and execute"
                >
                  <Play size={14} />
                  Run
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
