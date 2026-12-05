# Playbook: Social posting

Routine: [RT-0000] · Project: [Project name, or Company] · Owner: [Name] · Created: [YYYY-MM-DD]

Whether this routine runs, which agent runs it, how often, and whether it may act outside the BrainDrive folder are set in the Routines tab of the Tracker, not in this document.

## Purpose

Keep [Company]'s social accounts active with posts a person has approved. Each run drafts new posts for review and publishes the ones already approved.

## Setup

Done once, when the routine is created. Create a Google Sheet named "Social queue" in this routine's folder with these columns in row 1: Created, Platform, Post, Status, Post after, Posted link, Notes. Status is one of Draft, Approved, Rejected, Posted. Link the sheet here: [Social queue link]. Then delete this section's instructions and keep the link.

## Inputs

- The Social queue sheet.
- Platforms and accounts: [for example LinkedIn company page, X account].
- Voice: [how the company sounds, with two or three example posts].
- Topics to draw on: [product updates, customer stories, lessons learned].
- Topics to avoid: [anything off limits].
- The Activity Log and recently Done work items, for real news worth posting.
- The latest Market scan, if that routine exists.

## Steps

1. Read the Social queue.
2. Publish what is approved. For each row with Status Approved whose Post after is empty or in the past, and only if the Routines tab sets Outside actions to After review or Allowed:
   1. Publish the Post cell exactly as written, on the row's Platform, using the tool you have for that platform.
   2. Set Status to Posted and put the link to the live post in Posted link.
   3. If you have no tool for that platform, leave the row as it is and say so in Notes.
3. Count the rows still in Draft. If there are fewer than [5], draft new posts to bring the count up to [5]:
   1. Pick topics from real recent activity first, then from the topic list.
   2. Write each post in the company's voice, within the platform's length limit.
   3. Add one row per post: today's date in Created, the Platform, the Post, Status Draft.
4. Never change a row's Status to Approved or Rejected. Only a person does that.

## Output

New Draft rows and updated Posted rows in the Social queue. Nothing else.

## Limits

Publish only rows a person marked Approved, and publish the text exactly as approved. Do not reply to comments or messages, follow accounts, or run ads. Do not post about anything not yet public: check the Documents tab and post only what an Approved document or a Done work item supports.

If Outside actions is None, do step 3 only and publish nothing.

## Done when

Every Approved row that was due is Posted or has a note saying why not, and the queue holds at least [5] Draft rows.
