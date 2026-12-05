# Platform entry points

Verify install commands against each platform's current docs before publishing; formats change.

| Platform | Entry point(s) | What it needs | Gotcha |
| --- | --- | --- | --- |
| Claude Code | `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, optional `hooks/hooks.json` | `name`, `version`, `description`; marketplace `plugins[].source: "./"` for a single-plugin repo | Skills are discovered from `skills/` at the plugin root. Do not declare hooks twice (manifest and `hooks.json`); it breaks load. Use `${CLAUDE_PLUGIN_ROOT}` to reach bundled files. |
| Codex | `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, `skills/<name>/agents/openai.yaml` | `skills: "./skills/"`, `interface` block for display | `allow_implicit_invocation` in `openai.yaml` controls auto-trigger. Icons/logo paths are relative to the repo. |
| Cursor | `.cursor/skills/<name>/SKILL.md` (+ bundled files) | A real copy of the whole skill dir | Not a symlink. Mirror the whole directory, not just SKILL.md, or scripts and references vanish. |
| Gemini CLI | `gemini-extension.json`, `GEMINI.md`, optional `agents/gemini.toml` | `contextFileName: "GEMINI.md"`; `GEMINI.md` uses `@./skills/<name>/SKILL.md` | The import pulls frontmatter in too; harmless but noisy. Custom commands (`.toml`) can't import files, so the prompt is a condensed copy. |
| OpenCode | `.opencode/plugins/<name>.mjs`, `.opencode/command/<name>.md` | A JS plugin that injects the SKILL.md body | Needs its own test driver; version differences exist between OpenCode majors. |
| Pi / OMP | `package.json` with `pi` / `omp` keys, `extensions/*.ts` | `skills: ["./skills"]` | TypeScript extension must stay in step with SKILL.md; add a load check. |
| Others (Qwen, Kimi, Devin, Grok) | Their own manifest (`qwen-extension.json`, `kimi.plugin.json`, `.devin-plugin/plugin.json`, `plugin.json`) | Usually name/version/description + a pointer to the skill | Add only on demand; each is another file to keep in version lockstep. |

## Always-on activation

Skills are normally pulled in by description match or slash command. For "stay on all session" skills, a `SessionStart` hook (matcher `startup|resume|clear|compact`) prints the SKILL.md body (frontmatter stripped) to stdout when the user opted in via a flag file. Keep it fail-open and dependency-free.

## What to share vs. what to keep per platform

- Share: rules, scripts, references, assets (all under `skills/<name>/`).
- Per platform: manifest metadata, display strings, invocation policy, import glue.
- Never duplicate prose rules into a manifest description beyond one sentence.
