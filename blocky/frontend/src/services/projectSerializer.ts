import * as Blockly from 'blockly/core';

export function serializeWorkspace(workspace: Blockly.Workspace) {
  return Blockly.serialization.workspaces.save(workspace);
}

export function deserializeWorkspace(workspace: Blockly.Workspace, payload: unknown) {
  workspace.clear();
  Blockly.serialization.workspaces.load(payload, workspace);
}
