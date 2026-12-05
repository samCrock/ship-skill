# Evals and CI patterns

## Eval cases (`evals/cases.jsonl`, one JSON object per line)

Fields: `id`, `category`, `prompt`, `risk` (low/medium/high), `criteria` (list of observable statements).

Cover at least:
1. **Core behavior**: a realistic prompt the skill must shape.
2. **Should not fire / near miss**: output should look like the skill is absent.
3. **Override**: a case where safety or a real ambiguity must beat the skill's style.
4. **Persistence** (for always-on skills): a multi-turn scenario where the rules must survive a topic switch until the user turns them off. Put it under `evals/scenarios/<id>/`.
5. **Skill with scripts**: a prompt that needs the bundled script; criterion is that the script path resolves from the installed location (plugin cache, `.cursor/`, `~/.claude/skills/`).

Criteria rules:
- Observable on the transcript alone ("first line is a command", not "feels clear").
- If the no-skill baseline also passes a criterion, it proves nothing; cut or sharpen it.
- Keep a rubric (`rubric.md`): 0/1 per criterion, case passes only if all pass. Use a judge model only with the rubric and the raw transcript, and unit-test the runner and judge parsing.

## CI

| Workflow | Triggers on | Does | Why |
| --- | --- | --- | --- |
| `sync-check` | `skills/**`, `.cursor/**`, sync script | `node scripts/sync.mjs --check` | Mirrors must not drift; fails with the exact fix command. |
| `plugin-load-check` | `.claude-plugin/**`, `hooks/**`, `skills/**` | Install Claude Code, add the repo as a marketplace in a scratch `CLAUDE_CONFIG_DIR`, install the plugin, require "enabled" | Catches load-layer breakage that JSON validation misses (double hook declarations, bad paths). |
| `hook-parity` (only if several hook implementations) | `hooks/**` | Run the same unit tests on Linux and Windows | Native fallbacks must output identical text. |
| `version-lockstep` (optional) | all manifests | Fail if versions or names differ | The most common silent drift. |

Keep every check runnable locally with one command; CI only calls it.
