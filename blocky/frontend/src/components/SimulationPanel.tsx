import { RotateCcw, Square, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { SimulationEngine } from '../simulation/engine';
import { parsePythonToSimulationCommands } from '../simulation/parser';
import type { SimulationCommand } from '../simulation/types';

type SimulationPanelProps = {
  code: string;
  backendCommands: SimulationCommand[];
  onExecute: () => void;
};

export function SimulationPanel({ code, backendCommands, onExecute }: SimulationPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SimulationEngine | null>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new SimulationEngine(canvasRef.current);
    engineRef.current = engine;
    engine.render();
    return () => engine.stop();
  }, []);

  useEffect(() => {
    if (backendCommands.length > 0) {
      engineRef.current?.load(backendCommands);
      engineRef.current?.run(() => setRunning(false));
      setRunning(true);
    }
  }, [backendCommands]);

  function runSimulation() {
    const commands = parsePythonToSimulationCommands(code);
    engineRef.current?.load(commands);
    engineRef.current?.run(() => setRunning(false));
    setRunning(true);
  }

  function stopSimulation() {
    engineRef.current?.stop();
    setRunning(false);
  }

  function resetSimulation() {
    engineRef.current?.reset();
    setRunning(false);
  }

  return (
    <section className="panel simulation-panel" aria-label="Robot simulation">
      <div className="panel-header">
        <h2>Simulation</h2>
        <div className="button-row">
          <button onClick={runSimulation} disabled={running} title="Run simulation" aria-label="Run simulation">
            <Play size={18} />
            Run
          </button>
          <button onClick={stopSimulation} title="Stop simulation" aria-label="Stop simulation">
            <Square size={18} />
            Stop
          </button>
          <button onClick={resetSimulation} title="Reset simulation" aria-label="Reset simulation">
            <RotateCcw size={18} />
            Reset
          </button>
        </div>
      </div>
      <canvas ref={canvasRef} width={620} height={360} />
      <button className="execute-button" onClick={onExecute}>
        Execute Python on Backend
      </button>
    </section>
  );
}
