# Contributing to BrainDrive

BrainDrive is a protocol document, a Tracker schema and a set of thin skills. Most contributions are one of three things: a skill, a starter routine, or a change to the protocol. This page covers each.

## First, decide where it belongs

| What you have | Where it goes | Change to this repository |
|---|---|---|
| How your own company does a task | A routine with Cadence `On demand`, in your Drive. Ask your agent to "write a routine for it, run on demand" | None |
| A skill for your own agents | `npx github:jalexray/brain-drive new-skill <name>`, in your repository | None |
| A recurring task many companies would want, such as a competitor watch | A starter routine | One file and one table row |
| A job every BrainDrive needs, such as an audit | A shipped skill | One folder and one table row |
| A rule agents should follow, or a Tracker column | The protocol | START HERE first, then the skills it affects |

## Add a skill

1. Start it from the template:

   ```bash
   node bin/brain-drive.js new-skill drive-<name> --into skills
   ```

   This writes `skills/drive-<name>/SKILL.md` with the opening every skill shares, which sends the agent to START HERE.

2. Write the `description`. Agents choose a skill from that line alone, so say what the skill does, then when to use it, in the words a person would say. Keep it on one line, under 1,024 characters, with no colon followed by a space.

3. Write the first heading. It is the skill's one-line summary in `list-skills` and in the section the installer writes into `CLAUDE.md` and `AGENTS.md`.

4. Fill in the steps, and replace all the text in square brackets.

5. Add a row for it to the Skills table in `README.md`.

6. Run `npm test`. It checks the conventions below and tells you what is missing.

7. Try it against a real Drive folder. See "Test against real Drive" below.

That is all. A skill is its folder. You do not register it in the code, the plugin manifest, the installer or the tests.

### What a skill must keep to

- **START HERE is the source of truth.** A skill finds START HERE, reads it and follows it. Where a step is something START HERE already describes, such as adding a work item or asking a person, name that procedure and do not restate it.
- **No rule that START HERE lacks.** A skill may narrow what START HERE allows and cannot widen it. If the skill needs a new rule, change the protocol first. Agents with no skills installed must behave the same way.
- **Any agent first.** The steps must read correctly for an agent that is not Claude. Names of one product's tools go in a "Tool notes" section at the end.
- **Portable frontmatter.** Only `name` and `description`. No `$ARGUMENTS` and no `${CLAUDE_...}` variables. The same folder has to work as a plugin skill, in `.claude/skills/`, uploaded to the Claude app, and read as plain instructions.
- **Bundled files are linked relatively**, from an `assets/` folder inside the skill, as `[assets/file.md](assets/file.md)`. Say where to fetch them when the folder is not beside the file. `drive-init` shows how.
- **Placeholder names only.** Examples use Acme, Dana and Sam, and no real Drive links.
- **The name begins with `drive-`.** `brain-drive update` replaces the `drive-` folders in a project and leaves every other skill alone, so people's own skills are safe.

## Add a starter routine

A starter is a playbook that `drive-routine` adapts with the user instead of writing one from nothing.

1. Copy [skills/drive-init/assets/templates/routine-playbook.md](skills/drive-init/assets/templates/routine-playbook.md) to `skills/drive-routine/assets/starters/<name>.md`.
2. Fill in every section. Leave square brackets only around what each company must supply, such as `[Company]` or `[names and sites]`. The existing starters show the level of detail.
3. Add a row to the Starters table in [skills/drive-routine/SKILL.md](skills/drive-routine/SKILL.md): the name, the file, a suggested cadence, the lowest Outside actions setting that works, and any setup a run depends on.
4. Run `npm test`.

Prefer `None` for Outside actions, and `After review` for anything that posts, sends or spends.

## Change the protocol

1. Edit [skills/drive-init/assets/START-HERE.md](skills/drive-init/assets/START-HERE.md), and [tracker.json](skills/drive-init/assets/tracker.json) if the Tracker changes.
2. Run `node scripts/build-tracker-xlsx.js` to rebuild `Tracker.xlsx` and `tracker-requests.json`.
3. Run `npm test`. It checks that START HERE, the schema and the skills agree.
4. Update the skills the change affects, and add the reason to [docs/PROTOCOL.md](docs/PROTOCOL.md).

A BrainDrive that already exists keeps its START HERE until someone upgrades it, so say in your pull request which rows or documents an older folder would read differently. A renamed tab or column is a breaking change. See "Versioning" in `docs/PROTOCOL.md`.

## Record the change

Add a line to [CHANGELOG.md](CHANGELOG.md) for anything a user of BrainDrive would notice: a new skill or starter, a changed procedure, a new command. A release raises `version` in `package.json` and `.claude-plugin/plugin.json` together and gets its own entry, headed `## <version> (<date>)`, that names the protocol version it ships. `npm test` checks both.

## Test against real Drive

`npm test` does not reach Google. Before you send a change to a skill or to the protocol:

1. In an agent with Drive access, run `drive-init` against a throwaway folder.
2. Start a fresh agent that has never seen your conversation. Give it only the START HERE link and a plain request: "check in", "run the routines that are due", or whatever your skill is for.
3. Ask it to list every place it guessed or got stuck. Each one is something to fix in the text.

The bar is a cold agent succeeding from START HERE alone.

## Code

Pure Node.js ES modules with no runtime dependencies. The CLI only touches local files and never talks to Google. [CLAUDE.md](CLAUDE.md) has the layout.
