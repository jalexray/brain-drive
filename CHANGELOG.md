# Changelog

Each entry names the protocol version it ships. The protocol version is the line under START HERE's title, and it changes only when an agent following an older START HERE would misread a newer Tracker. See "Versioning" in [docs/PROTOCOL.md](docs/PROTOCOL.md).

A BrainDrive that already exists keeps its START HERE until someone upgrades it. After updating the skills, ask an agent with the `drive-init` skill to "upgrade START HERE".

## 0.1.0 (2026-12-05)

First release. Protocol 0.1.

### The protocol

- **START HERE**, a Google Doc at the top of the folder that holds the whole protocol: the map of the folder, the rules, the Tracker's tabs and allowed values, and every procedure. An agent that has only the link to it can work in the folder.
- **The Tracker**, a Google Sheet with seven tabs: Work Items, Goals, Routines, Documents, Activity Log, Projects and Roster. Status lives only here, never in a file name or a folder.
- **Sessions**: check in with a focus, work, check out. Sessions overlap and end in any order, so the rows are the state and the Activity Log is the history.
- **Work items and Specs**: claim by writing your name and reading the row back, and leave where the work stands on its own row.
- **Tiered autonomy**: agents draft, and the approvers listed in the Roster approve. A request to a person is a Review or Decision work item owned by that person.
- **Goals and a chief of staff**: goals are rows, work items point at them, and one review procedure defines what is stale, waiting on a person or serving no goal.
- **Routines**: a row and a playbook, run by a loop prompt when due or by name when asked. A routine with Cadence On demand has no schedule and is how a company records its own way of doing a task.
- **Outsiders** see `Shared/` and nothing else.
- Six document templates (brief, memo, plan, decision record, Spec, routine playbook) and two starter routines that every BrainDrive begins with: Daily brief and Weekly review.

### Skills

- `drive-init`: create a BrainDrive, add a project, connect a repository, upgrade START HERE
- `drive-checkin`: load context at the start of a session
- `drive-work`: work items and Specs
- `drive-checkout`: record the session
- `drive-chief`: goals, alignment and briefs
- `drive-routine`: define a routine, with starter playbooks for a market scan and social posting
- `drive-run`: run the routines that are due, or one routine by name

Each skill finds START HERE, reads it and follows the procedure written there. The same folders work as a Claude Code plugin, in `.claude/skills/`, uploaded to the Claude app, and read as plain instructions by any other agent.

### Setup

- **Nothing to install**: give an agent the address of `drive-init`'s `SKILL.md` and it sets up the folder. It creates the Tracker by uploading `Tracker.xlsx`, by sending `tracker-requests.json` to a blank Sheet, or by hand from `tracker.json`, whichever its tools allow.
- **Claude Code plugin**: this repository is its own marketplace.
- **Command line**, for a code repository: `init`, `link`, `update`, `list-skills` and `new-skill`. It writes a `brain-drive.yaml` pointer and a section in `CLAUDE.md` and `AGENTS.md`. It only touches local files and never talks to Google.
- **Your own skills**: `new-skill` starts one from a template. `update` replaces only the folders named `drive-...` and leaves yours alone.

### Tested

Run against a real Drive folder with Claude's Google connectors:

- setup with the skills installed, and setup from the one sentence in the README with nothing installed
- `tracker-requests.json` sent to a blank Sheet in one call, then read back
- check-in, work and check-out by agents that had only the START HERE link
- the two starter routines, and an On demand routine defined by one agent and run by another
- upgrading START HERE in an existing folder

Not yet tried: installing the plugin in a Claude Code client, uploading the skills to the Claude app, and agents other than Claude. Reports are welcome.
