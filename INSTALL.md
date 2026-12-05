# Install

Status: Claude Code is checked on every push (CI installs the plugin and requires it to load). Codex, Cursor and Gemini CLI are untested so far; the steps below follow each tool's documented layout. Open an issue if one fails.

## Claude Code (tested in CI)

```
/plugin marketplace add samCrock/ship-skill
/plugin install ship-skill@ship-skill
```

## Codex (untested)

Add this repo as a plugin marketplace in Codex (it reads `.agents/plugins/marketplace.json`), or copy `skills/ship-skill/` into your Codex skills directory.

## Cursor (untested)

Copy `.cursor/skills/ship-skill/` into your project or `~/.cursor/skills/`.

## Gemini CLI (untested)

`gemini extensions install https://github.com/samCrock/ship-skill`

## Manual (any agent that reads SKILL.md)

Copy `skills/ship-skill/` whole (scripts and references included) into the agent's skills dir.
