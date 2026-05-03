import { useEffect, useRef } from 'react';
import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as En from 'blockly/msg/en';

import { toolbox } from '../blocks/toolbox';

// Apply English locale strings so built-in blocks (controls_repeat_ext, controls_if,
// etc.) resolve their %{BKY_…} message placeholders before any block is instantiated.
Blockly.setLocale(En);

type BlocklyEditorProps = {
  onReady: (workspace: Blockly.WorkspaceSvg) => void;
  onChange: (workspace: Blockly.WorkspaceSvg) => void;
};

export function BlocklyEditor({ onReady, onChange }: BlocklyEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);

  useEffect(() => {
    if (!containerRef.current || workspaceRef.current) return;

    const workspace = Blockly.inject(containerRef.current, {
      toolbox,
      grid: { spacing: 24, length: 3, colour: '#d6dde7', snap: true },
      trashcan: true,
      renderer: 'zelos',
      zoom: {
        controls: true,
        wheel: true,
        startScale: 0.9,
        maxScale: 1.4,
        minScale: 0.5
      }
    });

    const startBlock = workspace.newBlock('robot_when_start');
    startBlock.initSvg();
    startBlock.render();
    startBlock.moveBy(40, 40);

    workspace.addChangeListener((event) => {
      if (event.isUiEvent) return;
      onChange(workspace);
    });

    workspaceRef.current = workspace;
    onReady(workspace);

    const handleResize = () => Blockly.svgResize(workspace);
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      workspace.dispose();
      workspaceRef.current = null;
    };
  }, [onChange, onReady]);

  return <div ref={containerRef} className="blockly-host" />;
}
