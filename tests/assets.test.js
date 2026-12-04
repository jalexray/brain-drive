import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { buildXlsx } from '../scripts/build-tracker-xlsx.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS = join(ROOT, 'skills');
const ASSETS = join(SKILLS, 'drive-init', 'assets');

const schema = JSON.parse(readFileSync(join(ASSETS, 'tracker.json'), 'utf-8'));
const startHere = readFileSync(join(ASSETS, 'START-HERE.md'), 'utf-8');
const skillNames = readdirSync(SKILLS).filter((name) => existsSync(join(SKILLS, name, 'SKILL.md')));

// Keys the Claude app accepts in SKILL.md frontmatter. Anything else is a hard
// error there, so the same folder would stop working when uploaded.
const PORTABLE_KEYS = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);

function frontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, 'has frontmatter');
  const fields = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    fields[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return fields;
}

test('Tracker.xlsx is built from the current tracker.json', () => {
  const committed = readFileSync(join(ASSETS, 'Tracker.xlsx'));
  assert.ok(
    committed.equals(buildXlsx(schema)),
    'Tracker.xlsx is out of date. Run: node scripts/build-tracker-xlsx.js'
  );
});

test('the Tracker schema is well formed', () => {
  assert.equal(schema.protocol, '0.1');
  const tabNames = schema.tabs.map((t) => t.name);
  assert.deepEqual(tabNames, ['Work Items', 'Routines', 'Documents', 'Activity Log', 'Projects', 'Roster']);
  for (const tab of schema.tabs) {
    const names = tab.columns.map((c) => c.name);
    assert.equal(new Set(names).size, names.length, `${tab.name} has unique columns`);
    for (const col of tab.columns) {
      assert.ok(Number.isInteger(col.width) && col.width > 0, `${tab.name}.${col.name} has a width`);
      // The xlsx stores a dropdown as one comma-separated string.
      for (const value of col.values || []) assert.ok(!value.includes(','), `${value} has no comma`);
    }
  }
});

test('START HERE describes every tab, column and allowed value in the schema', () => {
  for (const tab of schema.tabs) {
    assert.ok(startHere.includes(`**${tab.name}**`), `START HERE has a section for ${tab.name}`);
    const columns = tab.columns.map((c) => c.name).join(', ');
    assert.ok(startHere.includes(`Columns: ${columns}.`), `START HERE lists the ${tab.name} columns in order`);
    for (const col of tab.columns) {
      for (const value of col.values || []) {
        assert.ok(startHere.includes(value), `START HERE mentions ${tab.name}.${col.name} value "${value}"`);
      }
    }
  }
});

test('START HERE states the same protocol version as the schema and the pointer', () => {
  assert.ok(startHere.includes(`BrainDrive protocol ${schema.protocol}.`));
  const pointer = readFileSync(join(ROOT, 'templates', 'brain-drive.yaml'), 'utf-8');
  assert.ok(pointer.includes(`protocol: "${schema.protocol}"`));
});

test('every START HERE placeholder is documented in drive-init', () => {
  const skill = readFileSync(join(SKILLS, 'drive-init', 'SKILL.md'), 'utf-8');
  const placeholders = new Set(startHere.match(/\{\{[A-Z_]+\}\}/g));
  assert.ok(placeholders.size >= 9);
  for (const placeholder of placeholders) {
    assert.ok(skill.includes(placeholder), `drive-init explains ${placeholder}`);
  }
});

test('every file drive-init and drive-routine point to exists', () => {
  for (const name of ['drive-init', 'drive-routine']) {
    const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf-8');
    const links = [...text.matchAll(/\]\((assets\/[^)]+)\)/g)].map((m) => m[1]);
    assert.ok(links.length > 0);
    for (const link of links) {
      assert.ok(existsSync(join(SKILLS, name, link)), `${name}/${link} exists`);
    }
  }
  for (const template of ['brief', 'memo', 'plan', 'decision', 'spec', 'routine-playbook']) {
    assert.ok(existsSync(join(ASSETS, 'templates', `${template}.md`)), `${template} template exists`);
  }
});

test('skills are portable across Claude Code, the plugin and the Claude app', () => {
  assert.equal(skillNames.length, 6);
  for (const name of skillNames) {
    const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf-8');
    const fields = frontmatter(text);
    assert.equal(fields.name, name, `${name}: frontmatter name matches its folder`);
    assert.ok(fields.description.length > 40, `${name}: has a description`);
    assert.ok(fields.description.length <= 1024, `${name}: description fits in 1024 characters`);
    for (const key of Object.keys(fields)) {
      assert.ok(PORTABLE_KEYS.has(key), `${name}: frontmatter key "${key}" is portable`);
    }
    // Claude Code-only substitutions do not work in the Claude app.
    assert.ok(!text.includes('${CLAUDE_'), `${name}: no Claude Code-only variables`);
    assert.ok(!text.includes('$ARGUMENTS'), `${name}: no $ARGUMENTS`);
  }
});

test('every skill that works in an existing BrainDrive tells the agent to read START HERE', () => {
  for (const name of skillNames) {
    const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf-8');
    assert.ok(text.includes('START HERE'), `${name} mentions START HERE`);
    if (name !== 'drive-init') {
      assert.ok(text.includes('governs work inside the BrainDrive folder only'), `${name} bounds what START HERE can ask for`);
    }
  }
});

test('plugin, marketplace and package agree', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));
  const plugin = JSON.parse(readFileSync(join(ROOT, '.claude-plugin', 'plugin.json'), 'utf-8'));
  const marketplace = JSON.parse(readFileSync(join(ROOT, '.claude-plugin', 'marketplace.json'), 'utf-8'));

  assert.equal(plugin.name, 'brain-drive');
  assert.equal(plugin.version, pkg.version);
  assert.equal(marketplace.plugins.length, 1);
  assert.equal(marketplace.plugins[0].name, plugin.name);
  assert.equal(marketplace.plugins[0].source, './');
  assert.ok(marketplace.owner.name);
  for (const dir of ['bin', 'src', 'skills', 'templates', '.claude-plugin']) {
    assert.ok(pkg.files.includes(dir), `package ships ${dir}`);
  }
});

test('templates carry no leftover placeholders or private identifiers', () => {
  const files = [
    ...readdirSync(join(ASSETS, 'templates')).map((f) => join(ASSETS, 'templates', f)),
    join(ASSETS, 'START-HERE.md'),
    join(ASSETS, 'weekly-review-playbook.md'),
    ...readdirSync(join(SKILLS, 'drive-routine', 'assets', 'starters')).map((f) =>
      join(SKILLS, 'drive-routine', 'assets', 'starters', f)
    ),
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf-8');
    // No real Drive links: every link in a shipped template is a placeholder.
    assert.ok(!/docs\.google\.com\/(document|spreadsheets)\/d\/[A-Za-z0-9_-]{20,}/.test(text), `${file} has no real Drive link`);
    assert.ok(!/drive\.google\.com\/drive\/folders\/[A-Za-z0-9_-]{20,}/.test(text), `${file} has no real folder link`);
  }
});

test('template guidance sits in square brackets, so an unfilled section is recognizable', () => {
  for (const file of readdirSync(join(ASSETS, 'templates'))) {
    const sections = readFileSync(join(ASSETS, 'templates', file), 'utf-8').split(/^## /m).slice(1);
    assert.ok(sections.length >= 5, `${file} has sections`);
    for (const section of sections) {
      const [heading, ...rest] = section.split('\n');
      const first = rest.find((line) => line.trim() !== '');
      assert.ok(first && first.startsWith('[') && first.endsWith(']'), `${file}: "${heading}" opens with bracketed guidance`);
    }
  }
  assert.ok(startHere.includes('Text in square brackets is template guidance'));
});

test('skills repeat the wording START HERE uses for approvals, escapes and the loop prompt', () => {
  assert.ok(startHere.includes('"Dana, recorded by Claude Code (for Dana)"'));
  assert.ok(startHere.includes('If text begins with = or +, put an apostrophe in front of it'));
  assert.ok(startHere.includes('"run the routines that are due"'));
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf-8');
  assert.ok(/You are "Claude \(for Dana\)"\. Open START HERE at <link>, read it,\s+and run the routines that are due\./.test(readme));
  for (const name of skillNames) {
    const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf-8');
    assert.ok(!text.includes('(recorded by'), `${name} uses the current approval format`);
    assert.ok(!/`=`, `\+` or `@`/.test(text), `${name} uses the current escape rule`);
    if (text.includes('run the routines that are due.')) {
      assert.ok(
        text.includes('> You are "Claude (for Dana)". Open START HERE at <link>, read it, and run the routines that are due.'),
        `${name} gives the standing prompt with the agent's name`
      );
    }
  }
});
