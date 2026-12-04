import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { resolveProjectRoot } from './install.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const SKILLS_DIR = join(__dirname, '..', 'skills');

/**
 * Names of the skills this package ships, in a stable order.
 */
export function availableSkills() {
  return readdirSync(SKILLS_DIR)
    .filter((name) => existsSync(join(SKILLS_DIR, name, 'SKILL.md')))
    .sort();
}

/**
 * Copy the package's skills into <projectRoot>/.claude/skills/.
 * Existing skill folders are left alone unless `overwrite` is set.
 * Returns { installed, skipped }.
 */
export function installSkills(projectRoot, { overwrite = false } = {}) {
  const targetRoot = join(projectRoot, '.claude', 'skills');
  const installed = [];
  const skipped = [];

  for (const name of availableSkills()) {
    const dest = join(targetRoot, name);
    if (existsSync(dest) && !overwrite) {
      skipped.push(name);
      continue;
    }
    copyDir(join(SKILLS_DIR, name), dest);
    installed.push(name);
  }

  return { installed, skipped };
}

export function installedSkills(projectRoot) {
  const targetRoot = join(projectRoot, '.claude', 'skills');
  return availableSkills().filter((name) => existsSync(join(targetRoot, name, 'SKILL.md')));
}

export function listSkills(flags) {
  const projectRoot = resolveProjectRoot(flags);
  const installed = new Set(installedSkills(projectRoot));

  console.log(`\nBrainDrive skills (in ${projectRoot}):`);
  for (const name of availableSkills()) {
    console.log(`  ${installed.has(name) ? '[x]' : '[ ]'} ${name}  ${describe(name)}`);
  }
  console.log('');
}

function describe(name) {
  const text = readFileSync(join(SKILLS_DIR, name, 'SKILL.md'), 'utf-8');
  const match = text.match(/^description:\s*(.+)$/m);
  if (!match) return '';
  const first = match[1].split(/(?<=\.)\s/)[0];
  return first.length > 90 ? first.slice(0, 87) + '...' : first;
}

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src)) {
    const from = join(src, entry);
    const to = join(dest, entry);
    if (statSync(from).isDirectory()) {
      copyDir(from, to);
    } else {
      writeFileSync(to, readFileSync(from));
    }
  }
}
