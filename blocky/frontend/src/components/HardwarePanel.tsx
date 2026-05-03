import { Cable, CircleDot, Plug, RefreshCcw, Unplug, Wifi } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { SimulationCommand } from '../simulation/types';
import {
  connectHardware,
  disconnectHardware,
  executeOnHardware,
  getHardwareStatus,
  listPorts,
  openHardwareSocket,
  type ConnectRequest,
  type HardwareMode,
} from '../services/hardwareApi';

type HardwarePanelProps = {
  code: string;
  onCommandsReceived: (cmds: SimulationCommand[]) => void;
};

// ---------------------------------------------------------------------------
// HardwarePanel
// ---------------------------------------------------------------------------

export function HardwarePanel({ code, onCommandsReceived }: HardwarePanelProps) {
  const [mode, setMode] = useState<HardwareMode>('simulation');
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [executing, setExecuting] = useState(false);

  // Arduino fields
  const [ports, setPorts] = useState<string[]>([]);
  const [selectedPort, setSelectedPort] = useState('');
  const [baud, setBaud] = useState('9600');

  // ESP32 fields
  const [esp32Host, setEsp32Host] = useState('');
  const [esp32Port, setEsp32Port] = useState('80');

  // Live event log
  const [log, setLog] = useState<string[]>([]);
  const logRef = useRef<HTMLUListElement | null>(null);

  // WebSocket cleanup function
  const closeSocketRef = useRef<(() => void) | null>(null);

  // ------------------------------------------------------------------
  // Scroll log to bottom automatically
  // ------------------------------------------------------------------
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [log]);

  // ------------------------------------------------------------------
  // Sync status on mount
  // ------------------------------------------------------------------
  useEffect(() => {
    getHardwareStatus()
      .then((s) => {
        setMode(s.mode);
        setConnected(s.connected);
      })
      .catch(() => {/* backend not running yet – ignore */});
  }, []);

  // ------------------------------------------------------------------
  // WebSocket — open when in hardware mode, close otherwise
  // ------------------------------------------------------------------
  const openSocket = useCallback(() => {
    if (closeSocketRef.current) closeSocketRef.current();

    closeSocketRef.current = openHardwareSocket(
      (cmd) => {
        onCommandsReceived([cmd]);
        setLog((prev) => [...prev, formatCmd(cmd)]);
      },
      (status) => addLog(`WS: ${status}`),
    );
  }, [onCommandsReceived]);

  useEffect(() => {
    return () => {
      closeSocketRef.current?.();
    };
  }, []);

  // ------------------------------------------------------------------
  // Load serial ports when switching to Arduino mode
  // ------------------------------------------------------------------
  useEffect(() => {
    if (mode === 'arduino') {
      listPorts()
        .then((r) => setPorts(r.ports))
        .catch(() => setPorts([]));
    }
  }, [mode]);

  // ------------------------------------------------------------------
  // Handlers
  // ------------------------------------------------------------------

  async function handleConnect() {
    setConnecting(true);
    addLog('Connecting…');

    let payload: ConnectRequest;

    if (mode === 'simulation') {
      payload = { mode: 'simulation' };
    } else if (mode === 'arduino') {
      payload = { mode: 'arduino', port: selectedPort || ports[0] || 'COM3', baud: parseInt(baud) || 9600 };
    } else {
      if (!esp32Host.trim()) {
        addLog('Error: IP address / hostname is required for ESP32 mode.');
        setConnecting(false);
        return;
      }
      payload = { mode: 'esp32', host: esp32Host.trim(), esp32_port: parseInt(esp32Port) || 80 };
    }

    try {
      const resp = await connectHardware(payload);
      setConnected(resp.ok);
      addLog(resp.message);
      if (resp.ok && mode !== 'simulation') openSocket();
    } catch (err: unknown) {
      setConnected(false);
      const raw = err instanceof Error ? err.message : String(err);
      // Trim verbose driver tracebacks – first sentence is enough.
      const short = raw.split('\n')[0].slice(0, 160);
      addLog(`Error: ${short}`);
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    closeSocketRef.current?.();
    closeSocketRef.current = null;
    try {
      const resp = await disconnectHardware();
      addLog(resp.message);
    } catch {
      addLog('Disconnected (locally).');
    }
    setConnected(false);
    setMode('simulation');
  }

  async function handleExecute() {
    setExecuting(true);
    addLog('Executing…');
    try {
      const resp = await executeOnHardware(code);
      onCommandsReceived(resp.commands);
      addLog(resp.ok ? `Done (${resp.mode}) — ${resp.commands.length} command(s).` : `Error: ${resp.error}`);
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : String(err);
      addLog(`Error: ${raw.slice(0, 160)}`);
    } finally {
      setExecuting(false);
    }
  }

  function handleRefreshPorts() {
    listPorts().then((r) => setPorts(r.ports)).catch(() => setPorts([]));
  }

  function addLog(msg: string) {
    setLog((prev) => [...prev.slice(-99), msg]);
  }

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  const statusColour = connected
    ? mode === 'simulation'
      ? '#3f7cac'
      : '#16a34a'
    : '#ef4444';

  return (
    <section className="panel hardware-panel" aria-label="Hardware integration">
      <div className="panel-header">
        <h2>
          <Cable size={16} style={{ verticalAlign: 'middle', marginRight: 5 }} />
          Hardware
        </h2>
        <span className="hw-status-badge" style={{ background: statusColour }}>
          <CircleDot size={12} />
          {connected ? (mode === 'simulation' ? 'Simulation' : `${mode} • connected`) : 'Disconnected'}
        </span>
      </div>

      {/* Mode selector */}
      <div className="hw-mode-tabs" role="tablist" aria-label="Hardware mode">
        {(['simulation', 'arduino', 'esp32'] as HardwareMode[]).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            className={`hw-tab${mode === m ? ' hw-tab--active' : ''}`}
            onClick={() => setMode(m)}
            disabled={connected && mode !== m}
          >
            {m === 'simulation' && <CircleDot size={14} />}
            {m === 'arduino' && <Plug size={14} />}
            {m === 'esp32' && <Wifi size={14} />}
            {m.charAt(0).toUpperCase() + m.slice(1)}
          </button>
        ))}
      </div>

      {/* Arduino fields */}
      {mode === 'arduino' && (
        <div className="hw-fields">
          <label className="hw-label">
            Serial port
            <div className="hw-port-row">
              <select
                className="hw-select"
                value={selectedPort}
                onChange={(e) => setSelectedPort(e.target.value)}
              >
                {ports.length === 0 && <option value="">No ports detected</option>}
                {ports.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <button className="hw-icon-btn" title="Refresh ports" onClick={handleRefreshPorts}>
                <RefreshCcw size={14} />
              </button>
            </div>
          </label>
          <label className="hw-label">
            Baud rate
            <select className="hw-select" value={baud} onChange={(e) => setBaud(e.target.value)}>
              {['9600', '19200', '38400', '57600', '115200'].map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* ESP32 fields */}
      {mode === 'esp32' && (
        <div className="hw-fields">
          <label className="hw-label">
            IP address / hostname
            <input
              className="hw-input"
              type="text"
              placeholder="192.168.1.42"
              value={esp32Host}
              onChange={(e) => setEsp32Host(e.target.value)}
            />
          </label>
          <label className="hw-label">
            HTTP port
            <input
              className="hw-input hw-input--short"
              type="number"
              min={1}
              max={65535}
              value={esp32Port}
              onChange={(e) => setEsp32Port(e.target.value)}
            />
          </label>
        </div>
      )}

      {/* Connect / Disconnect */}
      <div className="button-row" style={{ marginTop: 8 }}>
        {!connected ? (
          <button onClick={handleConnect} disabled={connecting}>
            <Plug size={14} />
            {connecting ? 'Connecting…' : 'Connect'}
          </button>
        ) : (
          <button onClick={handleDisconnect} className="hw-danger-btn">
            <Unplug size={14} />
            Disconnect
          </button>
        )}
        <button onClick={handleExecute} disabled={executing || !code.trim()}>
          {executing ? 'Running…' : mode === 'simulation' ? 'Execute (Sim)' : 'Execute on Hardware'}
        </button>
      </div>

      {/* Live event log */}
      <div className="hw-log-container">
        <div className="hw-log-header">
          <span>Event log</span>
          <button className="hw-icon-btn" title="Clear log" onClick={() => setLog([])}>
            <RefreshCcw size={12} />
          </button>
        </div>
        <ul className="hw-log" ref={logRef}>
          {log.length === 0
            ? <li className="hw-log-empty">No events yet.</li>
            : log.map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCmd(cmd: SimulationCommand): string {
  const args = cmd.args ? Object.entries(cmd.args).map(([k, v]) => `${k}=${v}`).join(', ') : '';
  return args ? `→ ${cmd.name}(${args})` : `→ ${cmd.name}()`;
}
