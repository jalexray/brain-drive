# BrainDrive

Open source toolkit that turns a Google Drive folder into a company's shared working memory for people and AI agents. Sibling of Brain Implant, which does the same inside a code repository.

## Commands

- `npm test` — CLI tests plus consistency checks between START HERE, the Tracker schema, the skills and the manifests
- `node scripts/build-tracker-xlsx.js` — rebuild `Tracker.xlsx` and `tracker-requests.json` after editing `tracker.json`
- `node bin/brain-drive.js init --dir /tmp/some-project` — run the installer against a scratch directory
- `node bin/brain-drive.js list-skills` — list the skills found under `skills/`
- `node bin/brain-drive.js new-skill drive-<name> --into skills` — start a new shipped skill from `templates/skill.md`

## Architecture

```
skills/                        The product. Also the plugin's skills directory.
  drive-init/                  Create a BrainDrive, add a project, connect a repo
    assets/START-HERE.md       The protocol. Becomes the START HERE doc in Drive.
    assets/tracker.json        Tracker schema: tabs, columns, allowed values
    assets/Tracker.xlsx        Generated from tracker.json. Converts to the Sheet on upload.
    assets/tracker-requests.json   Generated too. The same Sheet as Sheets API requests, for agents that cannot upload.
    assets/templates/          Six document templates
    assets/daily-brief-playbook.md     Playbooks of the two routines every BrainDrive
    assets/weekly-review-playbook.md   starts with
  drive-checkin/               Load context at session start (read only)
  drive-work/                  Work items and Specs
  drive-checkout/              Record the session
  drive-chief/                 Chief of staff: goals, alignment, briefs
  drive-routine/               Define a routine; assets/starters/ holds starter playbooks
  drive-run/                   Run due routines (the loop body)
.claude-plugin/                plugin.json and marketplace.json (this repo is its own marketplace)
bin/brain-drive.js             CLI entry point
src/
  cli.js                       Command router: init, link, update, list-skills, new-skill
  install.js                   init, link, update; CLAUDE.md and AGENTS.md section
  pointer.js                   brain-drive.yaml reader and writer
  skills.js                    Copy skills into .claude/skills, list them, start a new one
templates/                     brain-drive.yaml, the CLAUDE.md / AGENTS.md section, and skill.md (a new skill's starting text)
scripts/build-tracker-xlsx.js  Dependency-free writer of Tracker.xlsx and tracker-requests.json
docs/PROTOCOL.md               Design reference
CONTRIBUTING.md                How to add a skill or a starter routine
CHANGELOG.md                   One entry per release, naming the protocol version it ships
tests/                         node:test suites
```

## Conventions

- Pure Node.js ES modules, zero runtime dependencies
- The CLI only touches local files. It never talks to Google. Drive is reached by an agent through its own tools.
- START HERE is the source of truth. Skills are thin: find START HERE, read it, follow its procedure, add tool hints. Do not put a rule in a skill that is not in START HERE.
- Skills must work unchanged as a plugin, in `.claude/skills/`, uploaded to the Claude app, and read as plain instructions by a non-Claude agent. Frontmatter is `name` and `description` only. No `$ARGUMENTS` or `${CLAUDE_...}` variables. Refer to bundled files with relative links.
- Write for any agent first. Claude-specific tool names go in a "Tool notes" section at the end of a skill.
- Never overwrite files a person wrote during `init`
- Shipped templates use placeholder names (Acme, Dana) and no real Drive links

## Protocol rules that shape everything

- Status lives only in the Tracker, never in file names or folders. Connectors often cannot rename or move files they did not create.
- Rows are the state and the Activity Log is history. Sessions overlap and end in any order, so nothing may depend on being the latest writer or on reading only the newest log row.
- Goals are rows in the Goals tab, and a work item's Goal cell points at one. The chief of staff (drive-chief, the Daily brief and Weekly review routines) advises and drafts; it does not reprioritize on its own.
- Nothing is deleted. Retire by status.
- Agents draft; approvers listed in the Roster approve.
- Every Tracker tab is seeded with one real row at setup, because some Sheets tools append by copying the formatting of the row above.
- Dropdowns and text formats do not constrain API writes. START HERE lists allowed values and tells agents to escape text beginning with `=` or `+`.
- Requests to people are Review or Decision work items, Ready and owned by the person. Agents pick up only Ready items with no Owner.
- Claims (work items, routine runs) are write, then read back. Sheets cannot lock a row, so keep claim steps short and never add a rule that depends on a claim being exclusive.
- Guidance text in templates sits in square brackets. START HERE tells agents bracketed text is not content.
- Updated on a work item says when the work last moved (Status, Owner or recorded progress). Reviews find stale work by it, so a change of Priority or Goal must not stamp it.
- What counts as stale, waiting on a person, or serving no goal is defined once, in START HERE's "Review the work against the goals" procedure. Playbooks and skills point there.
- START HERE is replaced, not edited: the upgrade procedure in drive-init writes a new doc and leaves a pointer at the top of the old one.
- A routine with Cadence On demand never has a Next due. A time there would make the loop run it unasked.
- Setup must work for an agent with no file system. Such an agent passes every document through as text and builds the Tracker from `tracker-requests.json`, so keep START HERE and that file small.

## Adding a skill

A skill is its folder: `skills/drive-<name>/SKILL.md`. Adding one needs no edit in `src/` or the tests. The CLI, the plugin and the section written into `CLAUDE.md` and `AGENTS.md` read the folder, and a skill's first heading is its one-line summary. The only hand-written line is its row in the README's Skills table, which a test asks for. Steps and conventions are in `CONTRIBUTING.md`.

- Shipped skills are named `drive-...`. `update` replaces those folders in a project, and `new-skill` refuses that prefix inside `.claude/skills/`, so a person's own skills are never overwritten.
- Know-how that belongs to one company is not a skill. It is a routine with Cadence On demand, whose playbook lives in that company's Drive.

## Changing the protocol

1. Edit `skills/drive-init/assets/START-HERE.md`, and `tracker.json` if the Tracker changes
2. `node scripts/build-tracker-xlsx.js`
3. `npm test`
4. Update the skills the change affects, and `docs/PROTOCOL.md`

## Testing against real Drive

The test suite does not reach Google. To test a change end to end, run `drive-init` in an agent with Drive access against a throwaway folder, then give a fresh agent only the START HERE link and the prompt "run the routines that are due" or "check in". A cold agent succeeding from START HERE alone is the bar.
