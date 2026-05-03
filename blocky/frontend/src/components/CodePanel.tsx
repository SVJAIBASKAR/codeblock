import { Download, FolderSearch, Cpu, FileCode } from 'lucide-react';
import { useState } from 'react';
import { canPickSaveLocation, downloadPythonCode, downloadArduinoCode } from '../services/fileDownload';

type Lang = 'python' | 'arduino';

type CodePanelProps = {
  code: string;
  arduinoCode: string;
  projectName: string;
};

export function CodePanel({ code, arduinoCode, projectName }: CodePanelProps) {
  const [lang, setLang] = useState<Lang>('python');

  const activeCode = lang === 'python' ? code : arduinoCode;
  const isPlaceholder = activeCode.startsWith('# Add blocks') || activeCode.startsWith('// Add blocks');

  return (
    <section className="panel code-panel" aria-label="Generated code">
      <div className="panel-header">
        {/* Language toggle */}
        <div className="cp-lang-tabs" role="tablist" aria-label="Code language">
          <button
            role="tab"
            aria-selected={lang === 'python'}
            className={`cp-lang-tab${lang === 'python' ? ' cp-lang-tab--active' : ''}`}
            onClick={() => setLang('python')}
          >
            <FileCode size={13} />
            Python
          </button>
          <button
            role="tab"
            aria-selected={lang === 'arduino'}
            className={`cp-lang-tab${lang === 'arduino' ? ' cp-lang-tab--active' : ''}`}
            onClick={() => setLang('arduino')}
          >
            <Cpu size={13} />
            Arduino
          </button>
        </div>

        {/* Download buttons */}
        <div className="button-row">
          {lang === 'python' ? (
            <>
              <button
                className="cp-btn"
                disabled={isPlaceholder}
                title="Download .py (direct)"
                onClick={() => downloadPythonCode(code, projectName, false)}
              >
                <Download size={14} />
                Download .py
              </button>
              {canPickSaveLocation && (
                <button
                  className="cp-btn cp-btn--saveas"
                  disabled={isPlaceholder}
                  title="Save As… (choose location)"
                  onClick={() => downloadPythonCode(code, projectName, true)}
                >
                  <FolderSearch size={14} />
                  Save As…
                </button>
              )}
            </>
          ) : (
            <>
              <button
                className="cp-btn cp-btn--arduino"
                disabled={isPlaceholder}
                title="Download .ino (direct)"
                onClick={() => downloadArduinoCode(arduinoCode, projectName, false)}
              >
                <Download size={14} />
                Download .ino
              </button>
              {canPickSaveLocation && (
                <button
                  className="cp-btn cp-btn--saveas"
                  disabled={isPlaceholder}
                  title="Save As… (choose location)"
                  onClick={() => downloadArduinoCode(arduinoCode, projectName, true)}
                >
                  <FolderSearch size={14} />
                  Save As…
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <pre>{activeCode}</pre>
    </section>
  );
}
