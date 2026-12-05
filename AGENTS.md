# Agent guide

## Source of truth

`skills/ship-skill/` is canonical. `.cursor/skills/ship-skill/` is a real-file mirror produced by `node scripts/sync.mjs`; never edit it by hand.

## Runtime entry points

| Runtime | Read first |
| --- | --- |
| Claude Code | `.claude-plugin/plugin.json`, `hooks/hooks.json` |
| Codex | `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json` |
| Cursor | `.cursor/skills/ship-skill/` |
| Gemini | `gemini-extension.json`, `GEMINI.md` |

## Checks

`node scripts/sync.mjs --check`
