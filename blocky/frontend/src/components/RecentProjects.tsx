import { ChevronDown, Clock, FolderOpen } from 'lucide-react';
import { useState } from 'react';
import type { LocalProject } from '../utils/projectManager';

type RecentProjectsProps = {
  projects: LocalProject[];
  onLoad: (project: LocalProject) => void;
};

export function RecentProjects({ projects, onLoad }: RecentProjectsProps) {
  const [open, setOpen] = useState(false);

  if (projects.length === 0) return null;

  return (
    <div className="recent-projects">
      <button
        className="rp-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="rp-toggle-label">
          <Clock size={14} />
          Recent Projects
          <span className="rp-count">{projects.length}</span>
        </span>
        <ChevronDown
          size={16}
          style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
        />
      </button>

      {open && (
        <ul className="rp-list" role="list">
          {projects.map((proj) => (
            <li key={`${proj.name}-${proj.updatedAt}`} className="rp-item">
              <button
                className="rp-load-btn"
                title={`Load "${proj.name}"`}
                onClick={() => onLoad(proj)}
              >
                <FolderOpen size={14} />
                <span className="rp-name">{proj.name}</span>
                <span className="rp-time">
                  {new Date(proj.updatedAt).toLocaleDateString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
