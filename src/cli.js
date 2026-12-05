import { init, link, update } from './install.js';
import { listSkills, newSkill } from './skills.js';

const HELP = `
brain-drive — point a repository at its BrainDrive and install the skills

A BrainDrive is a Google Drive folder that people and AI agents share as a
company's working memory. This CLI only touches local files. The Drive folder
itself is created by an agent running the drive-init skill.

Usage:
  brain-drive init [options]        Install skills, write brain-drive.yaml, add a
                                    section to CLAUDE.md and AGENTS.md
  brain-drive link [options]        Set or change the links in brain-drive.yaml
  brain-drive update [--dir <path>] Replace installed skills with this version's
  brain-drive list-skills           Show the skills and which are installed
  brain-drive new-skill <name>      Start a skill of your own in .claude/skills/<name>/
  brain-drive help                  Show this message

Options for init and link:
  --dir <path>          Project directory (default: the git root, or the current directory)
  --start-here <url>    Link to the BrainDrive's START HERE doc
  --tracker <url>       Link to the BrainDrive's Tracker sheet
  --project <name>      This repository's project, as named in the Tracker's Projects tab

Options for init only:
  --no-claude-md        Do not create or change CLAUDE.md
  --no-agents-md        Do not create or change AGENTS.md

Options for new-skill:
  --dir <path>          Project directory, as above
  --into <folder>       Folder to create the skill in (default: .claude/skills)

Typical flow:
  1. npx github:jalexray/brain-drive init
  2. In your agent, run the drive-init skill to create the Drive folder
     (or to connect this repository to an existing one)
  3. Start each session with drive-checkin and end it with drive-checkout
`;

export async function run(args) {
  const command = args[0];
  const flags = parseFlags(args.slice(1));

  switch (command) {
    case 'init':
      init(flags);
      break;
    case 'link':
      link(flags);
      break;
    case 'update':
      update(flags);
      break;
    case 'list-skills':
      listSkills(flags);
      break;
    case 'new-skill': {
      // The name is the one argument that is neither a flag nor a flag's value.
      const rest = args.slice(1);
      const name = rest.find((arg, i) => !arg.startsWith('--') && !(i > 0 && rest[i - 1].startsWith('--')));
      newSkill(name, flags);
      break;
    }
    case 'help':
    case '--help':
    case '-h':
    case undefined:
      console.log(HELP);
      break;
    default:
      console.error(`Unknown command: ${command}`);
      console.log(HELP);
      process.exitCode = 1;
  }
}

export function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] && args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        flags[key] = next;
        i++;
      } else {
        flags[key] = true;
      }
    }
  }
  return flags;
}
