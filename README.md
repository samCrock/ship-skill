<p align="center">
  <img src="./logo.svg" alt="ship-skill" width="140" />
</p>
<p align="center">
  <strong>Write the skill once. Ship it to every agent.</strong>
</p>
<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/platforms-Claude_Code_%C2%B7_Codex_%C2%B7_Cursor_%C2%B7_Gemini_CLI-informational?style=flat" alt="Platforms: Claude Code, Codex, Cursor, Gemini CLI">
</p>


## Install

Copy/paste into your coding agent:

```text
Install the ship-skill skill/plugin from https://github.com/samCrock/ship-skill, refer to the repo's AGENTS.md for instructions.
```

Or see [INSTALL.md](INSTALL.md) for Claude Code, Codex, Cursor and Gemini CLI.

## What it does

You wrote a skill. Now it has to load the same on every agent, and stay that way. This skill interviews you, scaffolds the repo (manifests, mirrors, hook, CI, evals, docs) with one command, or audits an existing repo for drift and portability gaps.

## What changes

<table>
<tr>
<td width="50%">

**Before**

> Copy `SKILL.md` into `.cursor/`, hand-write a plugin manifest for each agent, forget to bump one version, and find out three weeks later that the Cursor copy is stale.

</td>
<td width="50%">

**After**

> `node skills/ship-skill/scripts/scaffold.mjs my-skill "<description>" ./my-skill` writes every adapter. CI fails if a copy drifts or the plugin won't load. One source of truth: `skills/my-skill/`.

</td>
</tr>
</table>

## How this differs from skill-creator

[skill-creator](https://github.com/anthropics/skills) helps you write a good skill. This repo helps you ship that skill to every agent. Use them in order.

| | skill-creator | ship-skill |
| --- | --- | --- |
| Question it answers | Is the skill good, and does it trigger? | Does it load the same on every platform, and stay that way? |
| Unit of work | One skill folder | A repo around that folder |
| Core activity | Draft, test, review, iterate; tune the description | One source of truth, per-platform manifests, mirrors, CI drift checks |
| Evals | With-skill vs baseline runs to improve quality | Regression cases kept in the repo, plus plugin-load and mirror checks |
| Output | A `.skill` package | A repo installable as a Claude Code plugin, Codex plugin, Cursor skill, Gemini extension |
| Ends when | The skill behaves well | Every adapter stays in sync |

They share evals and progressive disclosure. Otherwise they don't overlap: ship-skill never writes or tunes the skill's content, and skill-creator never touches manifests, mirrors or CI.

Typical flow: build and tune with skill-creator, then run ship-skill to scaffold or audit the repo that distributes it.

## The rules

Full text in [SKILL.md](./skills/ship-skill/SKILL.md), the single source of truth.

1. One source of truth: behavior lives only in `skills/<name>/`.
2. Real files, not symlinks. Mirrors are generated and checked.
3. The skill directory travels whole: scripts, references and assets included.
4. Bump versions together across every manifest.
5. Frontmatter is a contract: `name` equals the folder name.
6. Scripts use Node or POSIX sh only, and resolve paths from their own location.
7. Hooks are opt-in and fail open.
8. Claim a platform only after a real install test covers it.

## Tune it

Fork, edit `skills/ship-skill/`, then run:

```bash
node scripts/sync.mjs   # refresh the Cursor mirror
```

Reinstall your fork (remove the upstream plugin and marketplace first, since both share the name `ship-skill`), restart your agent, and re-invoke the skill.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Agents: start with [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE).
