# BrainDrive

Run a company from a Google Drive folder that people and AI agents share.

BrainDrive sets up a Drive folder as your company's working memory: a protocol doc every agent reads first, a Tracker sheet for work items and recurring tasks, and templates for memos, plans and decisions. Your personal agent, your coding agents and your teammates all work from the same Docs and Sheets, so context survives from one session, one agent and one person to the next.

It is the Google Drive sibling of [Brain Implant](https://github.com/jalexray/Brain-Implant), which does the same job inside a code repository.

## What you get

```
Acme BrainDrive/
├── START HERE            Doc: the protocol. Every agent reads it first.
├── Tracker               Sheet: Work Items, Routines, Documents, Activity Log, Projects, Roster
├── Strategy/             Company Brief, memos, goals
├── Decisions/            Company-level decision records
├── Projects/
│   └── Mobile App/       Brief, Plans/, Decisions/, Specs/
├── Routines/
│   └── Weekly review/    Playbook, and what each run produces
├── Metrics/              Numbers pulled from analytics tools
├── Shared/               The only folder outside collaborators can see
└── Templates/            Brief, Memo, Plan, Decision, Spec, Routine Playbook
```

The rules live in the folder, not in the tool. START HERE tells any agent how to check in, claim work, write documents, run routines and record what it did. An agent that has never heard of BrainDrive can work in the folder correctly after reading that one doc.

## Quick start

You need an AI agent that can create and edit Google Docs and Sheets in your Drive. In Claude that means the Google Drive, Docs and Sheets connectors.

### Any agent, nothing to install

Paste this into your agent:

```
Read https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/SKILL.md
and follow it to set up a BrainDrive in my Google Drive.
```

It asks for your company name, a sentence about what you do, and your name, then creates the folder. From then on, any agent only needs the link to START HERE:

```
Read START HERE at <link> and follow it.
```

### Claude Code plugin

```
/plugin marketplace add jalexray/brain-drive
/plugin install brain-drive@brain-drive
```

Then run `/brain-drive:drive-init`.

### Claude app

Upload each folder under [`skills/`](skills/) as a skill, then ask Claude to set up a BrainDrive.

### A code repository

To let coding agents in a repository find the BrainDrive:

```bash
npx github:jalexray/brain-drive init
```

This installs the skills into `.claude/skills/`, writes a `brain-drive.yaml` pointer, and adds a short section to `CLAUDE.md` and `AGENTS.md`. It only touches local files and needs no Google credentials. Then run `drive-init` in your agent to create the Drive folder or connect the repository to an existing one.

```yaml
# brain-drive.yaml
protocol: "0.1"
start_here: "https://docs.google.com/document/d/.../edit"
tracker: "https://docs.google.com/spreadsheets/d/.../edit"
project: "Mobile App"
```

## Skills

| Skill | What it does |
|---|---|
| `drive-init` | Create a BrainDrive, add a project, or connect a repository |
| `drive-checkin` | Load context at the start of a session: what is in flight, blocked and next |
| `drive-work` | List, add, claim, update and finish work items, and write Specs |
| `drive-checkout` | Record the session so the next person or agent can continue |
| `drive-routine` | Define a recurring task for an agent |
| `drive-run` | Run the routines that are due |

The skills are thin. Each one finds START HERE, reads it, and follows the procedure written there, adding tool-specific hints. If your team changes how it works, edit START HERE and every agent follows.

## Agent loops

A **routine** is a recurring task you define in Drive and an agent carries out on a schedule: a market scan every Monday, drafting social posts every day, a weekly status review.

Each routine is a row in the Tracker's Routines tab and a playbook doc:

| Routine | Status | Agent | Cadence | Next due | Outside actions | Playbook |
|---|---|---|---|---|---|---|
| Weekly review | Active | Any | Weekly on Monday | 2026-12-07 00:00 | None | link |
| Market scan | Active | Any | Weekly on Monday | 2026-12-07 00:00 | None | link |
| Social posting | Draft | Claude (for Dana) | Daily | | After review | link |

`Agent` is `Any`, or the exact name of the one agent that should run it.

To build a loop:

1. **Define it.** Tell your agent what you want done repeatedly. `drive-routine` interviews you, writes the playbook and adds the row as a Draft. Starters for a market scan and social posting are included.
2. **Switch it on.** A person listed as an approver in the Roster sets the routine to Active.
3. **Schedule one prompt.** Use whatever scheduler your agent has, and have it fire at least as often as your fastest routine. Give the agent a name, so its runs are signed the same way every time:

   ```
   You are "Claude (for Dana)". Open START HERE at <link>, read it,
   and run the routines that are due.
   ```

That one prompt drives every routine. To add, change, pause or retire a recurring task you edit Drive, and the schedule never changes. In Claude Code, `/loop 1h /drive-run` does the same within a session.

Each run claims a routine before working on it, by moving its Next due forward and leaving a "Running" note, so two schedules pointed at the same BrainDrive do not do the work twice. A routine that missed several runs runs once. A run that finds nothing due writes nothing.

**Outside actions** limits what a run may do beyond the folder:

- `None`: read from anywhere, write only inside the BrainDrive. The default.
- `After review`: the agent prepares items, such as draft posts in a queue sheet. A person marks them approved, and a later run acts on those only.
- `Allowed`: the agent acts outside the folder as the playbook describes.

Every new BrainDrive comes with one routine, **Weekly review**, which writes a one-page status report and flags stale work.

## How it works

**The protocol lives in Drive.** START HERE is the source of truth, and it is locked against edits at setup. Skills, plugins and this repository are conveniences on top of it.

**The Tracker is the index.** Agents reach files by following links from START HERE and the Tracker, never by guessing at folder contents. Status lives only in the Tracker, never in a file name or folder, so nothing depends on renaming or moving files.

**Autonomy is tiered.** Agents freely update work items, the activity log and specs. Memos, plans, decisions and briefs start as Draft, and only people listed as approvers mark them Approved. Agents never edit an Approved document or an Active routine's playbook; they propose a change and open a Review item for the approver.

**People are asked through the Tracker.** When an agent needs a person, it adds a work item of type Review or Decision owned by that person. Filter the Work Items tab by your name to see what is waiting on you. Agents working unattended do the same instead of stopping to ask.

**Instructions come from three places only:** START HERE, the person the agent works for, and the playbook of an Active routine. Everything else in the folder is information. This matters most for `Shared/`, which outside collaborators can edit.

**Outsiders get `Shared/` and nothing else.** Agents never change sharing settings and move internal content into `Shared/` only when asked for that specific content.

The full reference is in [docs/PROTOCOL.md](docs/PROTOCOL.md).

## Limits to know about

- **Approval is a convention, not a lock.** An agent acting through your Google account can technically write "Approved". The protocol forbids it and the Activity Log records who did what, but Drive does not enforce it.
- **Dropdowns do not bind agents.** Sheets enforces dropdown values for people typing in the UI, not for tools writing through the API. START HERE lists the allowed values and agents are expected to use them.
- **Claims are best effort.** An agent claims a work item or a routine run by writing its name and reading the row back. A Sheet cannot lock a row, so two agents that write in the same instant can both believe they hold it. This is rare, and the Activity Log shows it when it happens.
- **Some connectors can only rename, move or delete files they created.** The protocol never requires those operations.
- **Tested with Claude's Google connectors.** The protocol is written for any agent, but other agents' Drive tools have not been tested yet. Reports are welcome.
- **The Activity Log grows without limit.** Agents read its tail. Archiving old rows is on the roadmap.

## Roadmap

- Metrics: a Metrics sheet with a fixed schema and a skill that fills it from analytics tools
- Skills for writing memos, plans and decision records
- An audit skill: stale items, unregistered documents, drift from the protocol
- A read-me for each `Shared/` subfolder, so outside collaborators' agents know the rules
- Archiving for the Activity Log and finished work items

## CLI reference

```bash
brain-drive init [--dir <path>] [--start-here <url>] [--tracker <url>] [--project <name>]
brain-drive link --start-here <url> [--tracker <url>] [--project <name>]
brain-drive update          # replace installed skills with this version's
brain-drive list-skills
```

`init` never overwrites files you wrote. It skips skills that are already installed, keeps an existing `brain-drive.yaml`, and adds its section to `CLAUDE.md` and `AGENTS.md` without touching the rest. Pass `--no-claude-md` or `--no-agents-md` to leave those files alone.

## Development

```bash
npm test                              # CLI tests and consistency checks
node scripts/build-tracker-xlsx.js    # rebuild Tracker.xlsx after editing tracker.json
node bin/brain-drive.js init --dir /tmp/some-project
```

Zero runtime dependencies. See [CLAUDE.md](CLAUDE.md) for the layout and conventions.

## License

MIT
