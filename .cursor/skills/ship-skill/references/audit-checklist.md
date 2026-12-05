# Portability audit checklist

Report findings as: severity, file, problem, fix. Fix only what the user approves.

## Single source of truth
- [ ] Exactly one canonical `skills/<name>/`; no rules duplicated in manifests, READMEs or adapters.
- [ ] Every mirror (`.cursor/...`) is a real-file copy of the **whole** dir and has a drift check.
- [ ] No symlinks anywhere (`git ls-files -s | grep ^120000`).

## Manifests
- [ ] Every manifest parses as JSON/TOML/YAML.
- [ ] Same `name` and `version` in `plugin.json`, `.codex-plugin`, `gemini-extension.json`, `package.json`.
- [ ] Marketplace entries point at the right source (`./` or a pinned URL + ref).
- [ ] SKILL.md `name` equals its directory name; description quoted if it has colons.

## Bundled files (scripts, references, assets)
- [ ] Paths resolve from the file's own location, not cwd or an absolute install path.
- [ ] Scripts need only Node or POSIX sh; no Python/bash-only features, no installs.
- [ ] Windows sanity: no `chmod`-dependent execution, CRLF-safe comparisons, no shell-specific quoting in hook commands.
- [ ] Reference files are linked from SKILL.md with a note on when to read them.

## Hooks
- [ ] Opt-in (flag file), fail-open (always exit 0), time-limited.
- [ ] Hook declared once; command works when `CLAUDE_PLUGIN_ROOT` is unset or unexpanded.
- [ ] Strips frontmatter; announces how to turn it off.

## Verification
- [ ] CI runs the mirror check and a real plugin-install load check.
- [ ] Hook scripts tested on Linux and Windows if more than one implementation ships.
- [ ] Evals include a should-not-fire case and an override/safety case.

## Docs
- [ ] INSTALL.md commands match actual plugin and marketplace names.
- [ ] Only platforms with a test or CI job are listed as supported.
- [ ] AGENTS.md names the source of truth, entry points per runtime, and the check commands.
- [ ] Translations (if any) say English is canonical.
