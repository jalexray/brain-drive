---
name: drive-init
description: Set up a BrainDrive in Google Drive (a shared folder with a START HERE protocol doc, a Tracker sheet for goals, work items and routines, document templates and two starter routines), add a project to an existing BrainDrive, connect a code repository to one, or upgrade its START HERE doc after the skills have been updated. Use when the user asks to create, set up or initialize a BrainDrive, to add a project to it, to point a repo at it, or to upgrade START HERE.
---

# Set up a BrainDrive

A BrainDrive is a Google Drive folder that people and AI agents share as working memory. Everything an agent needs to work in it is written in its START HERE doc, so this skill's job is to create the folder correctly once.

This skill has four jobs. Pick the one the user asked for:

- **New BrainDrive**: the steps below.
- **Add a project** to an existing BrainDrive: see "Add a project".
- **Connect a repository** to an existing BrainDrive: see "Connect a repository".
- **Upgrade START HERE** after the skills have been updated: see "Upgrade START HERE".

## What you need

Tools that can create folders, Google Docs and Google Sheets in the user's Drive, and edit Sheets. If you lack them, stop and tell the user which are missing. In Claude these are the Google Drive, Docs and Sheets connectors.

The files to create come from this skill's `assets` folder:

| File | Becomes |
|---|---|
| [assets/START-HERE.md](assets/START-HERE.md) | The START HERE doc |
| [assets/Tracker.xlsx](assets/Tracker.xlsx) | The Tracker sheet |
| [assets/tracker-requests.json](assets/tracker-requests.json) | The Tracker as a list of Sheets API requests, for when you cannot upload a file |
| [assets/tracker.json](assets/tracker.json) | The Tracker's schema, for building it by hand |
| [assets/templates/](assets/templates/) | Six template docs: `brief.md`, `memo.md`, `plan.md`, `decision.md`, `spec.md`, `routine-playbook.md` |
| [assets/daily-brief-playbook.md](assets/daily-brief-playbook.md) | The playbook of the Daily brief routine |
| [assets/weekly-review-playbook.md](assets/weekly-review-playbook.md) | The playbook of the Weekly review routine |

If you are following this file without the folder beside it, fetch each one from its address. Every file is listed, because some fetch tools open only an address they have been shown in full:

```
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/START-HERE.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/Tracker.xlsx
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/tracker-requests.json
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/tracker.json
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/templates/brief.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/templates/memo.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/templates/plan.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/templates/decision.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/templates/spec.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/templates/routine-playbook.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/daily-brief-playbook.md
https://raw.githubusercontent.com/jalexray/brain-drive/main/skills/drive-init/assets/weekly-review-playbook.md
```

Do not retype a file you can upload. If your tools accept a local file by path or reference, fill in placeholders with a script and upload the result. Retyping is slower and invites copying errors.

If you have no file system, as in a chat app, you cannot upload. Pass each file's text as the new document's content, unchanged except for its placeholders. Do not shorten it or reword it: START HERE is the protocol, and every agent that comes later follows the copy you make.

## New BrainDrive

### 1. Ask, then check

Ask the user, in one message:

1. The company or venture name.
2. Two or three sentences on what it does, for whom, and why it exists.
3. Their name as it should appear in the Roster.
4. One to three goals for the next few months. For each: the outcome, how they will know it has been reached, and by when. They may skip this and set goals later.
5. Where in Drive the folder should go. The default is the top of My Drive.
6. A first project, if they have one: its name, one sentence on what it is, who leads it, and whether that person is outside the company. It is optional; company-wide work needs no project.
7. Whether to switch on the two starter routines now: a Daily brief each weekday and a Weekly review each Monday. Both read the Tracker and write a report. Neither changes anything else or acts outside the folder.

Then search Drive for a Google Doc whose title begins "START HERE" and whose text contains "BrainDrive protocol". If one names this company in its title, stop and offer to add a project or connect a repository instead. One that names a different company is unrelated: leave it alone and carry on. If a title names no company, read the document's first lines to see whose it is. A title that begins "Replaced" is an old copy of a START HERE that has been upgraded: ignore it.

Search too for a folder named `<Company> BrainDrive`. If one exists and no START HERE names the company, an earlier setup may have stopped partway. Tell the user what you found, and ask before you create a second folder with the same name.

Work out your own stable name, such as "Claude Code (for Dana)": your product name, then the user's name. In a chat app that is "Claude (for Dana)". Use it wherever these steps say "your name".

### 2. Create the folders

Create a folder named `<Company> BrainDrive` in the place the user chose. Inside it create seven folders: `Strategy`, `Decisions`, `Projects`, `Routines`, `Metrics`, `Shared`, `Templates`. Inside `Routines` create `Daily brief` and `Weekly review`.

Keep the link to every folder and file you create, in every step. START HERE and the Tracker are built from them.

Store clean links only: `https://drive.google.com/drive/folders/<id>`, `https://docs.google.com/document/d/<id>/edit` and `https://docs.google.com/spreadsheets/d/<id>/edit`. Drop any query string your tool adds after the ID. It can carry an account identifier, and these links end up in documents other people read.

### 3. Create the Tracker

There are three ways. Use the first one your tools allow.

**Upload the file.** With a file system, upload `assets/Tracker.xlsx` into the root folder as a Google Sheet titled `<Company> Tracker`. Drive converts it, keeping the seven tabs, frozen header rows, dropdowns, date formats and column widths.

**Send the requests.** If you cannot upload a file but can send batch updates to the Sheets API, create a blank Google Sheet with that title in the root folder. Then send it the whole list in `assets/tracker-requests.json` as one batch update, unchanged and in order. The list holds 65 requests, and the reply should hold as many. It names the blank sheet's one tab, adds the other six, and sets the headers, formats, dropdowns and widths. It expects the one tab of a new spreadsheet to have sheet ID 0. Read the spreadsheet's properties first, and if the ID is different, use it wherever the list says `"sheetId":0`.

**Build it by hand.** Otherwise create a blank Google Sheet with that title and build it from `assets/tracker.json`. Rename the first tab and add the rest: one tab per entry in `tabs`, in order, with the column names in row 1, bold and frozen. Columns with `values` get a dropdown of those values, which refuses anything else a person types. Columns with `format` get that date format. Every other column is formatted as plain text. Apply the formats down to row 1000, and set the column widths if you can. If your tools cannot format cells, write the header rows, carry on, and tell the user at the end that the dropdowns and formats are missing.

Read the list of tabs back and check there are seven: Work Items, Goals, Routines, Documents, Activity Log, Projects, Roster.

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

### 5. Create the Company Brief and the playbooks

In `Strategy`, create a Google Doc titled `Company Brief` from `assets/templates/brief.md`:

- Make its first heading `Company Brief`. In the header line under it, the Project is `Company`, the Owner is the user, and Created is today.
- Write the user's answer under "What this is". Under "Goals", list the goals they gave, one line each, starting with the ID you will give each in step 7, as in "GL-0001: 50 cafes on the subscription. Measure: 50 paying subscribers. Target date: 2027-06-30." Under "People", the user and a project lead they named count as known.
- Where you know only part of what a section asks for, write what you know and keep the bracketed guidance after it. Where you know nothing, leave the guidance as it is. Bracketed text tells readers the section is still open, so when in doubt keep it: WI-0001 asks the user to clear what is left. Do not invent goals, people or status.

In `Routines/Daily brief`, create a Google Doc titled `Playbook: Daily brief` from `assets/daily-brief-playbook.md`. In `Routines/Weekly review`, create `Playbook: Weekly review` from `assets/weekly-review-playbook.md`. In both, replace `{{OWNER}}` with the user's name and `{{DATE}}` with today's date.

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

Check that no `{{` is left in the result, then create it in the root folder as a Google Doc titled `START HERE: <Company> BrainDrive`.

### 7. Write the first rows

Every tab needs one real row before anyone appends to it. Some Sheets tools append by inserting a row that copies the formatting of the row above, and on an empty tab the row above is the header. So write these rows to exact cell ranges starting at row 2, not with an append.

Dates are YYYY-MM-DD and times are YYYY-MM-DD HH:MM, both in UTC. "The user" below means the user's name, "today" means today's date, and "now" means the time now. One reading of the clock serves for all the rows in this step.

**Roster**, rows 2 and 3:

| Name | Kind | Role | Access | Approves | Notes |
|---|---|---|---|---|---|
| the user | Person | Owner | Internal | All | |
| your name | Agent | A few words, such as "Dana's coding agent" or "Dana's assistant" | Internal | | Set up this BrainDrive. |

**Projects**, row 2: `Company`, `Active`, the user, the root folder link, the Company Brief link, an empty Repos cell, and "Work that belongs to no single project."

**Documents**, row 2: `Company Brief`, `Brief`, `Company`, `In Review`, the user, two empty approval cells, the Company Brief link, today, and "What <Company> is, its goals and where it stands."

**Goals**, from row 2. If the user gave goals, write one row for each:

| ID | Goal | Status | Owner | Project | Measure | Target date | Progress | Source | Approved by |
|---|---|---|---|---|---|---|---|---|---|
| GL-0001 | The outcome, close to the user's own words | Active | the user | Company | How they will know, with the number to reach | The date, or empty | | The Company Brief link | The user, then "recorded by" and your name, as in "Dana, recorded by Claude Code (for Dana)" |

A user often gives a goal as one sentence. From "50 cafes on the subscription, counted as paying subscribers, by the end of June 2027", the Goal is "50 cafes on the subscription", the Measure is "50 paying subscribers" and the Target date is 2027-06-30.

File every first goal under `Company`, even one that reads as if it belongs to the first project. Say so in your report, and the user can move it.

If the user gave no goals, write one placeholder row instead: `GL-0001`, "[Replace this with your first goal: an outcome you can check]", `Draft`, the user, `Company`, and the other cells empty.

**Work Items**, from row 2. The Goal and Spec cells are empty in all of them, and so is Blocked by.

| ID | Title | Type | Status | Priority | Project | Owner | Requested by | Created | Updated |
|---|---|---|---|---|---|---|---|---|---|
| WI-0001 | Complete and approve the Company Brief | Review | Ready | P1 | Company | the user | your name | today | now |
| WI-0002 | Decide who is on the team and who approves what | Decision | Ready | P2 | Company | the user | your name | today | now |

- Notes for WI-0001: "Replace the guidance in square brackets. Then, in the Documents tab, set the Brief's Status to Approved and fill in Approved by and Approved on." After that sentence, a space and the Company Brief link.
- Notes for WI-0002: "Add each person and agent to the Roster tab, mark outsiders External, and fill in Approves."
- If the user gave no goals, add a third row: `WI-0003`, "Set the first goals", `Decision`, `Ready`, `P1`, and the rest as above. Notes: "Replace the placeholder row in the Goals tab, or tell your agent your goals and ask it to act as chief of staff."

**Routines**, rows 2 and 3:

| ID | Routine | Status | Agent | Cadence | Next due | Last run | Last result | Outside actions | Playbook | Output | Project | Approved by |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| RT-0001 | Daily brief | see below | Any | Weekdays | see below | | | None | Its playbook link | The `Daily brief` folder link | Company | see below |
| RT-0002 | Weekly review | see below | Any | Weekly on Monday | see below | | | None | Its playbook link | The `Weekly review` folder link | Company | see below |

- If the user said to switch them on: Status is `Active`, and Approved by is the user, then "recorded by" and your name. Next due is 00:00 on the next weekday after today for the Daily brief, and 00:00 on the next Monday after today for the Weekly review. A clock that gives only the date does not give the day of the week: work it out with care, and name the day in your report so that the user can catch a mistake.
- Otherwise: Status is `Draft`, and Next due and Approved by stay empty.

**Activity Log**, row 2: the time now, your name, the user, `Company`, `Setup`, "Created the BrainDrive: folders, Tracker, templates, Company Brief, and the Daily brief and Weekly review routines.", the IDs of the work items, routines and goals you wrote, separated by commas, the START HERE link, and "<the user>: complete the Company Brief (WI-0001)."

If the user set goals or switched the routines on, also write row 3: the time now, your name, the user, `Company`, `Approval`, one sentence saying what they approved during setup, such as "Dana set the first goals and switched on the Daily brief and Weekly review routines during setup.", the IDs of those goals and routines, an empty Links cell and an empty Next cell.

### 8. Add the first project

If the user named a project, follow "Add a project" below. You wrote START HERE in step 6 and the Roster in step 7, so you need not read either again. Read the clock again for the times in its rows. From here on every tab has a real row, so add new rows below the last one with an append.

### 9. Check

Read back START HERE and the rows you wrote on each Tracker tab. Confirm that:

- The values in each tab are the ones you meant to write, in the right columns.
- A date cell holds a real date, not text, and no data row came out bold like the header. This needs a tool that reads cell formats. If you have none, say so in your report.
- Three links in START HERE's Map lead to the right things: the Tracker, the root folder and one template. Look each up by its ID and compare the title.
- START HERE is whole. It has 4 main headings (Map, Rules, The Tracker, Procedures) with 17 headings under them, and it ends with the five steps of "Add a project". Its procedures have 6, 4, 3, 4, 4, 3, 5, 5, 5, 4 and 5 numbered steps, in that order. This matters most if you passed its text along yourself.
- If the routines are on, the Daily brief's Next due falls on a weekday and the Weekly review's on a Monday. A Sheet holds a date as a count of days, so if you can read the number in the cell, drop anything after the decimal point and divide by 7: a remainder of 2 is a Monday, 6 a Friday, 0 a Saturday and 1 a Sunday.

Fix what is wrong before you go on.

### 10. Lock START HERE

If your Drive tool can lock a file (make it read-only), lock START HERE with the reason "BrainDrive protocol. Unlock to change it." A locked doc refuses edits until it is unlocked. Do not unlock it yourself later unless the user asks. If you cannot lock it, tell the user they can do so from File > Lock in Google Docs.

### 11. Report

Tell the user, with links:

- The BrainDrive folder, START HERE and the Tracker.
- The work items waiting on them.
- Their goals as recorded, or that the Goals tab holds a placeholder for them to replace.
- Whether the Daily brief and Weekly review routines are on, when each first runs, with the day of the week, and that Next due is in UTC and theirs to change.
- How to bring in another agent: give it the START HERE link and say "read this and follow it".
- How to get a chief-of-staff view at any time: ask an agent that has read START HERE "what should I focus on?".
- How to start the loop: schedule any agent with Drive access, daily or more often, with a prompt that carries the link and the name of the agent that will run it. If that agent is you, use your own name:

  > You are "Claude (for Dana)". Open START HERE at <link>, read it, and run the routines that are due.

- That sharing is theirs to set up. Nothing was shared, so anyone they named, such as a project's lead, cannot open the folder until the user shares it with them. Outside collaborators should be given access to subfolders of `Shared` only.
- Anything you chose without asking.

If your working directory is one of the user's code repositories, offer to connect it (see "Connect a repository").

## Add a project

Use this on an existing BrainDrive. Read its START HERE first and follow its "Add a project" procedure, which is the source of truth. You need the project's name, one sentence on what it is, who leads it, and whether the lead is outside the company. Ask for what is missing.

1. Check the user is listed in the Roster with something under Approves. Projects are created at an approver's request.
2. Create `Projects/<Project>` with `Plans`, `Decisions` and `Specs` folders inside.
3. Create `<Project> Brief` in the project folder from the Brief template, which START HERE's Map links and which is the same as `assets/templates/brief.md`. Make its first heading `<Project> Brief`. In the header line, the Project is the project's name, the Owner is its lead and Created is today. Write what the user told you, and keep the bracketed guidance for whatever is still open, as in step 5 above.
4. Add a row to the Projects tab: the project name, `Active`, the lead, the folder link, the Brief link, any repository URLs, and the one-sentence summary. If the Roster does not list the lead, add a row there too: their name, `Person`, a Role such as "Leads <Project>", `Internal` or `External` as the user said, an empty Approves cell, and "Named as lead of <Project> by <the user>." in Notes.
5. Add a row to the Documents tab: `<Project> Brief`, `Brief`, the project name, `In Review`, the lead, two empty approval cells, the Brief link, today, and "What <Project> is, its goals and where it stands."
6. Add a row to the Work Items tab: the next ID, "Complete and approve the <Project> Brief", `Review`, `Ready`, `P2`, the project name, an empty Goal cell, the lead as Owner, your name in Requested by, today in Created, the time now in Updated, and the same Notes as WI-0001 in step 7 with this Brief's link. If the Roster lists nothing under Approves for the lead, the sentence before the link is different: "Replace the guidance in square brackets. Then ask <an approver's name> to approve it." The space and the Brief link still follow.
7. Add a row to the Activity Log: the time now, your name, the user, the project name, `Setup`, "Added the <Project> project: its folder with Plans, Decisions and Specs, and its Brief.", the new work item's ID, the Brief link, and "<the lead>: complete the <Project> Brief (<the ID>)."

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

2. If the repository has no BrainDrive section in `CLAUDE.md` or `AGENTS.md`, tell the user that `npx github:jalexray/brain-drive init` adds one, along with these skills. Do not edit those files yourself unless asked.
3. If the project's row in the Projects tab has no entry under Repos and the user is an approver, add the repository URL there.

## Upgrade START HERE

START HERE in Drive does not change when the skills are updated. To bring a BrainDrive up to the START HERE this skill ships, when the user asks:

1. Tell the user what will happen: a new START HERE is written beside the old one, and the old one is retitled and gets a line at its top that points to the new one. Go on when they agree. This is the one case where a file in the BrainDrive is unlocked and retitled, and START HERE allows it for an approver.
2. Read the current START HERE and take every link from its Map. Remove the Markdown escapes from each one. Check that the Tracker has the tabs and columns the new START HERE names. If a tab or column is missing, stop and tell the user what would have to be added. Do not restructure a Tracker that is in use without their say.
3. Create the new document as in step 6 of setup, with the same title and the same links, and with the original set-up date. Put it in the same folder. Keep the filled-in file in a temporary directory, not in a repository.
4. Read the new document back. Confirm that no `{{` remains, and look up every link in its Map by ID to confirm that each one leads where the Map says.
5. Lock the new document, with the reason "BrainDrive protocol. Unlock to change it."
6. Unlock the old one. At its very top add one line, with nothing after the link: "REPLACED on <date>. Do not follow this document. The current START HERE is here: <link>". Change its title to begin "Replaced <date> -", so that a search for titles beginning "START HERE" finds only the new one. Lock it again, with the reason "Replaced by a newer START HERE in the same folder."
7. Add an Activity Log row: the time now, your name, the user, `Company`, `Note`, a sentence saying START HERE was replaced and on whose instruction, an empty Items cell, the new link in Links, and in Next "Anyone who holds the old START HERE link: switch to the new one." START HERE has no row in the Documents tab.
8. Compare the old and new text, and tell the user in a few lines which rules changed. Rows written under the old rules stay as they are: name the ones the new rules read differently, such as a Progress cell in an older form, and change only what the user agrees to.
9. Tell the user the new link, and where the old one is still written. In the repository you are working in, change `start_here` in `brain-drive.yaml` yourself, or run `npx github:jalexray/brain-drive link --start-here <link>`. Name the other repositories from the Repos column of the Projects tab. The prompt of any scheduled loop and any agent's instructions or memory hold the link too. Agents that still open the old link meet the line at its top and follow it.

The playbooks of the starter routines are documents a person owns once the routines are Active. Do not replace them as part of an upgrade. If the shipped playbooks have changed, say so, and offer the change through START HERE's "Propose a change" procedure.

## Tool notes for Claude's Google connectors

Creating things:

- Create a folder with Drive `create_file`, `contentMimeType: "application/vnd.google-apps.folder"` and the parent folder's ID as `parentId`. Leave `parentId` out for the top of My Drive.
- With a file system, upload a local file without retyping it by passing a file reference in `base64Content`: `sha256:<the file's SHA-256 in hex>:<its absolute path>`. Get the hash from `sha256sum`.
- Create a Doc from Markdown: `create_file` with `contentMimeType: "text/markdown"` and the file as a file reference, or its text in `textContent`. It converts headings, tables, links and lists. It also leaves an empty paragraph between some paragraphs, which is harmless.
- Upload the Tracker: `create_file` with `contentMimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"` and `assets/Tracker.xlsx` as a file reference.
- Send the requests instead: create the blank Sheet with `create_file`, `contentMimeType: "application/vnd.google-apps.spreadsheet"` and no content. Read its one tab's ID with Sheets `get_spreadsheet` and `fields: ["sheets.properties"]`. Then pass the list from `assets/tracker-requests.json` as `requests` to Sheets `update_spreadsheet`. If any request is refused, none is applied.
- Folder and file links come back as `viewUrl`. Cut everything from the `?` onwards before you store one.
- `create_file` can report a `fileSize` of 1 for a converted Doc or Sheet. That is not a failure.

Writing rows:

- Write the first rows with Sheets `update_values` on ranges such as `'Roster'!A2:F3`. Do not use `append_values` on a tab that has only its header.
- Add later rows with Sheets `append_values` on the tab's first cell, such as `'Projects'!A1`. The row lands below the last one and takes its formatting.

Searching:

- Find START HERE docs with Drive `search_files`, the query `title contains 'START HERE' and fullText contains 'BrainDrive protocol'` and `snippetVerbosity: "BRIEF"`. `contains` matches anywhere in a title, so the results can include replaced copies. Each result carries a `contentSnippet` with the document's opening lines, which is enough to see whose it is.
- Find the folder with `title contains '<Company> BrainDrive' and mimeType = 'application/vnd.google-apps.folder'`.

Checking:

- List the tabs with Sheets `get_spreadsheet` and `fields: ["sheets.properties"]`.
- Read values back with Sheets `get_values`. It cannot tell a date from text or show bold. For that, call `get_spreadsheet` with `includeGridData: true`, one small range such as `ranges: ["'Work Items'!A2:N2"]`, and `fields: ["sheets.data.rowData.values.effectiveValue", "sheets.data.rowData.values.effectiveFormat.textFormat.bold"]`. A real date shows a `numberValue`, and bold should be absent or false. Ask for one row at a time, because the output is large.
- Look up a link's target with Drive `get_file_metadata` and the ID from the link.
- Drive `read_file_content` prints a Doc with Markdown escapes, most heavily inside tables, where a link can read `\[Open the folder\](https://drive.google.com/drive/folders/1\_abc)`. That is how the tool prints. The Doc has real links. A table can also print with an empty row above its header row, and with its header cells as `\*\*What\*\*`, which is bold text and not asterisks. Leave both.
- Lock a file with Drive `update_file`, `readOnly: true` and a `readOnlyReason`.
- For an upgrade: unlock with Drive `update_file` and `readOnly: false`. Add the line at the top with Docs `update_doc` and an `insertText` request at `index: 1`, ending the text with a newline. It takes the title's style, which is fine. Retitle with Drive `update_file` and `title`, then lock again.

## Limits

- Create only what these steps name. Do not move, rename, share or delete anything that already exists in the user's Drive. The one exception is the old START HERE during an upgrade, which is retitled.
- Do not share the folder with anyone. Sharing is the user's decision.
- Do not put secrets, API keys or passwords anywhere in the BrainDrive.
