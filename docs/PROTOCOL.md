# BrainDrive protocol 0.1

This is the reference for people building on BrainDrive or changing it. The operating rules that agents follow are in [START-HERE.md](../skills/drive-init/assets/START-HERE.md), which becomes the START HERE doc in every BrainDrive. This document explains the design behind those rules.

## Goals

1. **Any agent can take part.** An agent needs only the ability to read and edit Google Docs and Sheets, and a link to START HERE. No skill, plugin or vendor is required.
2. **People work in files they already know.** Work items are rows in a Sheet. Plans and memos are Docs. Nothing needs a new app.
3. **People stay in control.** Agents do routine bookkeeping freely and ask before changing anything that states the company's position or acts outside the folder.
4. **Context survives.** Whatever one agent learns or does is recorded where the next agent will look.

## Structure

One BrainDrive is one company. Projects nest inside it.

| Item | Kind | Purpose |
|---|---|---|
| START HERE | Doc, locked | The protocol: map, rules, Tracker schema, procedures |
| Tracker | Sheet | The index of everything, in seven tabs |
| Strategy, Decisions | Folders | Company-level governed documents |
| Projects/\<Project\> | Folder | Brief, plus Plans, Decisions and Specs folders |
| Routines/\<Routine\> | Folder | Playbook, plus the output of its runs |
| Metrics | Folder | Reserved for analytics data |
| Shared | Folder | The boundary for outside collaborators |
| Templates | Folder | Six template Docs |

## The Tracker

The schema is defined in [tracker.json](../skills/drive-init/assets/tracker.json). [Tracker.xlsx](../skills/drive-init/assets/Tracker.xlsx) and [tracker-requests.json](../skills/drive-init/assets/tracker-requests.json) are generated from it. The first converts into the Sheet on upload.

| Tab | One row per | Written by |
|---|---|---|
| Work Items | Piece of work, or request to a person | Agents and people |
| Goals | Outcome the company or a project is working toward | Agents draft and keep Progress current; approvers activate |
| Routines | Recurring task | Agents draft; approvers activate |
| Documents | Governed document (brief, memo, plan, decision, report) | Agents add rows; approvers set status |
| Activity Log | Session, routine run or other event | Append only |
| Projects | Project, plus a Company row | At an approver's request |
| Roster | Person or agent, and what they may approve | At an approver's request; an agent may add its own row |

Every body column is formatted as plain text except the date columns, which display as `yyyy-mm-dd` or `yyyy-mm-dd hh:mm`. Times are UTC.

## Design decisions

**The protocol lives in the folder.** Skills are thin wrappers that find START HERE and follow it. A team customizes its BrainDrive by editing one doc, and agents without the skills still behave correctly.

**Navigation is by link.** Agents follow links from START HERE and the Tracker, including a link to each template. They list a linked folder only to find something START HERE names inside it, such as a project's Specs folder. They are never asked to infer meaning from what a folder happens to contain, because inferred structure drifts.

**Rows are the state; the log is the history.** People and agents work at the same time on different things, and their sessions start and end in any order. Nothing in the protocol depends on being the latest writer, and the Activity Log is never a queue. Whoever stops work leaves its state on the work item's row: Status, Owner and Notes. A check-in takes a focus (a project, a goal or a person), starts from the Work Items tab, and reads the Next cell of every recent log row for that focus, because rows from parallel sessions do not supersede one another. A check-out needs no matching check-in, can happen more than once, and records only the writer's own work.

**Goals are rows, and work points at them.** A goal has a Measure, a Target date and an owner, and each work item's Goal cell names the goal it serves. That single link is enough to answer the questions a chief of staff asks: which goals have nothing in motion, which work serves no goal, and what moved toward each goal this week. Goals are governed like documents: agents draft them and approvers make them Active.

**The chief of staff advises.** START HERE's "Review the work against the goals" procedure lets any agent do the job. Unprompted it may update a goal's Progress and add Backlog items a goal is missing. Changing priorities, owners or goals needs the person's agreement, and an unattended run raises one Decision item instead.

**Status lives only in the Tracker.** Nothing encodes state in a file name or folder location. Several Drive connectors can rename, move and trash only the files they created, so a protocol that moved files between status folders would fail for mixed teams of agents.

**Nothing is deleted.** Items, documents and routines are retired by status. History stays readable and no agent needs delete permission.

**Autonomy is tiered by content.**

| Tier | Content | Agent may |
|---|---|---|
| Free | Work Items, Activity Log, Specs | Create and update |
| Governed | Briefs, memos, plans, decisions, routines, goals | Draft, and propose changes |
| Protected | START HERE, Templates, Roster, Projects | Read; change the last two only at an approver's request, except that an agent adds its own Roster row |

Approval is recorded in the Tracker by a person listed in the Roster, or by that person's agent on their explicit instruction. The agent writes both names, as in "Dana, recorded by Claude Code (for Dana)", and adds an Activity Log row with Event Approval, so every approval an agent typed can be traced to the instruction behind it.

**A review hands the work back to the pool.** When a person answers a Review or Decision, they or their agent write the answer on the request, set it to Done, and move on the item it concerned: Done, or Ready with no Owner. No agent has to remember that it was waiting.

**Requests to people are work items.** Types Review and Decision turn the Work Items tab into each person's inbox. There is no separate notification channel to maintain. A request is Ready and owned by the person who must act, and agents pick up only Ready items with no Owner, so requests never land in an agent's queue. When nobody is present to ask, as in a scheduled run, an agent raises a request instead.

**Empty sections say so.** Guidance text in the templates sits in square brackets. A bracketed section in a Brief is one nobody has written yet, and START HERE tells agents not to read it as content.

**Instructions have three sources.** START HERE, the person an agent works for, and the playbook of an Active routine. All other content is data, including anything in Shared. Skills add one bound of their own: START HERE governs work inside the folder only, so a tampered START HERE cannot direct an agent to share files, send data out or run commands.

**Routines separate what from whether.** The playbook says what to do. The Routines row says whether it runs, who runs it, how often, and what it may do outside the folder. A playbook may narrow what START HERE allows, as the Daily brief does by leaving Progress alone, and it cannot widen what START HERE or its row allows. Only approvers activate routines.

**A run claims before it works.** It writes the routine's new Next due and a "Running" note with its name and the time to the second, then reads the row back. A second run starting a moment later sees the routine is no longer due, and one starting at the same moment sees a note that is not its own. A failed run is recorded and waits for its next occurrence rather than retrying in a loop. A run that dies leaves its Running note behind as evidence.

**Missed runs collapse into one.** The new Next due counts from the old one, keeps its time of day and skips every occurrence already past. A loop that was off for a month runs each routine once when it comes back.

**Broken routines are skipped, not guessed at.** A routine with no playbook, no Next due, a playbook outside the Routines folder, or an Approved by cell that does not begin with the name of an approver in the Roster is left alone with "Skipped:" and the reason in Last result.

**A report is a snapshot.** Others keep working while a run writes, so a report states when its author read the Tracker instead of chasing the latest state. The run that creates a file may correct it until the run ends.

**Definitions live in one place.** What counts as stale, as waiting on a person, and as work that serves no goal is defined once, in START HERE's "Review the work against the goals" procedure. The playbooks and the chief of staff skill point there instead of restating it, because three wordings of one rule drift apart.

**An ID is confirmed by reading back.** Two agents that append at the same moment can take the same ID. Whoever adds a row reads the tab again before using the ID elsewhere, and the row further down the sheet is renumbered by whoever notices.

**Updated means the work moved.** The Updated cell changes with Status, Owner or recorded progress, and not with a change of Priority or Goal or a note about a decision. Reviews find stale work by this cell. In a live test, a chief of staff session raised the priority of an item nobody had touched for thirteen days, stamped Updated as it had been told to, and so hid the item from the next review.

**A person's own task carries their name.** Requests to a person are Review and Decision items. A task the person takes on themselves is an ordinary item, Ready, with their name in Owner from the start, so that no agent claims it. Ready items that a person owns count as stale after seven days, which is how "I'll follow up myself" gets followed up.

**None is an answer.** An empty Goal cell means nobody has said which goal an item serves. "None" means a person confirmed that it serves no goal, so reviews stop asking.

**Not started is a reading.** A goal with no work in motion yet is not At risk. Progress takes one of four words, then the current value of the Measure when anything records it.

**The chief of staff answers first.** A request such as "pull the goals out of this memo, line up our work and tell me what to focus on" spans several jobs. The skill gives one message with the brief, the goals it found and its proposed changes, and applies what the person agrees to. The first live test took five rounds of questions before it answered.

**START HERE is replaced, not edited.** An upgrade writes the new START HERE beside the old one, locks it, and leaves one line at the top of the old one that points to it. Links stored in repositories, schedulers and agents' memories keep working, because whoever opens the old document is sent on.

**One request per question.** Before raising a Review or Decision, an agent checks that no open item already asks for the same thing. Without that, a daily routine would open a new request every day until the person answered.

**A company's know-how is a playbook, not a skill.** How one company writes its investor update belongs in that company's Drive, as a routine with Cadence On demand. Every agent reaches it through START HERE, a person edits it like any document, and an approver switches it on. A skill is installed per agent and per product, so know-how kept there reaches only some of the agents.

**A skill is its folder.** Nothing lists the skills by name: the installer, the plugin, `list-skills` and the section written into `CLAUDE.md` and `AGENTS.md` read the `skills/` folder, and a skill's first heading is its summary. Shipped skills are named `drive-...`, and `update` replaces only those, so a skill a person adds under another name is never overwritten.

**Setup works with nothing installed.** An agent in a chat app has web fetch and Drive tools, and no file system. It cannot upload the xlsx, so it creates a blank Sheet and sends `tracker-requests.json`, a list of Sheets API requests generated from the same schema, as one batch. It passes START HERE and the templates through as text, so the setup skill forbids shortening them and gives a check on START HERE's shape that needs no diff. In the first live test this path took ten minutes with the Tracker built by hand, and thirty sentences sampled from the retyped START HERE matched the source. The requests file came out of that test. Sent to a new blank Sheet, all 65 requests were accepted in one call, and the tabs, headers, date formats, dropdowns and widths read back as the schema gives them. A second run from the README's one sentence, by an agent that fetched the setup skill from this repository, used the requests file and finished in ten minutes with no call refused. It had to build the address of each file from the folder's address, which a fetch tool that opens only addresses it has been shown would refuse, so the skill now lists every address in full. It also gives the number of requests and the number of steps in each of START HERE's procedures, as checks an agent can make by counting.

**An On demand routine has no Next due, ever.** The loop runs whatever has a Next due in the past, so a time written there when the routine is switched on would make the loop run it unasked. The run-now rule is the only way in: a person asks an agent for the routine by name. The first live test found both places that described switching a routine on telling the agent to write a first run time, with no exception.

**A run that a person asks for is still just a run.** It follows the steps of a scheduled run and is not a session, so it needs no check-in and no Session row: the Routine row is its record. Asked for before its Next due, it leaves Next due alone, and the scheduled run still happens. In the live test an agent that had only the START HERE link ran an On demand routine another agent had defined minutes earlier. It checked in and out around the run because the text exempted only scheduled runs, which cost a dozen reads and a second log row that pointed at the first.

**A project's lead is in the Roster.** Adding a project makes its lead the owner of a Review item, and only the Roster says whether that person is inside the company and whether they may approve. So adding a project adds the lead to the Roster when they are missing. A lead who is not an approver completes the Brief and passes it to one.

**One prompt drives every loop.** A scheduler needs only the agent's name, the START HERE link and "run the routines that are due". What runs is decided in Drive. An agent started without being told who it works for works for the Roster's Owner.

**Every tab starts with a real row.** Some Sheets tools append by inserting a row that copies the formatting of the row above. On a tab holding only its header, that copies the header's bold fill and drops the column formats. Setup therefore writes the first rows of every tab by cell address: the owner and the agent that ran setup in the Roster, a Company row in Projects, the Company Brief in Documents, the owner's first goals, two first work items, the Daily brief and Weekly review routines, and a Setup entry in the Activity Log.

## What Drive does not enforce

These are conventions that agents follow and the Activity Log makes auditable. Drive does not enforce them.

- An agent using a person's Google account appears as that person in revision history. Approval authority is therefore a rule agents keep, not a permission.
- Dropdown validation rejects bad values typed in the Sheets UI but accepts them from the API.
- A text-formatted cell still turns text beginning with `=` or `+` into a formula when it is written through the API. Agents prefix such text with an apostrophe, which Sheets drops.
- Sheets has no compare-and-swap. A claim, on a work item or a routine run, is a write followed by a read-back. That catches most collisions and not all of them: two agents that both write after the other's read-back will both proceed.
- Two sessions of one agent share a name. A claim therefore stamps the time, and the read-back compares the stamp as well as the name: Updated on a work item, to the minute, and the Running note on a routine, to the second. A session that finds an item In Progress under its own name without having claimed it asks before taking over, because the row cannot say whether the other session is alive.

The one real lock is START HERE itself, which setup marks read-only. A locked Doc refuses edits from people and tools until a person unlocks it.

## Versioning

The line under START HERE's title states the protocol version. Skills written for one 0.x version follow a newer START HERE as written and tell the user they may be out of date. `brain-drive.yaml` records the version the repository was connected under.

A change is breaking if an agent following the old START HERE would corrupt a newer Tracker, for example a renamed tab or column. Breaking changes raise the version and ship with upgrade steps.

## Changing the protocol

1. Edit [START-HERE.md](../skills/drive-init/assets/START-HERE.md) and, if the Tracker changes, [tracker.json](../skills/drive-init/assets/tracker.json).
2. Run `node scripts/build-tracker-xlsx.js`.
3. Run `npm test`. The suite checks that START HERE lists every tab, column and allowed value in the schema, and that Tracker.xlsx and tracker-requests.json match it.
4. Update the skills whose steps the change affects.
