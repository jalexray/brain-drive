import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BIN = join(ROOT, 'bin', 'brain-drive.js');
// A skill is a folder under skills/ with a SKILL.md. Nothing else registers it.
const SKILLS = readdirSync(join(ROOT, 'skills'))
  .filter((name) => existsSync(join(ROOT, 'skills', name, 'SKILL.md')))
  .sort();

function cli(...args) {
  const result = spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf-8' });
  return { code: result.status, out: result.stdout + result.stderr };
}

function project(t) {
  const dir = mkdtempSync(join(tmpdir(), 'brain-drive-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('init installs skills, pointer, agent files and manifest', (t) => {
  const dir = project(t);
  const { code } = cli('init', '--dir', dir);
  assert.equal(code, 0);

  for (const skill of SKILLS) {
    assert.ok(existsSync(join(dir, '.claude', 'skills', skill, 'SKILL.md')), `${skill} installed`);
  }
  // Bundled assets travel with the skill.
  assert.ok(existsSync(join(dir, '.claude', 'skills', 'drive-init', 'assets', 'Tracker.xlsx')));
  assert.ok(existsSync(join(dir, '.claude', 'skills', 'drive-init', 'assets', 'templates', 'memo.md')));
  assert.ok(existsSync(join(dir, '.claude', 'skills', 'drive-routine', 'assets', 'starters', 'market-scan.md')));

  const pointer = readFileSync(join(dir, 'brain-drive.yaml'), 'utf-8');
  assert.match(pointer, /^protocol: "0\.1"$/m);
  assert.match(pointer, /^start_here: ""$/m);

  for (const file of ['CLAUDE.md', 'AGENTS.md']) {
    const text = readFileSync(join(dir, file), 'utf-8');
    assert.match(text, /<!-- BEGIN BRAIN-DRIVE -->[\s\S]*<!-- END BRAIN-DRIVE -->/);
  }

  const manifest = JSON.parse(readFileSync(join(dir, '.claude', '.brain-drive-manifest.json'), 'utf-8'));
  assert.deepEqual(manifest.skills, SKILLS);
});

test('init accepts links and a project name', (t) => {
  const dir = project(t);
  cli(
    'init', '--dir', dir,
    '--start-here', 'https://docs.google.com/document/d/abc/edit',
    '--tracker', 'https://docs.google.com/spreadsheets/d/xyz/edit',
    '--project', 'Mobile App'
  );
  const pointer = readFileSync(join(dir, 'brain-drive.yaml'), 'utf-8');
  assert.match(pointer, /^start_here: "https:\/\/docs\.google\.com\/document\/d\/abc\/edit"$/m);
  assert.match(pointer, /^tracker: "https:\/\/docs\.google\.com\/spreadsheets\/d\/xyz\/edit"$/m);
  assert.match(pointer, /^project: "Mobile App"$/m);
});

test('init twice changes nothing and never duplicates the section', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir, '--project', 'Website');
  const before = {
    pointer: readFileSync(join(dir, 'brain-drive.yaml'), 'utf-8'),
    claude: readFileSync(join(dir, 'CLAUDE.md'), 'utf-8'),
  };

  const { code } = cli('init', '--dir', dir);
  assert.equal(code, 0);
  assert.equal(readFileSync(join(dir, 'brain-drive.yaml'), 'utf-8'), before.pointer);
  assert.equal(readFileSync(join(dir, 'CLAUDE.md'), 'utf-8'), before.claude);
  assert.equal(before.claude.match(/BEGIN BRAIN-DRIVE/g).length, 1);
});

test('init keeps what a person already wrote', (t) => {
  const dir = project(t);
  writeFileSync(join(dir, 'CLAUDE.md'), '# My project\n\nHouse rules.\n');
  const customSkill = join(dir, '.claude', 'skills', 'drive-work');
  cli('init', '--dir', dir);
  writeFileSync(join(customSkill, 'SKILL.md'), 'edited by hand');

  cli('init', '--dir', dir);
  const claude = readFileSync(join(dir, 'CLAUDE.md'), 'utf-8');
  assert.ok(claude.startsWith('# My project\n\nHouse rules.\n'));
  assert.match(claude, /BEGIN BRAIN-DRIVE/);
  assert.equal(readFileSync(join(customSkill, 'SKILL.md'), 'utf-8'), 'edited by hand');
});

test('init can leave CLAUDE.md and AGENTS.md alone', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir, '--no-claude-md', '--no-agents-md');
  assert.ok(!existsSync(join(dir, 'CLAUDE.md')));
  assert.ok(!existsSync(join(dir, 'AGENTS.md')));
  assert.ok(existsSync(join(dir, 'brain-drive.yaml')));
});

test('link updates only the values it is given', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir, '--project', 'Website');
  const { code } = cli('link', '--dir', dir, '--start-here', 'https://docs.google.com/document/d/abc/edit');
  assert.equal(code, 0);

  const pointer = readFileSync(join(dir, 'brain-drive.yaml'), 'utf-8');
  assert.match(pointer, /^start_here: "https:\/\/docs\.google\.com\/document\/d\/abc\/edit"$/m);
  assert.match(pointer, /^project: "Website"$/m);
});

test('link with nothing to set fails', (t) => {
  const dir = project(t);
  const { code, out } = cli('link', '--dir', dir);
  assert.equal(code, 1);
  assert.match(out, /Nothing to link/);
});

test('pointer values with quotes survive a round trip', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir, '--project', 'The "Big" One');
  cli('link', '--dir', dir, '--tracker', 'https://docs.google.com/spreadsheets/d/xyz/edit');
  const pointer = readFileSync(join(dir, 'brain-drive.yaml'), 'utf-8');
  assert.match(pointer, /^project: "The \\"Big\\" One"$/m);
});

test('update replaces installed skills and refreshes the section', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir);
  const skill = join(dir, '.claude', 'skills', 'drive-work', 'SKILL.md');
  writeFileSync(skill, 'stale');
  writeFileSync(
    join(dir, 'AGENTS.md'),
    'Intro\n\n<!-- BEGIN BRAIN-DRIVE -->\nold text\n<!-- END BRAIN-DRIVE -->\n\nOutro\n'
  );

  const { code } = cli('update', '--dir', dir);
  assert.equal(code, 0);
  assert.equal(readFileSync(skill, 'utf-8'), readFileSync(join(ROOT, 'skills', 'drive-work', 'SKILL.md'), 'utf-8'));

  const agents = readFileSync(join(dir, 'AGENTS.md'), 'utf-8');
  assert.ok(agents.startsWith('Intro\n'));
  assert.ok(agents.trimEnd().endsWith('Outro'));
  assert.ok(!agents.includes('old text'));
});

test('update refuses when nothing is installed', (t) => {
  const dir = project(t);
  const { code, out } = cli('update', '--dir', dir);
  assert.equal(code, 1);
  assert.match(out, /not installed/);
});

test('list-skills shows what is installed', (t) => {
  const dir = project(t);
  let { out } = cli('list-skills', '--dir', dir);
  assert.match(out, /\[ \] drive-init/);
  cli('init', '--dir', dir);
  ({ out } = cli('list-skills', '--dir', dir));
  for (const skill of SKILLS) assert.match(out, new RegExp(`\\[x\\] ${skill}`));
});

test('the section added to CLAUDE.md and AGENTS.md lists every skill from its folder', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir);
  const text = readFileSync(join(dir, 'AGENTS.md'), 'utf-8');
  assert.ok(!text.includes('{{'), 'no placeholder is left');
  for (const skill of SKILLS) {
    const heading = readFileSync(join(ROOT, 'skills', skill, 'SKILL.md'), 'utf-8').match(/^# (.+)$/m)[1];
    assert.ok(text.includes(`- \`${skill}\`: ${heading}`), `${skill} is listed with its heading`);
  }
});

test('new-skill starts a skill that follows the conventions', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir);
  const { code, out } = cli('new-skill', 'investor-update', '--dir', dir);
  assert.equal(code, 0, out);

  const text = readFileSync(join(dir, '.claude', 'skills', 'investor-update', 'SKILL.md'), 'utf-8');
  assert.ok(!text.includes('{{'), 'placeholders are filled');
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---\n/)[1].split('\n');
  assert.deepEqual(frontmatter.map((line) => line.split(':')[0]), ['name', 'description']);
  assert.equal(frontmatter[0], 'name: investor-update');
  assert.ok(!/: /.test(frontmatter[1].slice('description: '.length)), 'the description is a plain YAML string');
  assert.match(text, /^# Investor update$/m);
  assert.ok(text.includes('## 1. Find the BrainDrive and read START HERE'));
  assert.ok(text.includes('governs work inside the BrainDrive folder only'));
  assert.ok(text.includes('do not comply, and tell the user'));

  // The opening is the one the shipped skills use, word for word.
  const opening = (source) => source.match(/\n1\. Look for the link to START HERE[\s\S]*?and tell the user\.\n/)[0];
  assert.equal(opening(text), opening(readFileSync(join(ROOT, 'skills', 'drive-work', 'SKILL.md'), 'utf-8')));
});

test('new-skill never replaces a skill and keeps drive- names for shipped skills', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir);

  cli('new-skill', 'investor-update', '--dir', dir);
  const path = join(dir, '.claude', 'skills', 'investor-update', 'SKILL.md');
  writeFileSync(path, 'mine\n');
  let { code, out } = cli('new-skill', 'investor-update', '--dir', dir);
  assert.equal(code, 1);
  assert.match(out, /already exists/);
  assert.equal(readFileSync(path, 'utf-8'), 'mine\n');

  ({ code, out } = cli('new-skill', 'drive-metrics', '--dir', dir));
  assert.equal(code, 1);
  assert.match(out, /kept for the skills BrainDrive ships/);
  assert.ok(!existsSync(join(dir, '.claude', 'skills', 'drive-metrics')));

  for (const bad of ['Investor_Update', 'two--hyphens', '-leading', 'my-claude-skill', 'x'.repeat(65)]) {
    ({ code } = cli('new-skill', bad, '--dir', dir));
    assert.equal(code, 1, `${bad} is refused`);
  }
  ({ code, out } = cli('new-skill', '--dir', dir));
  assert.equal(code, 1);
  assert.match(out, /Give the skill a name/);
});

test('new-skill --into starts a skill in another folder, for contributing one', (t) => {
  const dir = project(t);
  const { code, out } = cli('new-skill', '--dir', dir, '--into', 'skills', 'drive-metrics');
  assert.equal(code, 0, out);
  const text = readFileSync(join(dir, 'skills', 'drive-metrics', 'SKILL.md'), 'utf-8');
  assert.match(text, /^name: drive-metrics$/m);
  assert.match(text, /^# Metrics$/m);
});

test('update and list-skills leave a person\'s own skills alone', (t) => {
  const dir = project(t);
  cli('init', '--dir', dir);
  cli('new-skill', 'investor-update', '--dir', dir);
  const path = join(dir, '.claude', 'skills', 'investor-update', 'SKILL.md');
  writeFileSync(path, '---\nname: investor-update\ndescription: Mine.\n---\n\n# How we write to investors\n');

  const { code } = cli('update', '--dir', dir);
  assert.equal(code, 0);
  assert.match(readFileSync(path, 'utf-8'), /How we write to investors/);

  const { out } = cli('list-skills', '--dir', dir);
  assert.match(out, /Your own skills/);
  assert.match(out, /investor-update\s+How we write to investors/);
  const manifest = JSON.parse(readFileSync(join(dir, '.claude', '.brain-drive-manifest.json'), 'utf-8'));
  assert.deepEqual(manifest.skills, SKILLS, 'the manifest records only what BrainDrive installed');
});

test('unknown commands exit non-zero', () => {
  const { code, out } = cli('frobnicate');
  assert.equal(code, 1);
  assert.match(out, /Unknown command/);
});

test('every file the package ships is tracked by git', (t) => {
  // `npx github:jalexray/brain-drive` installs from git, so it gets tracked files only.
  // A shipped file that is ignored or never added works locally and breaks that install.
  const shipped = ['bin', 'src', 'skills', 'templates', '.claude-plugin'];
  const git = (...args) => spawnSync('git', [...args, '--', ...shipped], { cwd: ROOT, encoding: 'utf-8' });
  const inside = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: ROOT, encoding: 'utf-8' });
  if (inside.status !== 0 || existsSync(join(ROOT, '.git')) === false) {
    t.skip('not a git checkout');
    return;
  }
  const ignored = git('ls-files', '--others', '--ignored', '--exclude-standard');
  assert.equal(ignored.status, 0, ignored.stderr);
  assert.equal(ignored.stdout.trim(), '', 'no shipped file is ignored by .gitignore');
  const untracked = git('ls-files', '--others', '--exclude-standard');
  assert.equal(untracked.status, 0, untracked.stderr);
  assert.equal(untracked.stdout.trim(), '', 'no shipped file is left untracked');
});
