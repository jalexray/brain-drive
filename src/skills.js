import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { resolveProjectRoot } from './install.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const SKILLS_DIR = join(__dirname, '..', 'skills');

const SUMMARIES = {
  'drive-init': 'Create a BrainDrive, add a project, connect a repository, upgrade START HERE',
  'drive-checkin': 'Load context at the start of a session',
  'drive-work': 'List, add, claim and update work items',
  'drive-checkout': 'Record the session for whoever comes next',
  'drive-routine': 'Define a recurring task for an agent',
  'drive-run': 'Run the routines that are due (the loop)',
  'drive-chief': 'Chief of staff: tie daily work to goals, brief the owner',
};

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
    console.log(`  ${installed.has(name) ? '[x]' : '[ ]'} ${name.padEnd(15)} ${describe(name)}`);
  }
  console.log('');
}

function describe(name) {
  return SUMMARIES[name] || '';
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
