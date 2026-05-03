/**
 * Download helpers using the Blob API with an optional fallback to the
 * File System Access API (showSaveFilePicker) so users can choose where
 * the file lands, e.g. C:\Users\dell\Downloads.
 */

/** True when the browser supports the File System Access API save picker. */
export const canPickSaveLocation = typeof window !== 'undefined' &&
  typeof (window as unknown as Record<string, unknown>).showSaveFilePicker === 'function';

/**
 * Trigger a "Save As" dialog via the File System Access API.
 * Falls back to a normal Blob download when the API is unavailable or
 * the user cancels.
 */
async function saveViaFilePicker(
  content: string,
  suggestedName: string,
  mimeType: string,
  description: string,
  extensions: string[],
): Promise<void> {
  try {
    const handle = await (window as unknown as {
      showSaveFilePicker: (opts: unknown) => Promise<FileSystemFileHandle>;
    }).showSaveFilePicker({
      suggestedName,
      types: [{ description, accept: { [mimeType]: extensions } }],
    });
    const writable = await handle.createWritable();
    await writable.write(content);
    await writable.close();
  } catch (err) {
    // AbortError means the user closed the dialog — don't fall back.
    if (err instanceof Error && err.name === 'AbortError') return;
    // For any other error fall back to blob download.
    blobDownload(content, suggestedName, mimeType);
  }
}

/** Always-available Blob-based download (no location choice). */
export function blobDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  // Revoke on the next tick so the click has time to fire.
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

/** Download generated Python code as a .py file. */
export async function downloadPythonCode(
  code: string,
  projectName: string,
  saveAs = false,
): Promise<void> {
  const filename = `${sanitize(projectName)}.py`;
  if (saveAs && canPickSaveLocation) {
    await saveViaFilePicker(code, filename, 'text/x-python', 'Python files', ['.py']);
  } else {
    blobDownload(code, filename, 'text/x-python');
  }
}

/** Download generated Arduino C++ code as a .ino file. */
export async function downloadArduinoCode(
  code: string,
  projectName: string,
  saveAs = false,
): Promise<void> {
  const filename = `${sanitize(projectName)}.ino`;
  if (saveAs && canPickSaveLocation) {
    await saveViaFilePicker(code, filename, 'text/plain', 'Arduino sketch', ['.ino']);
  } else {
    blobDownload(code, filename, 'text/plain');
  }
}

/** Download Blockly workspace JSON as a .json file. */
export async function downloadProjectJson(
  workspaceJson: object,
  projectName: string,
  saveAs = false,
): Promise<void> {
  const content = JSON.stringify(workspaceJson, null, 2);
  const filename = `${sanitize(projectName)}.json`;
  if (saveAs && canPickSaveLocation) {
    await saveViaFilePicker(content, filename, 'application/json', 'JSON project files', ['.json']);
  } else {
    blobDownload(content, filename, 'application/json');
  }
}

/** Strip characters that are invalid in file names. */
function sanitize(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim() || 'project';
}
