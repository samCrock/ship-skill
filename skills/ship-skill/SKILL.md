---
name: ship-skill
description: 'Distribute a finished agent skill: scaffold and audit a repo that ships one skill (SKILL.md plus scripts/references/assets) to many agent platforms at once: Claude Code plugin, Codex, Cursor, Gemini CLI, and optionally OpenCode/Pi/others. Starts after the skill is written (use skill-creator to author and tune it); not for shipping code or PRs. Covers single source of truth, per-platform manifests, real-file mirrors, opt-in always-on hooks, evals, CI drift checks, install docs. Use whenever the user wants to make a skill portable, publish a skill as a plugin or marketplace, support several coding agents, structure a skill repo, add a Cursor/Codex/Gemini adapter, stop copies drifting out of sync, or asks to audit an existing skill repo for portability, even if they never say "portable".'
license: MIT
---

# ship-skill

One skill, many agents. The repo's job is to make a single `SKILL.md` (plus the files it needs) load identically everywhere, and to make drift between platform copies impossible to merge.

## Why this layout works

Each agent platform wants its own manifest and folder, but the *behavior* must live in one place. So: one canonical skill directory, thin per-platform adapters that only point at it, and CI that fails when a copy diverges. Everything below follows from three rules:

1. **One source of truth.** Behavior lives only in `skills/<name>/`. Adapters never restate rules; they import, copy mechanically, or reference.
2. **Real files, not symlinks.** Windows clones and ZIP downloads break symlinks. Mirrors are generated copies guarded by a check.
3. **The skill directory travels whole.** Scripts, references and assets are part of the skill. Every adapter and mirror must carry the full directory, and every path inside it must resolve relative to the file that uses it, never to an assumed cwd or install location.

## Workflow

### 1. Interview first (skip answers already given)

Ask, in one batch, with sensible defaults:

- Skill name (kebab-case) and one-line purpose; does it shape *output style* (prompt-only) or ship *scripts/assets*?
- Target platforms: Claude Code, Codex, Cursor, Gemini CLI are the default four. Add OpenCode, Pi, Qwen, Kimi, Devin only if requested; each is an extra entry point to maintain (see `references/platforms.md`).
- Extras: evals, CI checks, always-on hooks, docs/i18n. Hooks only make sense for skills meant to stay active all session.
- Repo owner/URL for marketplace and install docs, and license.
- Greenfield, or audit/retrofit an existing skill?

### 2. Scaffold (greenfield)

```
node <this-skill-dir>/scripts/scaffold.mjs <name> "<description>" <outDir> [--no-hooks] [--no-ci] [--no-evals] [--no-docs]
```

It writes the tree below, refuses to overwrite, and builds the Cursor mirror. Then replace every `TODO`, write the real `SKILL.md`, and move bundled scripts/references into `skills/<name>/`.

```
skills/<name>/SKILL.md            canonical behavior (+ scripts/, references/, assets/)
skills/<name>/agents/             openai.yaml, gemini.toml (per-platform skill config)
.cursor/skills/<name>/            generated real-file mirror of the whole skill dir
.claude-plugin/                   plugin.json + marketplace.json
.codex-plugin/  .agents/plugins/  Codex plugin + marketplace
gemini-extension.json  GEMINI.md  Gemini: GEMINI.md @-imports the canonical SKILL.md
AGENTS.md                         map for agents: source of truth, entry points, checks
hooks/                            opt-in always-on SessionStart hook
scripts/sync.mjs                  mirror + --check
evals/                            cases.jsonl, rubric.md
.github/workflows/                sync-check, plugin-load-check
README.md INSTALL.md CONTRIBUTING.md
```

### 3. Audit (existing repo)

Walk `references/audit-checklist.md`; report gaps as a short prioritized list, fix only what the user approves. Typical findings: version mismatch across manifests, mirror drift, symlinks, absolute paths in scripts, frontmatter fields one platform rejects, hook that can block session start.

### 4. Verify before calling it done

- `node scripts/sync.mjs --check` passes.
- All manifests parse as JSON and share one `version` and `name`.
- Claude Code: `claude plugin marketplace add <repo>` then `claude plugin install <name>@<name>` reaches "enabled" (this catches load-layer errors schema checks miss).
- Run at least one eval case with the skill and one without; confirm behavior differs where it should.

## Rules that prevent the usual breakage

- **Bump versions together.** Keep one version across `plugin.json`, `.codex-plugin`, `gemini-extension.json`, `package.json` if present. A mismatch is the most common silent bug.
- **Frontmatter is a contract.** Keep `name` identical to the directory name. Use only widely accepted fields (`name`, `description`, `license`, `metadata`); platform-specific toggles go in `agents/`, not SKILL.md. Quote descriptions containing colons.
- **Scripts: Node or POSIX sh, no Python/bash assumptions, no deps.** Node ships with most agent CLIs and runs on Windows. Resolve paths from `import.meta.url` / `$0`, not from `$PWD`, and fall back gracefully (exit 0) rather than blocking a session.
- **Hooks are opt-in and fail open.** Gate on a flag file the user creates, strip frontmatter before injecting, never exit non-zero, and ship `.mjs` plus `.sh`/`.ps1` fallbacks only if you need no-Node environments.
- **Gemini can't import skill folders**, so `GEMINI.md` `@`-imports the SKILL.md and `agents/gemini.toml` carries a self-contained condensed prompt; keep the two honest with a check or a review step.
- **Don't claim platforms you haven't loaded.** List a platform in docs only after a real install test or CI job covers it.
- **Logo text must be outlined.** GitHub won't load web fonts inside an SVG, so a custom-font wordmark falls back to a default font. The scaffold writes a text wordmark with a rounded fallback stack; for a pixel-exact one, run `scripts/outline-wordmark.mjs <font.ttf> logo.svg <name>` (the only script that needs a dependency, `opentype.js`, and a font whose license allows outlining).
- **Docs follow the manifests.** INSTALL.md commands must match the actual plugin/marketplace names; translations lag, so mark English canonical.

## References (read when needed)

- `references/platforms.md`: per-platform entry points, manifest fields, install commands, gotchas.
- `references/audit-checklist.md`: portability audit list.
- `references/evals-and-ci.md`: eval case design, rubric, and CI workflow patterns.
