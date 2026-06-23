# TechDoc Orchestrator

**A closed-loop, multi-agent AI documentation pipeline for industrial technical manuals — designed and product-owned end-to-end, from agent role definition through governance architecture to working code.**

> Researcher → Editor (Gate 1) → Technical Writer → Editor (Gate 2) → Publisher
> Four specialised AI agents, two quality gates, one human governance seat, zero unreviewed content reaching a reader.

---

## Why this exists

Technical documentation teams that produce User Manuals, Operating Manuals, and Maintenance Manuals face a structural problem: content quality depends on consistent application of source fidelity, language standards (MSTP/STE), and safety notice discipline — across every document, every revision, every writer. Manual QA does not scale, and a single missed conflict or downgraded safety notice in a maintenance manual is a real-world hazard, not a typo.

This project is a **product specification and reference implementation** for solving that problem with a multi-agent AI system, built the way a Product Owner would actually scope it: role definitions first, governance contracts second, working code third — validated end-to-end against a real document before being called done.

It was built to demonstrate:
- **AI agent orchestration design** — not prompt engineering, but defining roles, handoff contracts, and failure modes for a closed-loop multi-agent system
- **Governance-first product thinking** — every agent has guardrails that exist independently of the happy path, and every loop has a termination condition (no infinite revision cycles)
- **Content strategy applied programmatically** — MSTP/STE language standards and content reuse principles encoded as machine-checkable rules, not just style guide PDFs nobody reads
- **Full-stack execution** — from product requirements to working Node.js automation to a real, valid, multi-format published output

---

## The pipeline at a glance

```
┌──────────────┐      FACO       ┌─────────────────┐
│  RESEARCHER  │ ───────────────▶│  EDITOR Gate 1   │
│   Agent      │                 │  (FACO Review)   │
└──────────────┘                 └────────┬─────────┘
       ▲                                  │
       │ DENY + Revision Request          │ APPROVE_FACO
       └──────────────────────────────────┤
                                           ▼
                                  ┌──────────────────┐
                                  │ TECHNICAL WRITER  │
                                  │   Coauthor Agent  │
                                  └────────┬──────────┘
                                           │ DRAFT_v[N].docx
                                           ▼
                                  ┌──────────────────┐
                                  │  EDITOR Gate 2    │
                                  │  (Draft Review)   │
                                  └────────┬──────────┘
                          DENY + RR ◀──────┤──────▶ APPROVE_DRAFT
                               │                          │
                               ▼                          ▼
                       (TWC revises,              ┌───────────────┐
                        loops to Gate 2)           │  PUBLISHER    │
                                                    │   Agent       │
                                                    └───────┬───────┘
                                                            │
                                          asks: PDF / HTML / ePub / DOCX / XLSX
                                                            │
                                                            ▼
                                                  Published, branded,
                                                  audit-trailed output
```

A **Technical Writer (human)** sits at the centre of this loop — providing source materials, supplying the brand template, making the call on every escalated conflict, and choosing the final output format. The agents do the work; the human owns the decisions that matter.

---

## What's in this repository

```
techdoc-orchestrator/
├── README.md                          ← you are here
├── LICENSE
├── package.json                       ← npm install + run scripts for all four agents
├── .gitignore
├── docs/
│   ├── ARCHITECTURE.md                ← full closed-loop design, signal contracts, escalation rules
│   ├── WORKFLOW_DIAGRAM.md            ← the pipeline diagram in detail, with every signal explained
│   └── SETUP.md                       ← install + run each agent script locally, step by step
├── agents/
│   ├── 01-researcher/                 ← source research & FACO production
│   ├── 02-technical-writer/           ← FACO → first draft, MSTP/STE compliant
│   ├── 03-technical-editor/           ← dual-gate quality review + content strategy
│   └── 04-publisher/                  ← multi-format export with brand governance
├── orchestrator/
│   └── generate_manual.js             ← shared DOCX generation engine (cover, ToC, styles, notices)
└── examples/
    └── SmartValve_3000_User_Manual/   ← a complete, real pipeline run — every artifact, every stage
```

Each agent folder is a **self-contained Claude Skill** (`SKILL.md` + supporting reference docs + a runnable Node.js script). They are written to be loaded individually into an agent runtime, or read end-to-end as a single product specification.

**Want to run it yourself?** → [`docs/SETUP.md`](docs/SETUP.md) covers install, per-agent CLI usage, and brand configuration.

---

## The four agents

### 1 — Researcher (`agents/01-researcher/`)

Reads every source file provided (PDF specs, datasheets, BOMs in XLSX/CSV, Jira/change-log markdown) and produces a **Full Annotated Content Outline (FACO)** — a structured, source-tagged outline that the Technical Writer drafts from. Every fact in the FACO carries a `[SRC:filename | location]` citation. Conflicting values between sources are flagged, never silently resolved. Missing information that blocks a mandatory section **halts the run** with a Gap Report rather than guessing.

**Key design decision:** a two-tier gap system (Critical → halt; Non-critical → flag and continue) means the Researcher never hands off an unreviewable document, but also never blocks the pipeline over a missing stock-quantity figure.

### 2 — Technical Writer Coauthor (`agents/02-technical-writer/`)

Reads the FACO and produces the first-draft `.docx`, applying **MSTP (Microsoft Manual of Style)** and **ASD-STE100 Simplified Technical English** rules: 20-word sentence limits in procedures, one action per step, imperative active voice, controlled vocabulary, a four-level safety notice hierarchy (DANGER/WARNING/CAUTION/NOTE) with fixed structure.

It operates as a **co-author, not an autonomous author** — every conflict, every unit mismatch, every ambiguous scope decision pauses and surfaces a structured decision request to the Technical Writer rather than guessing. Eleven guardrails (`GUARDRAILS.md`) make this enforceable: no invented technical data, no silent conflict resolution, no downgraded safety notices, no omitted mandatory sections.

### 3 — Technical Editor (`agents/03-technical-editor/`)

The quality gate — and the only agent that fires **twice**. Gate 1 reviews the FACO *before* any drafting begins (catching structural gaps when they cost one Researcher revision, not a full draft rewrite). Gate 2 reviews the finished draft across three parallel tracks: **Technical Accuracy** (against the FACO), **Language Compliance** (MSTP/STE), and **Content Strategy** (information architecture, audience calibration, coverage parity, single-sourcing opportunities).

Every review ends in exactly one machine-readable signal (`APPROVE_FACO`, `DENY_FACO`, `APPROVE_DRAFT`, `DENY_DRAFT`, `ESCALATE_TW`) that the orchestrator uses to route the next agent. A loop cap of 3 revision cycles prevents infinite back-and-forth — the third failure on the same finding escalates to a human decision.

The Editor also produces a **Content Strategy Memo on every single review**, win or lose — identifying single-sourcing candidates across the product's documentation set, coverage gaps, and audience-calibration issues. This is the piece that makes the Editor a strategic function, not just a linter.

### 4 — Publisher (`agents/04-publisher/`)

The terminal agent. Collects the Editor-approved draft, asks the Technical Writer for an output format (PDF / HTML / ePub / DOCX / XLSX — never silently defaulting to PDF), applies the organisation's brand template, runs a pre-flight quality check specific to each format, and exports.

Two governance decisions worth calling out: **safety notice colours are fixed and cannot be overridden by brand palette** (hazard recognition outranks brand consistency), and **a missing company name hard-blocks publication while a missing logo soft-defaults** — because the former makes a document legally unattributable and the latter is just unbranded.

The Publisher never routes a failure back through the Researcher/Writer/Editor loop. An export defect (a font substitution warning, a table that doesn't reflow in ePub) is a Publisher-side problem to fix, not a content problem to re-review — keeping the Editor's revision-cycle accounting clean.

---

## The closed loop, explained

What makes this a *closed-loop* system rather than a linear pipeline:

1. **Every handoff has a binary, machine-readable signal.** No agent infers whether to proceed — it reads `EDITOR_SIGNAL: APPROVE_DRAFT` or it doesn't move.
2. **Every DENY routes to a specific upstream agent with a structured Revision Request**, not a vague "please fix this."
3. **Every loop has a cap.** Three failed cycles on the same finding escalates to the human Technical Writer — the system never spins forever.
4. **The Publisher cannot loop back.** It is intentionally asymmetric: by the time content reaches the Publisher, content correctness is the Editor's responsibility, not the Publisher's. This keeps each agent's accountability boundary precise.
5. **Guardrails are independent of the happy path.** Every agent has a `GUARDRAILS.md` that defines what it must refuse to do — invent data, resolve conflicts unilaterally, downgrade a safety notice — regardless of how the request is framed.

Full signal contracts and escalation logic: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Proof of execution — not just a spec

This isn't a theoretical design. Every stage was run against a real document — a fictional **SmartValve 3000 User Manual** — using realistic industrial source material (engineering specs, an install guide, a BOM, a change log) including a deliberately seeded **specification conflict** to prove the conflict-escalation path actually works.

[`examples/SmartValve_3000_User_Manual/`](examples/SmartValve_3000_User_Manual/) contains the artifact from every stage of that run:

| Stage | Artifact | What it proves |
|---|---|---|
| 01 — Research | `FACO_*.md` | Source-tagged outline, one seeded conflict correctly flagged for escalation |
| 02 — Draft | `DRAFT_v1.docx` + `_NOTES.md` | Every FACO conflict and gap propagated into the draft as a visible annotation — none silently resolved |
| 03 — Review | `GATE1_REVIEW`, `GATE2_REVIEW`, `GATE2_RR`, `CONTENT_STRATEGY_MEMO` | The Editor's actual findings output, including the DENY cycle and the Content Strategy Memo |
| 04 — Publish | `.pdf`, `.html`, `.epub`, `.docx`, `.xlsx` + `PUBLICATION_RECORD.md` | Five real, valid, format-converted outputs from a single approved draft, with full pipeline lineage logged |

The XLSX export is worth a specific look: the data-extraction logic correctly distinguishes genuine specification tables from narrative annotation boxes (notices, placeholders, conflict flags) — excluding 38 non-data blocks while preserving every verbatim specification value, exactly as the guardrails require.

---

## Tech stack

- **Agent definitions:** Markdown (`SKILL.md` + companion reference docs) — portable across any agent runtime that supports skill/tool-style instruction loading
- **Automation:** Node.js (`docx`, `mammoth`, `xlsx`, `epub-gen-memory`)
- **PDF rendering:** LibreOffice headless (`soffice --convert-to pdf`)
- **Document engine:** a shared DOCX builder (`orchestrator/generate_manual.js`) handling cover pages, Table of Contents, branded notice boxes, and zebra-striped data tables

---

## What this demonstrates about how I work as a Product Owner

- I scope multi-agent systems by **defining the contract between agents before writing any automation** — every `SKILL.md` in this repo specifies inputs, outputs, signals, and failure modes before a line of `publish.js` or `te_editor.js` existed.
- I treat **guardrails as a first-class product requirement**, not an afterthought bolted onto a working prototype — every agent's constraints were designed alongside its capabilities.
- I validate against **real, adversarial test cases** — the seeded specification conflict, the missing-company-identity hard block, the narrative-table contamination bug in the XLSX exporter — rather than just the happy path.
- I ship **working software**, not just diagrams. Every claim in this README is backed by a file in `examples/` that was actually generated by the code in `agents/`.

---

## Status and next steps

This is a reference implementation of the agent contracts and automation logic. Production deployment would require:
- Wiring the four agents into an actual orchestration runtime (Claude Workflows, a custom state machine, or an agent framework) to replace the manual CLI invocation shown in each `SKILL.md`
- Supplying real organisational brand assets to `agents/04-publisher/BRAND_GUIDELINES.md` (currently operates in documented "TechDoc Default Mode")
- Extending the Researcher's source-reading to additional input types as needed (the current spec covers PDF, DOCX, XLSX/CSV, and Markdown)

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full technical design, including every signal contract, every guardrail, and the complete escalation matrix.

---

*Built as part of an AI Product Owner portfolio — demonstrating agent orchestration design, governance architecture, and end-to-end execution from specification to working, tested output.*
