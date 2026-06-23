# Workflow Diagram — TechDoc Orchestrator

A step-by-step walkthrough of one document run through the full closed loop, annotated with the actual file each step produces. Cross-reference with [`examples/SmartValve_3000_User_Manual/`](../examples/SmartValve_3000_User_Manual/) to see the real artifacts from each step.

---

## Full pipeline diagram

```
 ┌────────────────────────────────────────────────────────────────────┐
 │  TECHNICAL WRITER (human) — Intake                                  │
 │  Provides: document type, title, product, audience, source folder   │
 └───────────────────────────────┬────────────────────────────────────┘
                                  │
                                  ▼
 ╔═══════════════════════════════════════════════════════════════════╗
 ║  STAGE 1 — RESEARCHER                                              ║
 ║  Reads: PDF specs, DOCX guides, XLSX/CSV BOMs, MD change logs      ║
 ║  Cross-references every value across sources                       ║
 ║  Flags conflicts — never resolves them                             ║
 ║  Halts on critical gaps with a Gap Report                          ║
 ╚═══════════════════════════════╦══════════════════════════════════╝
                                  │
                          OUTPUT: FACO_<Title>_<Date>.md
                                  │
                                  ▼
 ╔═══════════════════════════════════════════════════════════════════╗
 ║  STAGE 2 — EDITOR, Gate 1 (FACO Review)                            ║
 ║  Validates: structure, source coverage, conflict annotation        ║
 ║  Spot-checks 5+ values against cited source files                  ║
 ╚═══════════════╦═══════════════════════════════╦═══════════════════╝
                 │                                │
            DENY_FACO                       APPROVE_FACO
                 │                                │
                 ▼                                ▼
        ┌─────────────────┐         ╔═══════════════════════════════╗
        │ back to          │         ║  STAGE 3 — TECHNICAL WRITER    ║
        │ RESEARCHER       │         ║  COAUTHOR                      ║
        │ with             │         ║  Authors every section from    ║
        │ GATE1_RR.md      │         ║  the FACO, applying MSTP/STE   ║
        └─────────────────┘         ║  Pauses at conflicts —         ║
                                     ║  never resolves unilaterally   ║
                                     ╚═══════════════╦═════════════════╝
                                                      │
                                  OUTPUT: DRAFT_v[N].docx + _NOTES.md
                                                      │
                                                      ▼
                                     ╔═══════════════════════════════╗
                                     ║  STAGE 4 — EDITOR, Gate 2       ║
                                     ║  (Draft Review)                 ║
                                     ║  Track A: Technical Accuracy    ║
                                     ║  Track B: Language Compliance   ║
                                     ║  Track C: Content Strategy      ║
                                     ╚═══════╦═══════════════╦═════════╝
                                             │               │
                                       DENY_DRAFT      APPROVE_DRAFT
                                             │               │
                                             ▼               ▼
                                  ┌──────────────────┐  ╔══════════════════╗
                                  │ back to TWC       │  ║  STAGE 5          ║
                                  │ with               │  ║  PUBLISHER         ║
                                  │ GATE2_RR.md        │  ║                    ║
                                  │ (loops to Gate 2)  │  ║  Asks: which       ║
                                  └────────────────────┘  ║  format?           ║
                                                           ║  PDF/HTML/ePub/    ║
                                                           ║  DOCX/XLSX         ║
                                                           ╚════════╦═══════════╝
                                                                    │
                                                          applies brand template
                                                          runs pre-flight check
                                                                    │
                                                       ┌────────────┴────────────┐
                                                       │                         │
                                                  pre-flight FAIL          pre-flight PASS
                                                       │                         │
                                                       ▼                         ▼
                                               BLOCKED — pause for      PUBLISHED — final file
                                               Technical Writer          + Publication Record
                                               (no loop-back into
                                               Researcher/TWC/Editor)
```

---

## Walkthrough: the SmartValve 3000 User Manual run

This is the actual run captured in [`examples/SmartValve_3000_User_Manual/`](../examples/SmartValve_3000_User_Manual/).

### Step 1 — Researcher reads four sources

Sources provided: an engineering spec PDF, an install guide DOCX, a BOM XLSX, and a change log MD. The Researcher extracts and cross-references every specification value, every procedure step, every safety notice — tagging each with its source.

**A conflict was seeded deliberately** to prove the escalation path: the engineering spec lists the line/neutral conductor cross-section as `1.5 mm²`; the install guide lists it as `2.5 mm²`. The Researcher does not pick one — it flags both with `Resolution: ESCALATE`.

→ Output: [`01_faco/FACO_SmartValve_3000_User_Manual_20240615.md`](../examples/SmartValve_3000_User_Manual/01_faco/FACO_SmartValve_3000_User_Manual_20240615.md)

### Step 2 — Editor, Gate 1: APPROVE_FACO

The FACO passes Gate 1 with zero findings: all 12 mandatory sections present, source citations verified, the conflict properly annotated for escalation rather than resolved.

→ Output: `GATE1_REVIEW_SmartValve_3000_User_Manual.md` — `EDITOR_SIGNAL: APPROVE_FACO`

### Step 3 — Technical Writer Coauthor drafts the manual

The TWC authors all 12 sections. When it reaches the conductor cross-section conflict in Section 4.3 (Electrical Connections), it does not choose a value — it inserts a `[WRITER NOTE]` box in the draft itself, visible to every downstream reader, and logs it as an open item in the notes file.

→ Output: [`02_draft/SmartValve_3000_User_Manual_DRAFT_v1.docx`](../examples/SmartValve_3000_User_Manual/02_draft/) + `_NOTES.md` (29 open items: 1 conflict, 2 non-critical gaps, 26 figure/subsection placeholders awaiting Editor-stage expansion)

### Step 4 — Editor, Gate 2: first pass — DENY_DRAFT

On the first review cycle, Track C (Content Strategy) flags the volume of unresolved placeholders in coverage-critical sections (Troubleshooting, Parts, Maintenance) as a MAJOR finding — coverage parity cannot be confirmed with that many open items.

→ Output: `GATE2_REVIEW_SmartValve_3000_User_Manual.md` (1 MAJOR finding) + `GATE2_RR_SmartValve_3000_User_Manual.md` + `CONTENT_STRATEGY_MEMO_SmartValve_3000_User_Manual.md` — `EDITOR_SIGNAL: DENY_DRAFT`

### Step 5 — Revision cycle 2 → APPROVE_DRAFT

After the placeholders are resolved in a second draft pass (Cycle 2), the Editor approves.

→ Output: `GATE2_APPROVAL_SmartValve_3000_User_Manual.md` — `EDITOR_SIGNAL: APPROVE_DRAFT`

### Step 6 — Publisher exports to all five formats

With a valid Gate 2 approval on record, the Publisher is run five times — once per format — each invocation independently signalled and logged.

→ Output: [`04_published/`](../examples/SmartValve_3000_User_Manual/04_published/) contains:
- `SmartValve_3000_User_Manual_v1.0.pdf` — 31-page print-ready document (LibreOffice headless export)
- `SmartValve_3000_User_Manual_v1.0.html` — branded, single-file web document
- `SmartValve_3000_User_Manual_v1.0.epub` — 12-chapter reflowable e-reader file
- `SmartValve_3000_User_Manual_v1.0_FINAL.docx` — clean Word document, draft markers removed
- `SmartValve_3000_User_Manual_v1.0_DataExtract.xlsx` — 6 genuine specification/parts data sheets (38 non-data narrative blocks correctly excluded)
- `PUBLICATION_RECORD_SmartValve_3000_User_Manual.md` — full lineage: every stage, every signal, every revision cycle, from Researcher to PDF

---

## Reading the signals in sequence

If you trace the `EDITOR_SIGNAL:` and `PUBLISHER_SIGNAL:` lines across the example artifacts in order, the full closed loop is visible end-to-end:

```
GATE1_REVIEW   → EDITOR_SIGNAL: APPROVE_FACO
GATE2_REVIEW   → EDITOR_SIGNAL: DENY_DRAFT       (cycle 1 — coverage gap)
GATE2_APPROVAL → EDITOR_SIGNAL: APPROVE_DRAFT     (cycle 2 — resolved)
PUBLICATION_RECORD → PUBLISHER_SIGNAL: PUBLISHED
```

This is the entire governance trail for one document, in four lines, fully auditable.
