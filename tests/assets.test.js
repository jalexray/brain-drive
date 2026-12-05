import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { buildRequests, buildXlsx, requestsFile } from '../scripts/build-tracker-xlsx.js';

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
  assert.deepEqual(tabNames, ['Work Items', 'Goals', 'Routines', 'Documents', 'Activity Log', 'Projects', 'Roster']);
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
  // START HERE's procedures each have a skill. More skills may be added beside them.
  for (const core of ['drive-init', 'drive-checkin', 'drive-work', 'drive-checkout', 'drive-chief', 'drive-routine', 'drive-run']) {
    assert.ok(skillNames.includes(core), `${core} is shipped`);
  }
  for (const name of skillNames) {
    const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf-8');
    const fields = frontmatter(text);
    assert.match(name, /^drive-[a-z0-9]+(-[a-z0-9]+)*$/, `${name}: shipped skills are named drive-<something>`);
    assert.equal(fields.name, name, `${name}: frontmatter name matches its folder`);
    assert.ok(fields.description.length > 40, `${name}: has a description`);
    assert.ok(fields.description.length <= 1024, `${name}: description fits in 1024 characters`);
    // A colon followed by a space ends a plain YAML string, and strict parsers reject the file.
    assert.ok(!/: /.test(fields.description), `${name}: the description has no colon followed by a space`);
    // Text that `new-skill` writes for the author to replace.
    assert.ok(!fields.description.startsWith('Replace this line'), `${name}: write the description`);
    assert.ok(!text.includes('guidance for whoever writes this skill'), `${name}: replace the template's guidance`);
    // The heading is the skill's one-line summary in list-skills and in CLAUDE.md / AGENTS.md.
    assert.match(text, /^---\n[\s\S]*?\n---\n\n# .+\n/, `${name}: a heading follows the frontmatter`);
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

test('tracker-requests.json is built from the current tracker.json and describes the same Sheet', () => {
  const committed = readFileSync(join(ASSETS, 'tracker-requests.json'), 'utf-8');
  assert.equal(committed, requestsFile(schema), 'tracker-requests.json is out of date. Run: node scripts/build-tracker-xlsx.js');

  const requests = JSON.parse(committed);
  assert.deepEqual(requests, buildRequests(schema));
  const of = (kind) => requests.filter((r) => r[kind]).map((r) => r[kind]);

  // The blank spreadsheet's one tab becomes the first tab, and the rest are added in order.
  const titles = [of('updateSheetProperties')[0].properties.title, ...of('addSheet').map((r) => r.properties.title)];
  assert.deepEqual(titles, schema.tabs.map((t) => t.name));
  assert.equal(of('updateSheetProperties')[0].properties.sheetId, 0);
  assert.deepEqual(of('addSheet').map((r) => r.properties.sheetId), schema.tabs.slice(1).map((_, i) => i + 1));

  schema.tabs.forEach((tab, sheetId) => {
    const header = of('pasteData').find((r) => r.coordinate.sheetId === sheetId);
    assert.deepEqual(header.data.split('\t'), tab.columns.map((c) => c.name), `${tab.name}: header row`);
    tab.columns.forEach((col, i) => {
      const covers = (range) => range.sheetId === sheetId && range.startColumnIndex <= i && i < range.endColumnIndex;
      if (col.values) {
        const rule = of('setDataValidation').find((r) => covers(r.range));
        assert.deepEqual(rule.rule.condition.values.map((v) => v.userEnteredValue), col.values, `${tab.name}.${col.name}: dropdown`);
      }
      if (col.format) {
        const format = of('repeatCell').find((r) => r.range.startColumnIndex !== undefined && covers(r.range));
        assert.equal(format.cell.userEnteredFormat.numberFormat.pattern, col.format, `${tab.name}.${col.name}: date format`);
      }
    });
  });

  // An agent passes this file along as text, so it has to stay small.
  assert.ok(committed.length < 16000, `tracker-requests.json is ${committed.length} bytes`);

  // The skill tells the agent how many requests to expect, as a check on what it passed along.
  const skill = readFileSync(join(SKILLS, 'drive-init', 'SKILL.md'), 'utf-8');
  assert.ok(
    skill.includes(`The list holds ${requests.length} requests, and the reply should hold as many.`),
    `drive-init step 3 should say the list holds ${requests.length} requests`
  );
});

test('drive-init tells an agent that typed START HERE how to check it is whole', () => {
  const skill = readFileSync(join(SKILLS, 'drive-init', 'SKILL.md'), 'utf-8');
  const main = [...startHere.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  const under = [...startHere.matchAll(/^### (.+)$/gm)].map((m) => m[1]);
  assert.ok(
    skill.includes(`It has ${main.length} main headings (${main.join(', ')}) with ${under.length} headings under them`),
    `drive-init step 9 should say: ${main.length} main headings (${main.join(', ')}) with ${under.length} headings under them`
  );
  assert.equal(under[under.length - 1], 'Add a project');
  assert.ok(startHere.trimEnd().endsWith('5. Add an Activity Log row with Event set to Setup.'));
  assert.ok(skill.includes('it ends with the five steps of "Add a project"'));

  // Headings alone would not show a lost step, so the skill gives the steps of each procedure too.
  const procedures = startHere.split(/^## Procedures$/m)[1].split(/^### /m).slice(1);
  const steps = procedures.map((text) => (text.match(/^\d+\. /gm) || []).length);
  const counts = `${steps.slice(0, -1).join(', ')} and ${steps[steps.length - 1]}`;
  assert.ok(
    skill.includes(`Its procedures have ${counts} numbered steps, in that order.`),
    `drive-init step 9 should say: Its procedures have ${counts} numbered steps, in that order.`
  );
});

test('drive-init gives the full address of every file it needs', () => {
  // A chat app's fetch tool may open only an address it has been shown in full,
  // so naming the folder is not enough.
  const skill = readFileSync(join(SKILLS, 'drive-init', 'SKILL.md'), 'utf-8');
  const base = 'https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/';
  const listed = [...skill.matchAll(/^https:\/\/raw\.githubusercontent\.com\/\S+$/gm)].map((m) => m[0]);
  const filesUnder = (dir, prefix = '') =>
    readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory() ? filesUnder(dir, `${prefix}${entry.name}/`) : [prefix + entry.name]
    );
  const shipped = filesUnder(ASSETS);

  assert.ok(shipped.length > 0);
  for (const file of shipped) {
    assert.ok(listed.includes(base + file), `drive-init/SKILL.md lists the address of assets/${file}`);
  }
  for (const address of listed) {
    assert.ok(address.startsWith(base), `${address} is under the assets folder`);
    assert.ok(shipped.includes(address.slice(base.length)), `${address} names a file that exists`);
  }
});

test('an On demand routine never gets a Next due', () => {
  // A time in Next due would make the loop run it unasked.
  assert.ok(startHere.includes('and the first Next due unless its Cadence is On demand'));
  assert.ok(startHere.includes('Write its new Next due, unless its Cadence is On demand,'));
  assert.ok(startHere.includes("A run that comes before the routine's Next due leaves Next due as it is"));
  assert.ok(startHere.includes('A routine with Cadence On demand has no schedule, so its Next due stays empty.'));
  const routine = readFileSync(join(SKILLS, 'drive-routine', 'SKILL.md'), 'utf-8');
  assert.ok(routine.includes('or leave it empty if the Cadence is `On demand`'));
  assert.ok(routine.includes('always empty for `On demand`'));
  const run = readFileSync(join(SKILLS, 'drive-run', 'SKILL.md'), 'utf-8');
  assert.ok(run.includes('| On demand | Leave empty |'));
});

test('a new skill or starter is announced where people look for it', () => {
  // Adding a skill is one folder, plus the two lines below that a person has to write.
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf-8');
  const table = readme.slice(readme.indexOf('\n## Skills\n'), readme.indexOf('\n## ', readme.indexOf('\n## Skills\n') + 1));
  for (const name of skillNames) {
    assert.ok(table.includes(`| \`${name}\` |`), `add a row for ${name} to the Skills table in README.md`);
  }
  const routine = readFileSync(join(SKILLS, 'drive-routine', 'SKILL.md'), 'utf-8');
  for (const file of readdirSync(join(SKILLS, 'drive-routine', 'assets', 'starters'))) {
    assert.ok(
      routine.includes(`(assets/starters/${file})`),
      `add a row for ${file} to the Starters table in skills/drive-routine/SKILL.md`
    );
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

test('the changelog has an entry for this version and names its protocol version', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf-8'));
  const changelog = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf-8');
  const entries = changelog.split(/^## /m).slice(1);

  assert.ok(entries.length > 0, 'CHANGELOG.md has an entry');
  assert.match(
    entries[0],
    new RegExp(`^${pkg.version.replaceAll('.', '\\.')} \\(\\d{4}-\\d{2}-\\d{2}\\)\\n`),
    `the newest entry in CHANGELOG.md is "## ${pkg.version} (date)": add one when the version changes`
  );
  assert.ok(
    entries[0].includes(`Protocol ${schema.protocol}.`),
    `the entry for ${pkg.version} says it ships protocol ${schema.protocol}`
  );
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

test('skills address the Work Items tab by its current width', () => {
  const columns = schema.tabs.find((t) => t.name === 'Work Items').columns;
  const last = String.fromCharCode(64 + columns.length);
  const col = (name) => String.fromCharCode(65 + columns.findIndex((c) => c.name === name));
  assert.equal(last, 'N');
  for (const name of skillNames) {
    const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf-8');
    for (const match of text.matchAll(/'Work Items'!A:([B-Z])/g)) {
      assert.equal(match[1], last, `${name} reads the whole Work Items tab`);
    }
    // Example writes run from Status to Updated.
    for (const match of text.matchAll(/'Work Items'!([A-Z])7:([A-Z])7`/g)) {
      if (match[1] === 'A') continue;
      assert.equal(match[1], col('Status'), `${name}: example range starts at Status`);
      assert.equal(match[2], col('Updated'), `${name}: example range ends at Updated`);
    }
  }
  const chief = readFileSync(join(SKILLS, 'drive-chief', 'SKILL.md'), 'utf-8');
  assert.ok(chief.includes(`'Work Items'!${col('Goal')}7`), 'drive-chief writes the Goal cell');
});

test('START HERE carries the procedures the chief of staff and overlapping sessions rely on', () => {
  for (const heading of [
    '### Many sessions at once',
    '### Set a goal',
    '### Review the work against the goals',
    '### Ask a person for a review or a decision',
    '### Run routines',
  ]) {
    assert.ok(startHere.includes(heading), `START HERE has "${heading}"`);
  }
  for (const playbook of ['daily-brief-playbook.md', 'weekly-review-playbook.md']) {
    const text = readFileSync(join(ASSETS, playbook), 'utf-8');
    assert.ok(text.includes('Review the work against the goals'), `${playbook} follows the START HERE procedure`);
  }
});

test('the run claim and the review definitions are worded once and repeated exactly', () => {
  const claim = '"Running, Claude (for Dana), 2026-12-07 09:02:41"';
  const run = readFileSync(join(SKILLS, 'drive-run', 'SKILL.md'), 'utf-8');
  assert.ok(startHere.includes(claim), 'START HERE gives the claim note to the second');
  assert.ok(run.includes(claim), 'drive-run gives the same claim note');
  assert.ok(startHere.includes('does not begin with the name of a person the Roster lists as an approver'));
  assert.ok(run.includes('does not begin with the name of a person the Roster lists as an approver'));
  assert.ok(startHere.includes('An open item is one that is neither Done nor Dropped.'));
  // Playbooks point at the procedure instead of redefining what stale or waiting means.
  for (const playbook of ['daily-brief-playbook.md', 'weekly-review-playbook.md']) {
    const text = readFileSync(join(ASSETS, playbook), 'utf-8');
    assert.ok(text.includes('Follow steps 1 to 3 of START HERE\'s "Review the work against the goals" procedure'), playbook);
    assert.ok(text.includes('Nothing outside the BrainDrive folder.'), `${playbook} names the folder its limit refers to`);
    assert.ok(text.includes('no open work item already asks for it'), `${playbook} does not ask twice`);
    assert.ok(/under \d+ words/.test(text), `${playbook} gives a length that can be checked`);
  }
});

test('findings from the chief of staff test stay fixed', () => {
  const read = (name) => readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf-8');
  const chief = read('drive-chief');
  // Updated marks when the work moved, so reviews can find stale work.
  assert.ok(startHere.includes('Updated is the time the work last moved'));
  for (const name of ['drive-work', 'drive-checkout', 'drive-chief']) {
    const text = read(name);
    assert.ok(!text.includes('plus Updated'), `${name} does not stamp Updated on every change`);
    assert.ok(!text.includes('set Updated to the time now on each row you change'), `${name} does not stamp Updated on every change`);
  }
  // Four progress words, the same everywhere.
  assert.ok(startHere.includes('Not started, On track, At risk or Off track'));
  assert.ok(chief.includes('<Not started | On track | At risk | Off track>'));
  // A confirmed "serves no goal" is written down.
  assert.ok(startHere.includes('Write None when a person has confirmed that it serves no goal'));
  assert.ok(chief.includes('`None`'));
  // The session agents sign with their own product, not the routine runner's name.
  for (const name of ['drive-chief', 'drive-routine']) {
    assert.ok(read(name).includes('Know your name: your product, then the person you work for, as in "Claude Code (for Dana)"'), name);
  }
  assert.ok(chief.includes('### Answer first'));
  assert.ok(read('drive-init').includes('## Upgrade START HERE'));
});
