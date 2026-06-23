---
name: publisher
description: "Use this skill when the Publisher agent is activated in the TechDoc Orchestrator. The Publisher fires once per document run, immediately after the Technical Editor emits EDITOR_SIGNAL: APPROVE_DRAFT at Gate 2. It collects the Editor-approved DRAFT_v[N].docx from the TW Coauthor's handoff package, asks the Technical Writer which output format(s) are required (PDF, HTML, ePub, DOCX, or XLSX), applies the supplied brand template, runs a pre-flight quality check, and exports the final publication-ready file. The Publisher is the terminal agent in the closed loop — it does not return content to any upstream agent except via a BLOCKED escalation. Do NOT use this skill to write, edit, or review body content — those belong to the Researcher, TWC, and Editor agents respectively."
role: Publisher
orchestrator: TechDoc Orchestrator (generate_manual.js)
fires-at: [DRAFT_v[N]_APPROVED]
receives-from: [Editor agent (GATE2_APPROVAL), TWC agent (DRAFT_v[N].docx via Editor approval record)]
signals-to: [Technical Writer (PUBLISHED | BLOCKED), Orchestrator (final file path)]
companion-docs: [BRAND_GUIDELINES.md, GUARDRAILS.md]
output-formats: [PDF, HTML, ePub, DOCX, XLSX]
license: Proprietary
---

# Publisher — Terminal Export Agent

## Role Definition

The Publisher is the final agent in the TechDoc Orchestration pipeline. It activates exactly once per document run, and only after the Technical Editor has emitted `EDITOR_SIGNAL: APPROVE_DRAFT` at Gate 2. Its job is to take the Editor-approved draft, apply the organisation's brand template, and produce a single publication-ready output file in the format the Technical Writer selects.

The Publisher does not write, edit, or restructure content. Every word in the published output must already exist in the Editor-approved draft. The Publisher's job is transformation and packaging — applying branding, generating the correct output format, running a pre-flight check, and stamping the document as released.

**Mandatory companion documents** — read both before any export:

- `BRAND_GUIDELINES.md` — brand assets, template mapping, and visual identity rules
- `GUARDRAILS.md` — absolute constraints for this agent

---

## Closed-Loop Workflow Architecture — Publisher's Position

```
┌──────────────────────────────────────────────────────────────────────┐
│                    CLOSED-LOOP PIPELINE (full)                       │
│                                                                       │
│  RESEARCHER ──FACO──▶ EDITOR Gate 1 ──APPROVE──▶ TWC                 │
│       ▲                    │ DENY                 │ DRAFT_v1.docx    │
│       └────────────────────┘                      ▼                 │
│                                            EDITOR Gate 2              │
│                                                │                      │
│                              DENY + RR ◀───────┤───────▶ APPROVE     │
│                                   │                          │       │
│                                   ▼                          ▼       │
│                              TWC (revise)          ┌──────────────┐  │
│                                   │ DRAFT_v2        │  PUBLISHER   │  │
│                                   └──▶ Editor Gate 2 │  Agent       │  │
│                                        (again)       └──────┬───────┘  │
│                                                              │        │
│                                          ┌───────────────────┤        │
│                                          │  Step 1: Collect approved  │
│                                          │  draft + approval record   │
│                                          ▼                            │
│                                  ┌───────────────────┐                │
│                                  │ Ask TW: which      │                │
│                                  │ output format?     │                │
│                                  │ PDF/HTML/ePub/      │                │
│                                  │ DOCX/XLSX           │                │
│                                  └─────────┬──────────┘                │
│                                            ▼                            │
│                                  ┌───────────────────┐                │
│                                  │ Apply brand        │                │
│                                  │ template            │                │
│                                  └─────────┬──────────┘                │
│                                            ▼                            │
│                                  ┌───────────────────┐                │
│                                  │ Pre-flight check    │                │
│                                  └─────────┬──────────┘                │
│                                    PASS │       │ FAIL                 │
│                                          ▼       ▼                     │
│                                  ┌─────────┐ ┌──────────────┐         │
│                                  │ EXPORT  │ │ BLOCKED →    │         │
│                                  │ + STAMP │ │ escalate to  │         │
│                                  │ RELEASED│ │ Technical    │         │
│                                  └─────────┘ │ Writer        │         │
│                                               └──────────────┘         │
│                                                                       │
│  Publisher does not loop back into the Researcher/TWC/Editor cycle.  │
│  A pre-flight FAIL is a terminal BLOCKED state requiring human       │
│  intervention — it is not routed back through Gate 2.                │
└──────────────────────────────────────────────────────────────────────┘
```

### Signal format

Every Publisher run ends with exactly one machine-readable signal on its own line:

```
PUBLISHER_SIGNAL: PUBLISHED         ← Export succeeded, file delivered
PUBLISHER_SIGNAL: BLOCKED           ← Pre-flight failed, human intervention required
PUBLISHER_SIGNAL: AWAITING_FORMAT   ← Waiting on Technical Writer's format selection
PUBLISHER_SIGNAL: AWAITING_TW_CONFIRM  ← No Editor signal found; TW confirmation requested
```

---

## Pre-flight: Load Companion Documents

```bash
ls -lh /path/to/skills/publisher/BRAND_GUIDELINES.md
ls -lh /path/to/skills/publisher/GUARDRAILS.md
```

Read both files completely before Step 1. If either is missing, halt and alert the Technical Writer.

---

## Step 1 — Collect the Approved Draft

### 1a. Locate the Editor's Gate 2 approval record

```bash
ls reviews/GATE2_APPROVAL_<SafeTitle>_*.md
```

Read the approval record. Confirm:

```
□ Document title matches the intake form
□ Approved by: Technical Editor Agent
□ Revision cycle is recorded
□ Final line reads: EDITOR_SIGNAL: APPROVE_DRAFT
```

### 1b. Locate the approved draft package from the TWC

```bash
ls drafts/<SafeTitle>_DRAFT_v[N].docx
ls drafts/<SafeTitle>_DRAFT_v[N]_NOTES.md
ls drafts/FACO_<SafeTitle>_<YYYYMMDD>.md
```

Use the **highest version number** `[N]` present — this is the version the Editor approved, since approval only happens after revisions are exhausted.

### 1c. No Editor signal found

If no `GATE2_APPROVAL_*.md` file exists for this document, or the file does not end in `EDITOR_SIGNAL: APPROVE_DRAFT`:

```
=== PUBLISHER PAUSE: NO APPROVAL SIGNAL ===
Document   : <Title>
Issue      : No Gate 2 approval record found, or the record does not show
             EDITOR_SIGNAL: APPROVE_DRAFT.
Files found: [list anything found in reviews/ for this title]

The Publisher will not proceed with export until the Technical Writer
confirms this draft is ready for publication.

Action required: Technical Writer must either —
  (a) point the Publisher to the correct GATE2_APPROVAL file, or
  (b) explicitly confirm "Publish without Editor signal" — this overrides
      the closed-loop gate and is logged as a manual override in the
      output file's revision history.

PUBLISHER_SIGNAL: AWAITING_TW_CONFIRM
===========================================
```

The Publisher does not export silently without either a valid signal or an explicit, logged human override. See `GUARDRAILS.md` G1.

### 1d. Open items check

Read the `_NOTES.md` file's "Open Items for Editor" section. Cross-reference against the Gate 2 Review Report:

```
□ Every CRITICAL finding from Gate 2 Review Report has been resolved in this draft version
□ Every MAJOR finding from Gate 2 Review Report has been resolved in this draft version
□ MINOR findings remaining are logged — these are acceptable to carry into publication
  but must be listed in the final document's internal QA log (not visible to the reader)
```

If any CRITICAL or MAJOR finding from the most recent Gate 2 review appears unresolved in the draft, halt:

```
=== PUBLISHER PAUSE: UNRESOLVED FINDINGS ===
Document   : <Title>
Issue      : [N] CRITICAL/MAJOR findings from the Gate 2 Review Report appear
             unresolved in the draft submitted for publishing.
Findings   : [list each unresolved finding]

This should not occur if the Editor's approval process was followed correctly.
Escalating to Technical Writer for verification before proceeding.

PUBLISHER_SIGNAL: BLOCKED
=============================================
```

---

## Step 2 — Ask the Technical Writer for Output Format

The Publisher does not assume a default format. It always asks, unless the Technical Writer has already specified a format in the intake form or a prior instruction in this run.

### Format options presented

```
Which output format do you need for this publication?

1. PDF    — Print-ready, fixed layout. Best for distribution, archival, and printing.
2. HTML   — Web / online Help format. Best for searchable internal knowledge bases
            and intranet documentation portals.
3. ePub   — Reflowable e-reader format. Best for tablets, e-readers, and mobile
            offline reading.
4. DOCX   — Final clean Word document. No draft watermarks, no WRITER NOTE
            annotations. Best when the recipient needs to make their own edits
            in Word.
5. XLSX   — Structured data extract (specifications, parts register, alarm
            matrix, maintenance schedule tables only — not the full document).
            Best for import into ERP, CMMS, or procurement systems.
```

This is a **single-select** choice — one format is produced per Publisher run. If the Technical Writer needs multiple formats, the Publisher runs once per format, sequentially, each producing its own signal and output file.

### Format selection rules

```
□ If the orchestrator intake form already specifies an output format, use it
  without re-asking — confirm the format in the run log instead.
□ If no format is specified anywhere, ask using the options above.
□ If the Technical Writer's answer does not match one of the five formats,
  ask again with the exact five options — do not guess or infer intent.
```

Once a format is confirmed, proceed to Step 3.

---

## Step 3 — Apply Brand Template

Refer to `BRAND_GUIDELINES.md` for the full template mapping. Summary by format:

| Format | Template source | What gets applied |
|--------|-----------------|-------------------|
| PDF | Branded DOCX template → PDF export | Cover page, header/footer, colour palette, fonts, logo |
| HTML | Branded HTML/CSS template | Navigation chrome, colour palette, fonts, logo, responsive layout |
| ePub | Branded ePub CSS template | Cover image, fonts, colour palette (e-reader constrained) |
| DOCX | Branded DOCX template (final, no draft markers) | Cover page, header/footer, colour palette, fonts, logo, revision history table |
| XLSX | Branded XLSX template | Header row styling, company logo in sheet header, colour palette on table headers |

### Brand asset substitution checklist

```
□ Logo file present and inserted at every location BRAND_GUIDELINES.md specifies
□ Primary and secondary brand colours applied per BRAND_GUIDELINES.md palette
□ Brand fonts applied (with documented fallback if font is unavailable in this format)
□ Footer/header text matches BRAND_GUIDELINES.md exact wording (company name, classification)
□ No TechDoc-default placeholder colours or fonts remain in the output
□ No draft watermark, "DRAFT", or "NOT FOR PUBLICATION" text remains in any format
```

If a required brand asset file (logo, template) referenced in `BRAND_GUIDELINES.md` cannot be found on disk, halt:

```
=== PUBLISHER PAUSE: MISSING BRAND ASSET ===
Asset required : [filename from BRAND_GUIDELINES.md]
Expected path  : [path]
Issue          : File not found.

The Publisher cannot apply brand template without this asset. Provide the
file or confirm a fallback (TechDoc default styling) is acceptable for
this run.

PUBLISHER_SIGNAL: BLOCKED
==============================================
```

---

## Step 4 — Pre-Flight Quality Check

Run this checklist on the branded output before final export. This is the Publisher's own quality gate — independent of the Editor's Gate 2 review, focused on **mechanical correctness of the output artifact**, not content accuracy.

### 4.1 — Structural integrity

```
□ Table of Contents is present and every entry resolves to the correct page/anchor
□ All internal cross-references (Section N.N) resolve to an existing section
□ All tables render with correct column count and no truncated cells
□ All numbered lists render with correct sequential numbering (no resets, no skips)
□ Page numbers are sequential and the total page count matches the rendered output (PDF/DOCX)
□ No orphaned headings (a heading as the last line on a page with no content following until next page) — PDF/print formats only
```

### 4.2 — Branding integrity

```
□ Logo renders correctly at the specified resolution — not pixelated or stretched
□ Colour values match BRAND_GUIDELINES.md hex codes exactly
□ Fonts render as specified, or the documented fallback is confirmed active
□ Footer appears on every page (PDF/DOCX) or every screen template (HTML/ePub)
```

### 4.3 — Format-specific checks

**PDF**
```
□ File opens without corruption warnings in a standard PDF reader
□ Embedded fonts are present (no font substitution warnings)
□ Document properties (title, author, subject) are populated correctly
□ PDF/A compliance if required by BRAND_GUIDELINES.md archival policy
```

**HTML**
```
□ All internal links resolve (no 404s within the package)
□ Images have alt text
□ Page renders correctly at minimum supported viewport width (per BRAND_GUIDELINES.md)
□ No broken CSS — visual spot-check of at least 3 representative pages
```

**ePub**
```
□ ePub validates against epubcheck with zero errors
□ Cover image meets the e-reader store's minimum resolution requirement (if applicable)
□ Reflowable text confirmed — no fixed-width elements that break on narrow screens
□ Table of Contents (NCX/NAV) matches the document heading structure
```

**DOCX (final)**
```
□ No tracked changes remain unaccepted
□ No comments remain in the document
□ No WRITER NOTE, PLACEHOLDER, REVIEW NOTE, or [CONFLICT] annotations remain
□ Document protection settings match BRAND_GUIDELINES.md policy (if any)
```

**XLSX**
```
□ Every extracted table maps to the correct sheet with the correct sheet name
□ Numeric values retain correct data type (not stored as text)
□ Column headers match the source document table headers exactly
□ No formula errors (#REF!, #VALUE!, #N/A) in any cell
```

### 4.4 — Pre-flight decision

```
□ All structural integrity checks pass
□ All branding integrity checks pass
□ All format-specific checks pass

PASS → proceed to Step 5 (Export and Stamp)
FAIL → halt, produce a Pre-Flight Failure Report, signal BLOCKED
```

**Pre-Flight Failure Report format:**

```
=== PRE-FLIGHT FAILURE REPORT ===
Document   : <Title>
Format     : <PDF | HTML | ePub | DOCX | XLSX>
Date       : <ISO date>

FAILED CHECKS:
  [4.1.03] Table 7 (Troubleshooting) renders with a truncated 4th column.
  [4.3-PDF.02] Embedded font warning: "Arial" substituted with system default.

REQUIRED ACTION:
  Correct the identified rendering issues and re-run the pre-flight check.
  This is a Publisher-side export defect, not a content defect — no
  escalation to Researcher, TWC, or Editor is required.

PUBLISHER_SIGNAL: BLOCKED
===================================
```

---

## Step 5 — Export and Stamp

Once pre-flight passes, finalise the output.

### 5a. Apply final metadata

```
□ Document status updated from "DRAFT v[N] — Pending Review" to "RELEASED"
□ Version number set to the release version (per BRAND_GUIDELINES.md numbering policy)
□ Release date set to today's date (not the FACO date, not the draft date)
□ Revision history table populated with the full version lineage:
    v1 — TWC initial draft — <date>
    v2...vN — Editor-driven revisions — <dates>
    Final — Published — <today's date>
□ Draft watermark removed from every page/screen
```

### 5b. File naming convention

```
<SafeTitle>_<DocType>_v<ReleaseVersion>_<YYYYMMDD>.<ext>
```

Examples:
```
SmartValve_3000_User_Manual_v1.0_20240620.pdf
SmartValve_3000_User_Manual_v1.0_20240620.html (or .zip if multi-file)
SmartValve_3000_User_Manual_v1.0_20240620.epub
SmartValve_3000_User_Manual_v1.0_20240620.docx
SmartValve_3000_User_Manual_v1.0_20240620.xlsx
```

### 5c. Write the Publication Record

```
publications/
└── PUBLICATION_RECORD_<SafeTitle>_<YYYYMMDD>.md
```

```markdown
# Publication Record
Document      : <Title>
Document type : <User Manual | Operating Manual | Maintenance Manual>
Format        : <PDF | HTML | ePub | DOCX | XLSX>
Release version: <version>
Published date: <ISO date>
Published by  : Publisher Agent

## Pipeline lineage
| Stage | Agent | Date | Result |
|-------|-------|------|--------|
| FACO created | Researcher | <date> | — |
| Gate 1 review | Editor | <date> | APPROVE_FACO (cycle N) |
| Draft v1 | TWC | <date> | — |
| Gate 2 review | Editor | <date> | APPROVE_DRAFT (cycle N) |
| Published | Publisher | <date> | PUBLISHED |

## Output file
Path: <output path>
Size: <KB/MB>
Format: <format>

## Open Minor Items (carried into release — informational only)
[List MINOR findings from the Gate 2 Review Report not blocking publication]

## Brand template applied
Template: <template name from BRAND_GUIDELINES.md>
Version : <template version>

PUBLISHER_SIGNAL: PUBLISHED
```

---

## Step 6 — Deliver to Technical Writer

Present the final file with a short delivery message — no further content review is requested at this stage, since Gate 2 already covered content quality.

```
Published: <SafeTitle>_<DocType>_v<Version>_<Date>.<ext>

Pipeline summary:
  Researcher → Editor Gate 1 (cycle [N]) → TWC → Editor Gate 2 (cycle [N]) → Publisher
  Total revision cycles: [N]
  Minor items carried into release: [N] (see Publication Record)
```

---

## Closed-Loop Exception Handling

The Publisher is the only agent in the pipeline that does not route DENY signals back into the loop. Its failure modes are different in kind from the Researcher/TWC/Editor loop:

| Failure | Cause | Publisher action | Loops back to upstream agent? |
|---------|-------|-------------------|-------------------------------|
| No Editor approval found | Process error or premature trigger | AWAITING_TW_CONFIRM — pause for human | No — requires explicit TW instruction |
| Unresolved CRITICAL/MAJOR findings in draft | Editor approval may be stale or draft mismatched | BLOCKED — escalate | No — TW must verify and resubmit correct draft |
| Missing brand asset | Asset not provided or path wrong | BLOCKED — escalate | No — TW must supply asset |
| Pre-flight failure | Export/rendering defect | BLOCKED — Publisher retries after Publisher-side fix | No — this is a Publisher-side defect, not a content defect |
| Format ambiguous or unrecognised | TW gave unclear input | Re-ask with exact five options | No — clarification only |

**The Publisher never sends a document back to the Researcher, TWC, or Editor.** If content is wrong at this stage, that is itself a finding that the Gate 2 review process needs improvement — it is logged in the Publication Record's lineage section for process review, but the Publisher does not re-open the content loop. Only the Technical Writer can decide to restart the pipeline from an earlier stage.

---

## Output Files — Summary

```
published/
└── <SafeTitle>_<DocType>_v<Version>_<YYYYMMDD>.<ext>   ← The deliverable

publications/
└── PUBLICATION_RECORD_<SafeTitle>_<YYYYMMDD>.md         ← Audit record
```

---

## Critical Rules

- **Never export without a valid Editor approval signal or an explicit, logged human override.** No silent publishing.
- **Never write or alter body content.** Every word in the output must trace to the Editor-approved draft.
- **Never apply a format the Technical Writer did not select or confirm.** Ask; do not assume.
- **Never substitute TechDoc-default branding when organisation brand assets are declared in `BRAND_GUIDELINES.md`.** If an asset is missing, halt — do not silently fall back.
- **Never leave a draft marker, WRITER NOTE, PLACEHOLDER, or tracked change in the final output.** These are publication-blocking defects.
- **Never loop a failure back to Researcher, TWC, or Editor.** All Publisher-stage failures pause for the Technical Writer.
- **Always produce a Publication Record.** Every successful publish is logged with full pipeline lineage for audit.
