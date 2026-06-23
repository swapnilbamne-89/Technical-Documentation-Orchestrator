# Setup — TechDoc Orchestrator

How to run the pipeline scripts locally, end to end.

---

## Prerequisites

- **Node.js** 18 or later
- **LibreOffice** (`soffice` on PATH) — required only for PDF export in the Publisher agent
- An agent runtime capable of reading `SKILL.md` files (Claude, or any tool-use-capable LLM you wire these into) — the scripts in this repo are the *automation layer* each agent uses; the `SKILL.md` files are the *instructions* an AI agent follows when operating that layer

## Install

```bash
git clone <this-repo>
cd techdoc-orchestrator
npm install
```

## Running the pipeline manually (without an agent runtime)

The four stages can be exercised directly via their Node scripts, using the worked example as a template for the file shapes each one expects.

### 1. Researcher

The Researcher stage is currently a pure agent skill (`agents/01-researcher/SKILL.md`) with no standalone script — it is designed to be run by an LLM agent reading source files directly via bash/file tools, producing a FACO markdown file by hand-following the skill's extraction and formatting rules. See [`examples/SmartValve_3000_User_Manual/01_faco/`](../examples/SmartValve_3000_User_Manual/01_faco/) for the expected output shape.

### 2. Technical Writer Coauthor

```bash
node agents/02-technical-writer/tw_coauthor.js \
  --faco   path/to/FACO_<Title>_<Date>.md \
  --company "Your Organisation" \
  --output ./drafts \
  --verbose
```

Produces `<Title>_DRAFT_v1.docx` and `<Title>_DRAFT_v1_NOTES.md` in `./drafts`.

### 3. Technical Editor — Gate 1 (run after Researcher, before Technical Writer)

```bash
node agents/03-technical-editor/te_editor.js \
  --gate faco \
  --faco path/to/FACO_<Title>_<Date>.md \
  --output ./reviews \
  --cycle 1 \
  --verbose
```

Exit code `0` = `APPROVE_FACO`. Exit code `1` = `DENY_FACO` (see the generated `GATE1_RR_*.md` for required changes). Re-run the Researcher stage and resubmit with `--cycle 2`.

### 4. Technical Editor — Gate 2 (run after Technical Writer)

```bash
node agents/03-technical-editor/te_editor.js \
  --gate draft \
  --faco  path/to/FACO_<Title>_<Date>.md \
  --draft path/to/drafts/<Title>_DRAFT_v1.docx \
  --notes path/to/drafts/<Title>_DRAFT_v1_NOTES.md \
  --output ./reviews \
  --cycle 1 \
  --verbose
```

Exit code `0` = `APPROVE_DRAFT` (produces `GATE2_APPROVAL_*.md` — the Publisher's required input). Exit code `1` = `DENY_DRAFT` (produces `GATE2_RR_*.md` — return to step 2 with `--cycle 2`).

### 5. Publisher

```bash
node agents/04-publisher/publish.js \
  --approval path/to/reviews/GATE2_APPROVAL_<Title>_<Date>.md \
  --draft    path/to/drafts/<Title>_DRAFT_v1.docx \
  --faco     path/to/FACO_<Title>_<Date>.md \
  --company  "Your Organisation" \
  --format   pdf \
  --output   ./published \
  --verbose
```

`--format` accepts `pdf | html | epub | docx | xlsx`. Omit it to see the format menu without publishing (the script will print the five options and exit, per the "never silently default to PDF" guardrail). Repeat the command once per format needed — each run is independently signalled and logged.

---

## Configuring your brand

Before publishing real documents, edit [`agents/04-publisher/BRAND_GUIDELINES.md`](../agents/04-publisher/BRAND_GUIDELINES.md):

1. Add your logo files and update the paths in §1.1
2. Set your real hex colour codes in §1.2 (safety notice colours are intentionally fixed and excluded from this — see Guardrail G4)
3. Set your brand fonts in §1.3
4. Complete §3 (Company Identity) — **this is a hard requirement**; the Publisher will block (`PUBLISHER_SIGNAL: BLOCKED`) on any export until this section has a real company name, per Guardrail G5
5. Set your classification/distribution policy in §4

Until these are completed, every run operates in documented **TechDoc Default Mode** — fully functional, clearly labelled as not-yet-branded.

---

## Using this as actual Claude Skills

Each `agents/*/SKILL.md` file is written in the Claude Skills format (YAML frontmatter + Markdown instructions). To use these as live Claude Skills:

1. Place each agent folder under your skills directory (e.g. `/mnt/skills/public/<agent-name>/` or your runtime's equivalent)
2. Ensure the companion `.md` files (`STYLE_GUIDE.md`, `GUARDRAILS.md`, `EDIT_CHECKLIST.md`, `CONTENT_STRATEGY.md`, `BRAND_GUIDELINES.md`) sit alongside each `SKILL.md` — they are referenced as mandatory pre-flight reads in every skill's "Step 0"
3. The `.js` scripts are the agent's tool-call target — the agent reads the SKILL.md instructions, then invokes the script via a bash/code-execution tool exactly as documented in each SKILL.md's usage examples

---

## Project structure reference

See the main [README.md](../README.md#whats-in-this-repository) for the full directory layout, or [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) for the complete file handoff contracts between stages.
