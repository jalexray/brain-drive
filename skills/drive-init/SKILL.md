---
name: drive-init
description: Set up a BrainDrive in Google Drive (a shared folder with a START HERE protocol doc, a Tracker sheet, document templates and a first routine), add a project to an existing BrainDrive, or connect a code repository to one. Use when the user asks to create, set up or initialize a BrainDrive, to add a project to it, or to point a repo at it.
---

# Set up a BrainDrive

A BrainDrive is a Google Drive folder that people and AI agents share as working memory. Everything an agent needs to work in it is written in its START HERE doc, so this skill's job is to create the folder correctly once.

This skill has three jobs. Pick the one the user asked for:

- **New BrainDrive**: the steps below.
- **Add a project** to an existing BrainDrive: see "Add a project".
- **Connect a repository** to an existing BrainDrive: see "Connect a repository".

## What you need

Tools that can create folders, Google Docs and Google Sheets in the user's Drive, and edit Sheets. If you lack them, stop and tell the user which are missing. In Claude these are the Google Drive, Docs and Sheets connectors.

The files to create come from this skill's `assets` folder:

| File | Becomes |
|---|---|
| [assets/START-HERE.md](assets/START-HERE.md) | The START HERE doc |
| [assets/Tracker.xlsx](assets/Tracker.xlsx) | The Tracker sheet |
| [assets/tracker.json](assets/tracker.json) | The Tracker's schema, for building it by hand |
| [assets/templates/](assets/templates/) | Six template docs: brief, memo, plan, decision, spec, routine-playbook |
| [assets/weekly-review-playbook.md](assets/weekly-review-playbook.md) | The playbook of the first routine |

If you are following this file without the folder beside it, fetch each one from `https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/`.

Do not retype a file you can upload. If your tools accept a local file by path or reference, fill in placeholders with a script and upload the result. Retyping is slower and invites copying errors.

## New BrainDrive

### 1. Ask, then check

Ask the user, in one message:

1. The company or venture name.
2. One or two sentences on what it does and for whom.
3. Their name as it should appear in the Roster.
4. Where in Drive the folder should go. The default is the top of My Drive.
5. A first project name, if they have one. It is optional; company-wide work needs no project.
6. Whether to switch on the Weekly review routine now. It writes a one-page status report each week and changes nothing else.

Then search Drive for a Google Doc titled "START HERE" whose text contains "BrainDrive protocol". If one already exists for this company, stop and offer to add a project or connect a repository instead.

Work out your own stable name, such as "Claude Code (for Dana)": your product name, then the user's name. Use it wherever these steps say "your name".

### 2. Create the folders

Create a folder named `<Company> BrainDrive` in the place the user chose. Inside it create seven folders: `Strategy`, `Decisions`, `Projects`, `Routines`, `Metrics`, `Shared`, `Templates`. Inside `Routines` create `Weekly review`.

Keep the link to every folder and file you create, in every step. START HERE and the Tracker are built from them.

Store clean links only: `https://drive.google.com/drive/folders/<id>`, `https://docs.google.com/document/d/<id>/edit` and `https://docs.google.com/spreadsheets/d/<id>/edit`. Drop any query string your tool adds after the ID. It can carry an account identifier, and these links end up in documents other people read.

### 3. Create the Tracker

Upload `assets/Tracker.xlsx` into the root folder as a Google Sheet titled `Tracker`. Drive converts it, keeping the six tabs, frozen header rows, dropdowns, date formats and column widths.

If you cannot upload a file, create a blank Google Sheet titled `Tracker` and build it from `assets/tracker.json`: one tab per entry in `tabs`, in order, with the column names in row 1, bold and frozen. Columns with `values` get a dropdown of those values. Columns with `format` get that date format. Every other column is formatted as plain text. If your tools cannot format cells, write the header rows, carry on, and tell the user at the end that the dropdowns and formats are missing.

Read the list of tabs back and check there are six: Work Items, Routines, Documents, Activity Log, Projects, Roster.

### 4. Create the templates

In `Templates`, create one Google Doc per file in `assets/templates/`, converting the Markdown to native headings:

| File | Doc title |
|---|---|
| `brief.md` | Template: Brief |
| `memo.md` | Template: Memo |
| `plan.md` | Template: Plan |
| `decision.md` | Template: Decision |
| `spec.md` | Template: Spec |
| `routine-playbook.md` | Template: Routine Playbook |

Text in square brackets in a template is guidance for whoever fills it in. Keep it as it is.

### 5. Create the Company Brief and the first playbook

- In `Strategy`, create a Google Doc titled `Company Brief` from `assets/templates/brief.md`. Fill in the header line and "What this is" from the user's answers. In every section you have no facts for, leave the guidance in its square brackets, which tells readers the section is still empty. Do not invent goals, people or status.
- In `Routines/Weekly review`, create a Google Doc titled `Playbook: Weekly review` from `assets/weekly-review-playbook.md`, replacing `{{OWNER}}` with the user's name and `{{DATE}}` with today's date.

### 6. Create START HERE

Take `assets/START-HERE.md` and replace every placeholder:

| Placeholder | Value |
|---|---|
| `{{COMPANY}}` | The company name |
| `{{DATE}}` | Today's date, YYYY-MM-DD |
| `{{ROOT_URL}}` | Link to the `<Company> BrainDrive` folder |
| `{{TRACKER_URL}}` | Link to the Tracker |
| `{{STRATEGY_URL}}`, `{{DECISIONS_URL}}`, `{{PROJECTS_URL}}`, `{{ROUTINES_URL}}`, `{{METRICS_URL}}`, `{{SHARED_URL}}`, `{{TEMPLATES_URL}}` | Link to each folder |
| `{{TEMPLATE_BRIEF_URL}}`, `{{TEMPLATE_MEMO_URL}}`, `{{TEMPLATE_PLAN_URL}}`, `{{TEMPLATE_DECISION_URL}}`, `{{TEMPLATE_SPEC_URL}}`, `{{TEMPLATE_PLAYBOOK_URL}}` | Link to each template doc from step 4. The last is Template: Routine Playbook. |

Create the result in the root folder as a Google Doc titled `START HERE`. Check that no `{{` is left in it.

### 7. Write the first rows

Every tab needs one real row before anyone appends to it. Some Sheets tools append by inserting a row that copies the formatting of the row above, and on an empty tab the row above is the header. So write these rows to exact cell ranges starting at row 2, not with an append.

Dates are YYYY-MM-DD and times are YYYY-MM-DD HH:MM, both in UTC.

**Roster**, rows 2 and 3:

| Name | Kind | Role | Access | Approves | Notes |
|---|---|---|---|---|---|
| the user | Person | Owner | Internal | All | |
| your name | Agent | A few words, such as "Dana's coding agent" | Internal | | Set up this BrainDrive. |

**Projects**, row 2: `Company`, `Active`, the user's name, the root folder link, the Company Brief link, an empty Repos cell, and "Work that belongs to no single project."

**Documents**, row 2: `Company Brief`, `Brief`, `Company`, `In Review`, the user's name, two empty approval cells, the Company Brief link, today's date, and a one-sentence summary of the company.

**Work Items**, rows 2 and 3:

| ID | Title | Type | Status | Priority | Project | Owner | Requested by | Spec | Created | Updated | Blocked by | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| WI-0001 | Complete and approve the Company Brief | Review | Ready | P1 | Company | the user | your name | | today | today | | Replace the guidance in square brackets, then set its Status to Approved in the Documents tab. Followed by the Company Brief link. |
| WI-0002 | Add the team to the Roster | Task | Ready | P2 | Company | the user | your name | | today | today | | List each person and agent, mark outsiders External, and say who approves what. |

**Routines**, row 2: `RT-0001`, `Weekly review`, then Status, `Any`, `Weekly on Monday`, then Next due, two empty cells for Last run and Last result, `None`, the playbook link, the `Weekly review` folder link, `Company`, then Approved by.

- If the user said to switch it on: Status is `Active`, Next due is the coming Monday at 00:00, and Approved by is the user's name, then "recorded by" and your name, as in "Dana, recorded by Claude Code (for Dana)".
- Otherwise: Status is `Draft`, and Next due and Approved by stay empty.

**Activity Log**, row 2: the time now, your name, the user's name, `Company`, `Setup`, "Created the BrainDrive: folders, Tracker, templates, Company Brief and the Weekly review routine.", `WI-0001, WI-0002, RT-0001`, the START HERE link, and "Owner: complete the Company Brief (WI-0001)."

If the user switched the routine on, also write row 3: the time now, your name, the user's name, `Company`, `Approval`, "Dana switched on the Weekly review routine during setup." with the user's name in place of Dana, `RT-0001`, the playbook link, and an empty Next cell.

### 8. Add the first project

If the user named a project, follow "Add a project" below. From here on every tab has a real row, so new rows are added below the last one in the usual way.

### 9. Lock START HERE

If your Drive tool can lock a file (make it read-only), lock START HERE with the reason "BrainDrive protocol. Unlock to change it." A locked doc refuses edits from people and agents until a person unlocks it. If you cannot lock it, tell the user they can do so from File > Lock in Google Docs.

### 10. Check and report

Read back START HERE and one row from each Tracker tab. Confirm that the links in START HERE open the right things, that dates display as dates, and that no row came out bold like a header.

Then tell the user, with links:

- The BrainDrive folder, START HERE and the Tracker.
- The work items waiting on them.
- Whether the Weekly review routine is on, and that its Next due is in UTC and theirs to change.
- How to bring in another agent: give it the START HERE link and say "read this and follow it".
- How to start the loop: schedule any agent with Drive access, daily or more often, with a prompt that carries the agent's name and the link:

  > You are "Claude (for Dana)". Open START HERE at <link>, read it, and run the routines that are due.

- That sharing is theirs to set up. Nothing was shared, and outside collaborators should be given access to subfolders of `Shared` only.

If you are working in a code repository, offer to connect it (see "Connect a repository").

## Add a project

Use this on an existing BrainDrive. Read its START HERE first and follow its "Add a project" procedure, which is the source of truth. In short:

1. Check the user is listed in the Roster with something under Approves. Projects are created at an approver's request.
2. Create `Projects/<Project>` with `Plans`, `Decisions` and `Specs` folders inside.
3. Create `<Project> Brief` in the project folder from the Brief template. Fill in the header line and what the user told you, and leave the bracketed guidance in the sections you have no facts for.
4. Add a row to the Projects tab: the project name, `Active`, the lead, the folder link, the Brief link, any repository URLs, and a one-sentence summary.
5. Add a row to the Documents tab for the Brief, with Status `In Review`.
6. Add a Review work item owned by the project's lead: "Complete and approve the <Project> Brief", Status `Ready`, the project's name, your name in Requested by, and the Brief link in Notes.
7. Add an Activity Log row with Event `Setup`.

## Connect a repository

Do this when the user wants a code repository's agents to find the BrainDrive.

1. Write `brain-drive.yaml` at the repository root:

   ```yaml
   # BrainDrive pointer. This repo's plans, decisions and work items live in Google Drive.
   # https://github.com/jalexray/brain-drive
   protocol: "0.1"
   start_here: "<link to START HERE>"
   tracker: "<link to the Tracker>"
   project: "<name from the Projects tab>"
   ```

2. If the repository has no BrainDrive section in `CLAUDE.md` or `AGENTS.md`, tell the user that `npx brain-drive init` adds one, along with these skills. Do not edit those files yourself unless asked.
3. If the project's row in the Projects tab has no entry under Repos and the user is an approver, add the repository URL there.

## Tool notes for Claude's Google connectors

- Create a Doc from Markdown: Drive `create_file` with `contentMimeType: "text/markdown"`. It converts headings, tables, links and lists.
- Upload the Tracker: Drive `create_file` with `contentMimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"` and the file passed as a file reference in `base64Content`.
- Write the first rows with Sheets `update_values` on ranges such as `'Roster'!A2:F2`. Do not use `append_values` on an empty tab.
- Lock a file: Drive `update_file` with `readOnly: true` and a `readOnlyReason`.
- Folder and file links come back as `viewUrl` when you create them. Cut everything from the `?` onwards before you store one.
- `create_file` can report a `fileSize` of 1 for a converted Doc. That is not a failure. Read the Doc back if you want to be sure.
- When you read a Doc back with Drive `read_file_content`, the text comes with Markdown escapes, so `_` in a link shows as `\_`. The Doc itself is right.

## Limits

- Create only what these steps name. Do not move, rename, share or delete anything that already exists in the user's Drive.
- Do not share the folder with anyone. Sharing is the user's decision.
- Do not put secrets, API keys or passwords anywhere in the BrainDrive.
