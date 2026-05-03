import { Download, FilePlus, FolderOpen, Pencil } from 'lucide-react';

type ProjectBarProps = {
  projectName: string;
  updatedAt: string;
  onRename: (name: string) => void;
  onNew: () => void;
  onSave: () => void;
  onLoad: () => void;
};

export function ProjectBar({ projectName, updatedAt, onRename, onNew, onSave, onLoad }: ProjectBarProps) {
  const lastSaved = new Date(updatedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="project-bar">
      <div className="pb-name-group">
        <Pencil size={14} className="pb-name-icon" />
        <input
          className="pb-name-input"
          aria-label="Project name"
          value={projectName}
          onChange={(e) => onRename(e.target.value)}
          spellCheck={false}
        />
        <span className="pb-autosave-label" title={`Auto-saved at ${lastSaved}`}>
          Auto-saved {lastSaved}
        </span>
      </div>

      <div className="pb-action-group">
        <button
          className="pb-btn--ghost"
          title="New project"
          aria-label="New project"
          onClick={onNew}
        >
          <FilePlus size={16} />
          New
        </button>
        <button
          title="Save project as .json file"
          aria-label="Save project"
          onClick={onSave}
        >
          <Download size={16} />
          Save
        </button>
        <button
          className="pb-btn--outline"
          title="Load project from .json file"
          aria-label="Load project"
          onClick={onLoad}
        >
          <FolderOpen size={16} />
          Open
        </button>
      </div>
    </div>
  );
}
