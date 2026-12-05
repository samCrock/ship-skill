// SessionStart hook. Opt-in: only fires if $CLAUDE_CONFIG_DIR/.ship-skill-always exists. Never blocks startup.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
try {
  const flag = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"), ".ship-skill-always");
  if (!fs.existsSync(flag)) process.exit(0);
  const skill = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "skills", "ship-skill", "SKILL.md");
  if (!fs.existsSync(skill)) process.exit(0);
  const body = fs.readFileSync(skill, "utf8").replace(/^---[^\S\r\n]*\r?\n[\s\S]*?\r?\n---[^\S\r\n]*(?:\r?\n|$)/, "");
  process.stdout.write("SHIP-SKILL ACTIVE (always-on). Delete " + flag + " to disable.\n\n" + body + "\n");
} catch {}
process.exit(0);
