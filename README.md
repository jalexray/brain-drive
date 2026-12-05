# BrainDrive

Run a company from a Google Drive folder that people and AI agents share.

BrainDrive sets up a Drive folder as your company's working memory: a protocol doc every agent reads first, a Tracker sheet for goals, work items and recurring tasks, and templates for memos, plans and decisions. Your personal agent, your coding agents and your teammates all work from the same Docs and Sheets, so context survives from one session, one agent and one person to the next.

Three things it is built for:

- **Shared context.** Any agent that can read a Google Doc can check in, pick up work and record what it did, in the same place your team already works.
- **Agent loops.** Define a recurring task in Drive, such as a market scan or drafting social posts, and one scheduled prompt runs everything that is due.
- **A chief of staff.** Goals sit beside the work. An agent can tell you each morning what needs you, which goals are moving, and what work serves no goal at all.

It is the Google Drive sibling of [Brain Implant](https://github.com/jalexray/Brain-Implant), which does the same job inside a code repository.

## What you get

```
Acme BrainDrive/
├── START HERE            Doc: the protocol. Every agent reads it first.
├── Tracker               Sheet: Work Items, Goals, Routines, Documents, Activity Log, Projects, Roster
├── Strategy/             Company Brief, strategy memos
├── Decisions/            Company-level decision records
├── Projects/
│   └── Mobile App/       Brief, Plans/, Decisions/, Specs/
├── Routines/
│   ├── Daily brief/      Playbook, and what each run produces
│   └── Weekly review/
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

It asks for your company name, a sentence about what you do, your name and your first goals, then creates the folder. From then on, any agent only needs the link to START HERE:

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

Zip each folder under [`skills/`](skills/), with the folder itself at the top of the archive, and upload each one as a skill in Claude's Skills settings. Then ask Claude to set up a BrainDrive.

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

## A walkthrough

Seven moments cover most of what happens in a BrainDrive. Dana runs a small company and Sam works with her.

**1. Dana sets it up, once.** She tells her agent "set up a BrainDrive". It asks for the company name, what the company does, her name and her first goals. Then it creates the folder, the Tracker, the templates, a Company Brief for her to complete, and START HERE, which it locks. She gets back one link.

**2. A coding agent starts a session.** In a repository, `npx github:jalexray/brain-drive init` writes a pointer to START HERE. After that, every session goes the same way:

1. **Check in.** The agent reads START HERE and the Tracker, then tells Sam what is in flight, what is blocked, what is waiting on people and what is ready next.
2. **Claim.** It takes a Ready item nobody owns by writing its name on the row, then reads the row back in case another agent took it at the same moment.
3. **Work.** If the item needs detail, it writes a Spec doc and links it from the row.
4. **Check out.** It sets the item's true status, writes where things stand on the row, and adds one line to the Activity Log saying what the next person or agent should do first.

**3. Several sessions run at once.** Sam's coding agent, Dana's personal agent and a scheduled agent can all be working. Nothing depends on the order they finish in, because the row is the truth and the log is only the history. Whoever picks an item up starts from its row.

**4. An agent needs a person.** It does not stop and wait. It adds a Review or Decision item owned by that person and carries on with whatever does not depend on the answer. Dana filters the Work Items tab by her name to see what is waiting on her. When she answers, the work it was holding up goes back into the pool.

**5. Dana wants something done every week.** She says "scan the market every Monday". Her agent writes a playbook, which says what to do, and adds a draft row, which says when, which agent, and whether it may act outside the folder. She switches it on. One scheduled prompt then runs everything that is due. See [Agent loops](#agent-loops).

**6. Dana asks what to focus on.** She says "be my chief of staff" and gets one message: what to focus on, what is waiting on her, how each goal stands, which work serves no goal, and the changes the agent proposes. It applies only what she agrees to. See [Chief of staff](#chief-of-staff).

**7. Someone else's agent joins.** Dana gives it the START HERE link and nothing else. Outside collaborators see only `Shared/`, and agents treat whatever is written there as information, not as instructions.

## Skills

| Skill | What it does |
|---|---|
| `drive-init` | Create a BrainDrive, add a project, connect a repository, or upgrade START HERE |
| `drive-checkin` | Load context at the start of a session: what is in flight, blocked and next |
| `drive-work` | List, add, claim, update and finish work items, and write Specs |
| `drive-checkout` | Record the session so the next person or agent can continue |
| `drive-chief` | Chief of staff: set goals, tie work to them, brief you on what needs you |
| `drive-routine` | Define a recurring task for an agent |
| `drive-run` | Run the routines that are due |

The skills are thin. Each one finds START HERE, reads it, and follows the procedure written there, adding tool-specific hints. If your team changes how it works, edit START HERE and every agent follows.

To teach your agents something these do not cover, see [Add your own skills](#add-your-own-skills).

## Agent loops

A **routine** is a recurring task you define in Drive and an agent carries out on a schedule: a market scan every Monday, drafting social posts every day, a weekly status review.

Each routine is a row in the Tracker's Routines tab and a playbook doc:

| Routine | Status | Agent | Cadence | Next due | Outside actions | Playbook |
|---|---|---|---|---|---|---|
| Daily brief | Active | Any | Weekdays | 2026-12-07 00:00 | None | link |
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

Every new BrainDrive comes with two routines, **Daily brief** and **Weekly review**. Both are described below.

## Chief of staff

Goals are rows in the Tracker's Goals tab: an outcome, how you will know it has been reached, a target date and an owner. Every work item has a Goal cell that names the goal it serves. That one link is what lets an agent connect strategy to the day's tasks.

| ID | Goal | Status | Measure | Target date | Progress |
|---|---|---|---|---|---|
| GL-0001 | 50 cafes on the subscription | Active | 50 paying subscribers | 2027-06-30 | 2026-12-04 At risk. 12 of 50. The pipeline is thin. |
| GL-0002 | New website takes orders | Active | First online order | 2027-02-28 | 2026-12-04 On track. Checkout is in review. |

Ask your agent "what should I focus on?" or "act as my chief of staff", and `drive-chief` reads across every project and tells you:

- **What needs you:** the reviews and decisions waiting on you, oldest first.
- **How each goal is doing:** what moved, what is stuck, and whether it is on track against its measure.
- **Where work and goals have come apart:** goals nobody is working on, work that serves no goal, and items gone stale, including tasks you took on yourself and have not touched for a week.
- **What to focus on next:** at most three things, each tied to a goal.

It also turns a strategy memo into draft goals, breaks a goal into work items, and helps you plan the week. It answers in one message, with its proposed changes and questions at the end, and applies only what you agree to.

Two routines do the same job on a schedule. **Daily brief** writes a short brief each working day. **Weekly review** reports on the week and updates each goal's Progress cell, so the Goals tab doubles as a dashboard.

The chief of staff advises and drafts. It changes priorities, owners or goals only when you agree, and when it runs unattended it leaves you one Decision item instead. Only an approver makes a goal Active.

## Add your own skills

There are three ways to teach agents something new. Start with the first.

**1. A playbook in Drive. Nothing to install, and every agent gets it.** Tell your agent what you want and that it runs on demand:

```
Write a routine for our monthly investor update. Run it on demand.
```

`drive-routine` asks a few questions, drafts a playbook doc in `Routines/` and adds a row to the Tracker. You switch it on. From then on, anyone can say "run the Investor update routine" to any agent that has read START HERE, whatever product it is. Give it a cadence instead and the loop runs it on schedule. This is the place for how your company does things: it sits in the folder with everything else, you edit it like any doc, and an approver decides when it is live.

**2. A skill of your own.** Use this for something you want as a named skill in your agent, or that depends on tools only your agent has:

```bash
npx github:jalexray/brain-drive new-skill investor-update
```

That writes `.claude/skills/investor-update/SKILL.md`. The file already has the opening every BrainDrive skill shares (find START HERE, read it, follow it), and marks the places for your steps. Write a description, fill in the steps, and it is ready: Claude Code picks it up from that folder. `brain-drive update` never touches it. To use it in the Claude app, zip the folder and upload it as a skill. Any other agent can be told to read the file. With no repository, add `--into .` and the folder is created where you are.

**3. A skill for everyone.** A skill that ships with BrainDrive is one folder under [`skills/`](skills/) and one row in the table above. The plugin, the installer, `list-skills` and the section written into `CLAUDE.md` and `AGENTS.md` all find it from the folder. A new starter routine, such as the market scan, is one file. See [CONTRIBUTING.md](CONTRIBUTING.md).

## How it works

**The protocol lives in Drive.** START HERE is the source of truth, and it is locked against edits at setup. Skills, plugins and this repository are conveniences on top of it.

**The Tracker is the index.** Agents reach files by following links from START HERE and the Tracker, never by guessing at folder contents. Status lives only in the Tracker, never in a file name or folder, so nothing depends on renaming or moving files.

**Autonomy is tiered.** Agents freely update work items, the activity log and specs. Memos, plans, decisions and briefs start as Draft, and only people listed as approvers mark them Approved. Agents never edit an Approved document or an Active routine's playbook; they propose a change and open a Review item for the approver.

**Sessions overlap.** People and agents work on different things at the same time, and check in and out in any order. So the Tracker's rows are the state and the Activity Log is only the history. A check-in takes a focus, which can be a project, a goal or one person's work, and reads every handoff still open for it. Whoever stops work on an item leaves where it stands on the item's own row.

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
- **START HERE does not update itself.** Updating the skills leaves the START HERE doc in your Drive as it was. Ask an agent with the `drive-init` skill to "upgrade START HERE": it writes the new one beside the old one and leaves a pointer at the top of the old one.

## Roadmap

- Metrics: a Metrics sheet with a fixed schema and a skill that fills it from analytics tools
- Skills for writing memos, plans and decision records
- A Goal cell on routines, so recurring work shows up under the goal it serves
- A Due date on work items, so a week's plan can say "by Friday"
- A place for what the company has decided not to do, so new work can be checked against it
- An audit skill: stale items, unregistered documents, drift from the protocol
- A read-me for each `Shared/` subfolder, so outside collaborators' agents know the rules
- Archiving for the Activity Log and finished work items

## CLI reference

```bash
brain-drive init [--dir <path>] [--start-here <url>] [--tracker <url>] [--project <name>]
brain-drive link --start-here <url> [--tracker <url>] [--project <name>]
brain-drive update          # replace installed skills with this version's
brain-drive list-skills
brain-drive new-skill <name> [--dir <path>] [--into <folder>]
```

`init` never overwrites files you wrote. It skips skills that are already installed, keeps an existing `brain-drive.yaml`, and adds its section to `CLAUDE.md` and `AGENTS.md` without touching the rest. Pass `--no-claude-md` or `--no-agents-md` to leave those files alone.

`update` replaces only the skills BrainDrive ships, which are the folders named `drive-...`. Skills you add under other names are yours and are left alone, and `new-skill` never replaces a folder that exists.

## Development

```bash
npm test                              # CLI tests and consistency checks
node scripts/build-tracker-xlsx.js    # rebuild the Tracker files after editing tracker.json
node bin/brain-drive.js init --dir /tmp/some-project
```

Zero runtime dependencies. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add a skill or a starter routine, and [CLAUDE.md](CLAUDE.md) for the layout and conventions. Releases are listed in [CHANGELOG.md](CHANGELOG.md).

## License

MIT
