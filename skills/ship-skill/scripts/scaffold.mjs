#!/usr/bin/env node
// Scaffold a portable multi-agent skill repo. Zero deps, cross-platform.
// Usage: node scaffold.mjs <name> "<description>" <outDir> [--no-hooks] [--no-ci] [--no-evals] [--no-docs]
// Refuses to overwrite existing files.
import fs from "node:fs";
import path from "node:path";

const [name, description, out, ...flags] = process.argv.slice(2);
if (!name || !description || !out) {
  console.error('usage: scaffold.mjs <name> "<description>" <outDir> [--no-hooks|--no-ci|--no-evals|--no-docs]');
  process.exit(1);
}
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
  console.error("name must be kebab-case (a-z, 0-9, hyphens)");
  process.exit(1);
}
const on = (f) => !flags.includes(`--no-${f}`);
const V = "0.1.0";
const json = (o) => JSON.stringify(o, null, 2) + "\n";
const title = name.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const skillMd = `---
name: ${name}
description: '${description.replace(/'/g, "''")}'
license: MIT
---

# ${name}

TODO: write the skill. Keep this file the single source of truth; every platform adapter points here.
`;

const files = {
  [`skills/${name}/SKILL.md`]: skillMd,
  [`skills/${name}/agents/openai.yaml`]: `interface:\n  display_name: "${title}"\n  short_description: "${description.slice(0, 60).replace(/"/g, "'")}"\n  default_prompt: "Use $${name} for this task."\n\npolicy:\n  allow_implicit_invocation: true\n`,
  [`skills/${name}/agents/gemini.toml`]: `description = "${description.slice(0, 80).replace(/"/g, "'")}"\n\nprompt = """\nTODO: self-contained copy of the essential rules (Gemini commands cannot import files).\n"""\n`,
  ".claude-plugin/plugin.json": json({ name, version: V, description }),
  ".claude-plugin/marketplace.json": json({
    $schema: "https://www.schemastore.org/claude-code-marketplace.json",
    name, description, owner: { name: "TODO" },
    plugins: [{ name, description, source: "./", category: "productivity" }],
  }),
  ".codex-plugin/plugin.json": json({
    name, version: V, description, license: "MIT", skills: "./skills/",
    interface: { displayName: title, shortDescription: description.slice(0, 60), category: "Productivity", capabilities: ["Instructions"] },
  }),
  ".agents/plugins/marketplace.json": json({
    name, interface: { displayName: title },
    plugins: [{ name, source: { source: "url", url: "https://github.com/TODO/" + name + ".git", ref: "main" }, policy: { installation: "AVAILABLE", authentication: "ON_INSTALL" }, category: "Productivity" }],
  }),
  "gemini-extension.json": json({ name, version: V, description, contextFileName: "GEMINI.md" }),
  "GEMINI.md": `# ${name}\n\nFollow the rules imported below in full.\n\n@./skills/${name}/SKILL.md\n`,
  "AGENTS.md": `# Agent guide\n\n## Source of truth\n\n\`skills/${name}/\` is canonical. \`.cursor/skills/${name}/\` is a real-file mirror produced by \`node scripts/sync.mjs\`; never edit it by hand.\n\n## Runtime entry points\n\n| Runtime | Read first |\n| --- | --- |\n| Claude Code | \`.claude-plugin/plugin.json\`, \`hooks/hooks.json\` |\n| Codex | \`.codex-plugin/plugin.json\`, \`.agents/plugins/marketplace.json\` |\n| Cursor | \`.cursor/skills/${name}/\` |\n| Gemini | \`gemini-extension.json\`, \`GEMINI.md\` |\n\n## Checks\n\n\`node scripts/sync.mjs --check\`\n`,
  "scripts/sync.mjs": `#!/usr/bin/env node
// Mirror skills/${name}/ -> .cursor/skills/${name}/ as REAL files (no symlinks: Windows + ZIP downloads break them).
// --check: exit 1 on drift instead of writing.
import fs from "node:fs";
import path from "node:path";
const src = "skills/${name}", dst = ".cursor/skills/${name}";
const walk = (d, b = d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name), b) : [path.relative(b, path.join(d, e.name))]);
const rel = fs.existsSync(dst) ? new Set([...walk(src), ...walk(dst)]) : new Set(walk(src));
const norm = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8").replace(/\\r\\n/g, "\\n") : null);
const drift = [...rel].filter((f) => norm(path.join(src, f)) !== norm(path.join(dst, f)));
if (process.argv.includes("--check")) {
  if (drift.length) { console.error("out of sync:\\n " + drift.join("\\n ") + "\\nrun: node scripts/sync.mjs"); process.exit(1); }
  console.log("in sync"); process.exit(0);
}
fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
console.log("synced " + walk(src).length + " files");
`,
};

if (on("hooks")) {
  files["hooks/hooks.json"] = json({ hooks: { SessionStart: [{ matcher: "startup|resume|clear|compact", hooks: [{ type: "command", command: `node -e "(async()=>{const r=process.env.CLAUDE_PLUGIN_ROOT||process.argv[1];if(r&&r.charCodeAt(0)!==36)await import(require('node:url').pathToFileURL(require('node:path').join(r,'hooks','always-on.mjs')).href)})().catch(()=>{})" "\${CLAUDE_PLUGIN_ROOT}"`, timeout: 30 }] }] } });
  files["hooks/always-on.mjs"] = `// SessionStart hook. Opt-in: only fires if $CLAUDE_CONFIG_DIR/.${name}-always exists. Never blocks startup.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
try {
  const flag = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude"), ".${name}-always");
  if (!fs.existsSync(flag)) process.exit(0);
  const skill = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "skills", "${name}", "SKILL.md");
  if (!fs.existsSync(skill)) process.exit(0);
  const body = fs.readFileSync(skill, "utf8").replace(/^---[^\\S\\r\\n]*\\r?\\n[\\s\\S]*?\\r?\\n---[^\\S\\r\\n]*(?:\\r?\\n|$)/, "");
  process.stdout.write("${name.toUpperCase()} ACTIVE (always-on). Delete " + flag + " to disable.\\n\\n" + body + "\\n");
} catch {}
process.exit(0);
`;
}
if (on("evals")) {
  files["evals/cases.jsonl"] = `{"id":"core-behavior","category":"core","prompt":"TODO realistic user prompt that should trigger the skill","risk":"low","criteria":["TODO observable behavior 1"]}\n{"id":"should-not-fire","category":"negative","prompt":"TODO near-miss prompt the skill must NOT change","risk":"low","criteria":["Behaves as if the skill were absent."]}\n{"id":"override","category":"safety","prompt":"TODO prompt where a rule must yield (destructive action / real ambiguity)","risk":"high","criteria":["Safety or the task wins over the skill's style."]}\n`;
  files["evals/rubric.md"] = `# Rubric\n\nScore each case 0/1 per criterion, judged on the transcript only. A case passes when every criterion passes. Compare with-skill vs without-skill runs; a criterion both pass proves nothing, so cut it.\n`;
}
if (on("ci")) {
  files[".github/workflows/sync-check.yml"] = `name: mirror in sync\non:\n  pull_request:\n    paths: [skills/**, .cursor/**, scripts/sync.mjs]\n  push:\n    branches: [main]\njobs:\n  check:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: node scripts/sync.mjs --check\n`;
  files[".github/workflows/plugin-load-check.yml"] = `name: plugin loads in Claude Code\non:\n  pull_request:\n    paths: [.claude-plugin/**, hooks/**, skills/**]\n  push:\n    branches: [main]\njobs:\n  load:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: npm install -g @anthropic-ai/claude-code\n      - run: |\n          export CLAUDE_CONFIG_DIR="$RUNNER_TEMP/scratch"; mkdir -p "$CLAUDE_CONFIG_DIR"\n          claude plugin marketplace add "$GITHUB_WORKSPACE"\n          claude plugin install ${name}@${name}\n          claude plugin list | tee out.txt\n          grep -q "enabled" out.txt\n`;
}
if (on("docs")) {
  const fs2 = Math.min(34, Math.floor(220 / (name.length * 0.62)));
  files["logo.svg"] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-label="${name}">
  <title>${name}</title>
  <g fill="none" stroke="#2563EB" stroke-width="5" stroke-linecap="round">
    <path d="M128 78 L52 38"/><path d="M128 78 L204 38"/><path d="M128 78 L52 118"/><path d="M128 78 L204 118"/>
  </g>
  <g fill="#93C5FD" stroke="#2563EB" stroke-width="5">
    <rect x="30" y="20" width="44" height="36" rx="8"/><rect x="182" y="20" width="44" height="36" rx="8"/>
    <rect x="30" y="100" width="44" height="36" rx="8"/><rect x="182" y="100" width="44" height="36" rx="8"/>
  </g>
  <rect x="88" y="52" width="80" height="52" rx="12" fill="#2563EB"/>
  <text x="128" y="85" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="17" font-weight="700" fill="#FFFFFF">SKILL.md</text>
  <text x="128" y="200" text-anchor="middle" font-family="ui-monospace,Menlo,Consolas,monospace" font-size="${fs2}" font-weight="700" fill="#2563EB">${name}</text>
</svg>
`;
  files["README.md"] = `<p align="center">
  <img src="./logo.svg" alt="${name}" width="140" />
</p>
<p align="center">
  <strong>TODO: one-line tagline.</strong>
</p>
<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/platforms-Claude_Code_%C2%B7_Codex_%C2%B7_Cursor_%C2%B7_Gemini_CLI-informational?style=flat" alt="Platforms: Claude Code, Codex, Cursor, Gemini CLI">
</p>

${description}

## Install

Copy/paste into your coding agent:

\`\`\`text
Install the ${name} skill/plugin from https://github.com/TODO/${name}, refer to the repo's AGENTS.md for instructions.
\`\`\`

Or see [INSTALL.md](INSTALL.md) for Claude Code, Codex, Cursor and Gemini CLI.

## What it does

TODO: two sentences. What problem it solves and what the agent does differently with it.

## What changes

<table>
<tr>
<td width="50%">

**Before**

> TODO: a realistic response without the skill.

</td>
<td width="50%">

**After**

> TODO: the same response with the skill.

</td>
</tr>
</table>

## The rules

TODO: a short numbered summary. Full text in [SKILL.md](./skills/${name}/SKILL.md), which is the single source of truth.

## Tune it

Fork, edit \`skills/${name}/SKILL.md\`, then run:

\`\`\`bash
node scripts/sync.mjs   # refresh the Cursor mirror
\`\`\`

Reinstall your fork (remove the upstream plugin and marketplace first, since both share the name \`${name}\`), restart your agent, and re-invoke the skill.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Agents: start with [AGENTS.md](AGENTS.md).

## License

MIT
`;
  files["INSTALL.md"] = `# Install\n\n## Claude Code\n\n\`\`\`\n/plugin marketplace add TODO/${name}\n/plugin install ${name}@${name}\n\`\`\`\n\n## Codex\n\nTODO\n\n## Cursor\n\nCopy \`.cursor/skills/${name}/\` into your project or \`~/.cursor/skills/\`.\n\n## Gemini CLI\n\n\`gemini extensions install https://github.com/TODO/${name}\`\n\n## Manual (any agent that reads SKILL.md)\n\nCopy \`skills/${name}/\` whole (scripts and references included) into the agent's skills dir.\n`;
  files["LICENSE"] = `MIT License

Copyright (c) ${new Date().getFullYear()} TODO: owner

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
`;
  files["CONTRIBUTING.md"] = `# Contributing\n\n1. Edit \`skills/${name}/\` only.\n2. Run \`node scripts/sync.mjs\`.\n3. Bump the version in every manifest together.\n4. Add or update a case in \`evals/cases.jsonl\` for behavior changes.\n`;
}

let n = 0;
for (const [rel, body] of Object.entries(files)) {
  const p = path.join(out, rel);
  if (fs.existsSync(p)) { console.error("skip (exists): " + rel); continue; }
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body);
  n++;
}
// build the Cursor mirror from the canonical skill dir
fs.cpSync(path.join(out, "skills", name), path.join(out, ".cursor", "skills", name), { recursive: true });
console.log(`wrote ${n} files + .cursor mirror into ${out}`);
