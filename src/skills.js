import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { dirname, join, relative, resolve } from 'path';
import { fileURLToPath } from 'url';
import { resolveProjectRoot } from './install.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
export const SKILLS_DIR = join(__dirname, '..', 'skills');

const SKILL_TEMPLATE = join(__dirname, '..', 'templates', 'skill.md');
const INSTALL_DIR = join('.claude', 'skills');

// Skills this package ships are named drive-<something>, and `update` replaces
// those folders. A person's own skills take any other name.
const SHIPPED_PREFIX = 'drive-';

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

/**
 * Skills in <projectRoot>/.claude/skills/ that this package did not ship.
 */
export function ownSkills(projectRoot) {
  const targetRoot = join(projectRoot, INSTALL_DIR);
  if (!existsSync(targetRoot)) return [];
  const shipped = new Set(availableSkills());
  return readdirSync(targetRoot)
    .filter((name) => !shipped.has(name) && existsSync(join(targetRoot, name, 'SKILL.md')))
    .sort();
}

/**
 * One line about a skill: the first heading of its SKILL.md. There is no
 * registry to keep in step. A skill is its folder.
 */
export function skillTitle(skillDir) {
  const path = join(skillDir, 'SKILL.md');
  if (!existsSync(path)) return '';
  const match = readFileSync(path, 'utf-8').match(/^# (.+)$/m);
  return match ? match[1].trim() : '';
}

export function listSkills(flags) {
  const projectRoot = resolveProjectRoot(flags);
  const installed = new Set(installedSkills(projectRoot));
  const shipped = availableSkills();
  const own = ownSkills(projectRoot);
  const width = Math.max(...[...shipped, ...own].map((name) => name.length)) + 2;

  console.log(`\nBrainDrive skills (in ${projectRoot}):`);
  for (const name of shipped) {
    console.log(`  ${installed.has(name) ? '[x]' : '[ ]'} ${name.padEnd(width)}${skillTitle(join(SKILLS_DIR, name))}`);
  }

  if (own.length) {
    console.log('\nYour own skills ("brain-drive update" leaves these alone):');
    for (const name of own) {
      console.log(`      ${name.padEnd(width)}${skillTitle(join(projectRoot, INSTALL_DIR, name))}`);
    }
  }
  console.log('');
}

/**
 * Start a new skill from the template: <projectRoot>/.claude/skills/<name>/SKILL.md,
 * or <projectRoot>/<--into>/<name>/SKILL.md. Never replaces an existing folder.
 */
export function newSkill(name, flags) {
  const projectRoot = resolveProjectRoot(flags);
  const into = typeof flags.into === 'string' ? flags.into : INSTALL_DIR;
  const targetRoot = resolve(projectRoot, into);
  const installsHere = targetRoot === resolve(projectRoot, INSTALL_DIR);

  const problem = nameProblem(name, { installsHere });
  if (problem) {
    console.error(problem);
    process.exitCode = 1;
    return;
  }

  const dest = join(targetRoot, name);
  if (existsSync(dest)) {
    console.error(`${relative(projectRoot, dest) || dest} already exists. Nothing was changed.`);
    process.exitCode = 1;
    return;
  }

  const text = readFileSync(SKILL_TEMPLATE, 'utf-8')
    .replaceAll('{{NAME}}', name)
    .replaceAll('{{TITLE}}', titleFromName(name));
  mkdirSync(dest, { recursive: true });
  writeFileSync(join(dest, 'SKILL.md'), text);

  const shown = join(relative(projectRoot, dest) || dest, 'SKILL.md');
  console.log(`\nCreated ${shown}\n`);
  console.log('Next:');
  console.log('  1. Write the description at the top of the file. Agents choose a skill from that');
  console.log('     line alone, so say what the skill does and when to use it.');
  console.log('  2. Replace the text in square brackets with your steps. The opening section, which');
  console.log('     sends the agent to START HERE, stays as it is.');
  console.log(`  3. Ask your agent to use the ${name} skill, and adjust the steps where it hesitates.\n`);
}

function nameProblem(name, { installsHere }) {
  if (typeof name !== 'string' || !name || name.startsWith('--')) {
    return 'Give the skill a name: brain-drive new-skill <name>, for example "brain-drive new-skill investor-update".';
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) {
    return `"${name}" cannot be a skill name. Use lowercase letters, digits and single hyphens, 64 characters at most.`;
  }
  if (/claude|anthropic/.test(name)) {
    return `"${name}" cannot be a skill name: the Claude app refuses names that contain "claude" or "anthropic".`;
  }
  if (installsHere && name.startsWith(SHIPPED_PREFIX)) {
    return (
      `Names that begin with "${SHIPPED_PREFIX}" are kept for the skills BrainDrive ships, and "brain-drive update" ` +
      `replaces those folders. Choose another name, such as "${name.slice(SHIPPED_PREFIX.length) || 'investor-update'}".`
    );
  }
  return null;
}

function titleFromName(name) {
  const words = (name.startsWith(SHIPPED_PREFIX) ? name.slice(SHIPPED_PREFIX.length) : name).replaceAll('-', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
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
