import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';
import { SKILLS_DIR, availableSkills, installSkills, installedSkills, skillTitle } from './skills.js';
import { POINTER_FILE, pointerValuesFromFlags, readPointer, writePointer } from './pointer.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = join(__dirname, '..');
const SNIPPET = join(PACKAGE_ROOT, 'templates', 'agents-snippet.md');
const MANIFEST = join('.claude', '.brain-drive-manifest.json');
const BLOCK = /<!-- BEGIN BRAIN-DRIVE -->[\s\S]*?<!-- END BRAIN-DRIVE -->/;

/**
 * Install the skills, write the pointer file and add the BrainDrive section to
 * CLAUDE.md and AGENTS.md. Safe to run again: nothing a person wrote is
 * overwritten.
 */
export function init(flags) {
  const projectRoot = resolveProjectRoot(flags);
  console.log(`\nBrainDrive: setting up in ${projectRoot}\n`);

  // 1. Skills
  const { installed, skipped } = installSkills(projectRoot);
  if (installed.length) console.log(`  Installed skills: ${installed.join(', ')}`);
  if (skipped.length) console.log(`  Kept existing skills: ${skipped.join(', ')} (run "brain-drive update" to replace them)`);

  // 2. Pointer file
  const given = pointerValuesFromFlags(flags);
  const existing = readPointer(projectRoot);
  if (!existing) {
    writePointer(projectRoot, given);
    console.log(`  Created ${POINTER_FILE}`);
  } else if (Object.keys(given).length) {
    writePointer(projectRoot, { ...existing, ...given });
    console.log(`  Updated ${POINTER_FILE}`);
  } else {
    console.log(`  Kept existing ${POINTER_FILE}`);
  }
  warnAboutLinks(given);

  // 3. Agent instruction files
  if (!flags['no-claude-md']) addSnippet(projectRoot, 'CLAUDE.md');
  if (!flags['no-agents-md']) addSnippet(projectRoot, 'AGENTS.md');

  // 4. Manifest
  writeManifest(projectRoot);

  const pointer = readPointer(projectRoot);
  console.log('\nDone.\n');
  if (!pointer.start_here) {
    console.log('Next steps:');
    console.log('  1. In your agent, run the drive-init skill. It creates the BrainDrive folder in');
    console.log('     Google Drive, or connects this repository to one that already exists.');
    console.log(`  2. It fills in ${POINTER_FILE}. You can also set the links yourself:`);
    console.log('       brain-drive link --start-here <url> --tracker <url> --project <name>');
    console.log('  3. Start sessions with drive-checkin and end them with drive-checkout.\n');
  } else {
    console.log('Next steps:');
    console.log('  Start sessions with drive-checkin and end them with drive-checkout.\n');
  }
}

/**
 * Set or change the links in brain-drive.yaml.
 */
export function link(flags) {
  const projectRoot = resolveProjectRoot(flags);
  const given = pointerValuesFromFlags(flags);

  if (!Object.keys(given).length) {
    console.error('Nothing to link. Pass at least one of --start-here, --tracker, --project.');
    process.exitCode = 1;
    return;
  }

  const existing = readPointer(projectRoot) || {};
  writePointer(projectRoot, { ...existing, ...given });
  warnAboutLinks(given);

  const pointer = readPointer(projectRoot);
  console.log(`\nUpdated ${join(projectRoot, POINTER_FILE)}`);
  console.log(`  start_here: ${pointer.start_here || '(not set)'}`);
  console.log(`  tracker:    ${pointer.tracker || '(not set)'}`);
  console.log(`  project:    ${pointer.project || '(not set)'}\n`);
}

/**
 * Replace installed skills with this package's versions and refresh the
 * BrainDrive section of CLAUDE.md and AGENTS.md where one already exists.
 */
export function update(flags) {
  const projectRoot = resolveProjectRoot(flags);

  if (!installedSkills(projectRoot).length && !existsSync(join(projectRoot, MANIFEST))) {
    console.error(`BrainDrive is not installed in ${projectRoot}. Run "brain-drive init" first.`);
    process.exitCode = 1;
    return;
  }

  const { installed } = installSkills(projectRoot, { overwrite: true });
  console.log(`\nUpdated skills: ${installed.join(', ')}`);

  for (const file of ['CLAUDE.md', 'AGENTS.md']) {
    const path = join(projectRoot, file);
    if (existsSync(path) && BLOCK.test(readFileSync(path, 'utf-8'))) addSnippet(projectRoot, file);
  }

  writeManifest(projectRoot);
  console.log('');
}

/**
 * The project directory: --dir if given, else the enclosing git repository,
 * else the current directory.
 */
export function resolveProjectRoot(flags = {}) {
  if (typeof flags.dir === 'string') {
    const dir = resolve(flags.dir);
    if (!existsSync(dir)) throw new Error(`Directory not found: ${dir}`);
    return dir;
  }

  let current = process.cwd();
  while (true) {
    if (existsSync(join(current, '.git'))) return current;
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return process.cwd();
}

function addSnippet(projectRoot, fileName) {
  const path = join(projectRoot, fileName);
  // The list of skills is built from the skill folders, so a new skill needs no edit here.
  const skillLines = availableSkills()
    .map((name) => `- \`${name}\`: ${skillTitle(join(SKILLS_DIR, name))}`)
    .join('\n');
  const snippet = readFileSync(SNIPPET, 'utf-8').trim().replace('{{SKILLS}}', () => skillLines);

  if (!existsSync(path)) {
    writeFileSync(path, snippet + '\n');
    console.log(`  Created ${fileName} with a BrainDrive section`);
    return;
  }

  const existing = readFileSync(path, 'utf-8');
  if (BLOCK.test(existing)) {
    const updated = existing.replace(BLOCK, () => snippet);
    if (updated !== existing) {
      writeFileSync(path, updated);
      console.log(`  Updated the BrainDrive section of ${fileName}`);
    } else {
      console.log(`  ${fileName} already has the BrainDrive section`);
    }
  } else {
    writeFileSync(path, existing.trimEnd() + '\n\n' + snippet + '\n');
    console.log(`  Added a BrainDrive section to ${fileName}`);
  }
}

function writeManifest(projectRoot) {
  const path = join(projectRoot, MANIFEST);
  mkdirSync(dirname(path), { recursive: true });

  let installedAt = new Date().toISOString();
  if (existsSync(path)) {
    try {
      installedAt = JSON.parse(readFileSync(path, 'utf-8')).installed_at || installedAt;
    } catch {
      /* a malformed manifest is replaced */
    }
  }

  const manifest = {
    version: packageVersion(),
    installed_at: installedAt,
    updated_at: new Date().toISOString(),
    skills: installedSkills(projectRoot),
  };
  writeFileSync(path, JSON.stringify(manifest, null, 2) + '\n');
}

function packageVersion() {
  return JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf-8')).version;
}

function warnAboutLinks(values) {
  if (values.start_here && !values.start_here.startsWith('https://docs.google.com/document/')) {
    console.log('  Note: --start-here does not look like a Google Docs link.');
  }
  if (values.tracker && !values.tracker.startsWith('https://docs.google.com/spreadsheets/')) {
    console.log('  Note: --tracker does not look like a Google Sheets link.');
  }
}
