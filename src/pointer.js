import { existsSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = join(__dirname, '..', 'templates', 'brain-drive.yaml');

export const POINTER_FILE = 'brain-drive.yaml';
export const POINTER_KEYS = ['start_here', 'tracker', 'project'];

/**
 * Read brain-drive.yaml. The file is flat `key: "value"` lines, so a full YAML
 * parser is not needed. Returns null if the file does not exist.
 */
export function readPointer(projectRoot) {
  const path = join(projectRoot, POINTER_FILE);
  if (!existsSync(path)) return null;

  const values = {};
  for (const line of readFileSync(path, 'utf-8').split('\n')) {
    const match = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (!match) continue;
    values[match[1]] = unquote(match[2].trim());
  }
  return values;
}

/**
 * Write brain-drive.yaml from the template, filling in the given values.
 */
export function writePointer(projectRoot, values) {
  const content = readFileSync(TEMPLATE, 'utf-8')
    .replaceAll('{{START_HERE}}', escape(values.start_here))
    .replaceAll('{{TRACKER}}', escape(values.tracker))
    .replaceAll('{{PROJECT}}', escape(values.project));
  writeFileSync(join(projectRoot, POINTER_FILE), content);
}

/**
 * Map CLI flags (--start-here, --tracker, --project) to pointer keys.
 * Only flags that were given a value appear in the result.
 */
export function pointerValuesFromFlags(flags) {
  const values = {};
  if (typeof flags['start-here'] === 'string') values.start_here = flags['start-here'];
  if (typeof flags.tracker === 'string') values.tracker = flags.tracker;
  if (typeof flags.project === 'string') values.project = flags.project;
  return values;
}

function unquote(value) {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return value;
}

function escape(value) {
  return String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}
