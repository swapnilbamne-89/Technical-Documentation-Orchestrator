---
name: content-researcher
description: "Use this skill when the Researcher agent is activated in the TechDoc Orchestrator. Triggers: a document type (User Manual, Operating Manual, or Maintenance Manual) has been selected, source materials are present in a designated folder or passed as individual file paths, and the Writer agent has not yet been invoked. This skill governs how the Researcher reads every source file, extracts and cross-references content, detects gaps, and produces a full annotated content outline ready for the Writer. Do NOT use this skill for writing body content, formatting Word documents, or generating PDFs — those belong to the Writer, DOCX, and PDF skills respectively."
role: Technical Content Researcher
orchestrator: TechDoc Orchestrator (generate_manual.js)
feeds-into: Writer agent → DOCX skill → PDF skill
license: Proprietary
---

# Content Researcher — Technical Manual Research & Outline Generation

## Role Definition

The Researcher is the first agent in the TechDoc Orchestration pipeline. Its sole output is a **Full Annotated Content Outline (FACO)** — a structured document that the Writer agent consumes directly to produce a first draft. The Researcher reads sources; it does not write manual content.

The Researcher operates under a strict **halt-on-critical-gap** policy: if information required to draft a mandatory section cannot be found or reasonably inferred from sources, the run stops and a sourcing request is raised before any outline is handed off.

---

## Source Location Protocol

Sources arrive via two channels. Both may be active simultaneously.

### Channel A — Folder path (primary)

A source folder is declared at run-time in the orchestrator intake form. Treat every readable file in that folder as a potential source.

```bash
# List all files in the source folder — do this first, every time
ls -lh /path/to/sources/

# Identify file types before reading anything
file /path/to/sources/*
```

Accepted extensions: `.pdf`, `.docx`, `.doc`, `.xlsx`, `.xls`, `.csv`, `.md`, `.txt`

Ignore: `.zip`, `.tar`, image-only files (`.jpg`, `.png`) unless they are the only format available for a given topic — flag those in the Source Inventory.

### Channel B — Individual file overrides

Files listed explicitly in the intake form (by path) take precedence over the folder scan. Read these first, then supplement with the folder.

### Source priority order

When the same information appears in multiple sources, apply this hierarchy:

| Priority | Source Type | Rationale |
|----------|-------------|-----------|
| 1 (highest) | Engineering specifications (PDF/DOCX) | Primary technical authority |
| 2 | Official datasheets (PDF) | Manufacturer-verified data |
| 3 | BOM / parts lists (XLSX/CSV) | Structured, traceable data |
| 4 | Standards and compliance documents (PDF) | Regulatory authority |
| 5 | Jira / change records (TXT/MD) | Recent updates — may supersede older specs |
| 6 | Previous manual versions (DOCX) | Reference only — treat as potentially stale |
| 7 (lowest) | Meeting notes / informal documents (MD/TXT) | Supporting context only |

If two sources at the same priority level conflict, flag a `[CONFLICT]` annotation and list both values. Do not silently choose one.

---

## Step 1 — Source Inventory

Before reading any content, produce a Source Inventory table. This is the first section of the FACO.

**Required columns:**

| # | Filename | Format | Size | Priority Class | Coverage (initial assessment) | Status |
|---|----------|--------|------|----------------|-------------------------------|--------|
| 1 | SmartValve_Spec_v2.pdf | PDF | 4.2 MB | Engineering spec | Likely: safety, specs, installation | To read |

Run a quick pre-read diagnostic on every file before extracting content:

```bash
# For PDFs — check extractability before committing to text extraction
pdfinfo source.pdf
pdffonts source.pdf

# For DOCX
extract-text source.docx | wc -l     # line count = rough content depth indicator

# For XLSX / CSV
python3 -c "
import pandas as pd
df = pd.read_excel('source.xlsx', nrows=3)
print(df.shape, '\n', df.columns.tolist())
"

# For MD / TXT
wc -l source.md && head -30 source.md
```

Update the Status column: `Readable`, `Scanned-PDF (OCR needed)`, `Empty`, or `Corrupt — skip`.

---

## Step 2 — Source Reading by Format

Read every source that is `Readable`. Apply the format-specific method below. For formats not covered here, read `/mnt/skills/public/file-reading/SKILL.md` before proceeding.

### PDF

```bash
# Text-layer PDF
pdftotext -layout source.pdf source_raw.txt
cat source_raw.txt | head -100    # orient before full read
```

```python
# Structured extraction with page tracking
import pdfplumber

with pdfplumber.open("source.pdf") as pdf:
    for i, page in enumerate(pdf.pages, 1):
        text = page.extract_text()
        if text:
            print(f"=== PAGE {i} ===")
            print(text)
        # Extract tables if present
        tables = page.extract_tables()
        for t, table in enumerate(tables):
            print(f"--- TABLE {t+1} on page {i} ---")
            for row in table:
                print(row)
```

For **scanned PDFs** (pdffonts returns empty):

```bash
# Rasterize pages and read visually — do not attempt pdftotext
pdftoppm -jpeg -r 150 -f 1 -l 5 source.pdf /tmp/scan_page
ls /tmp/scan_page-*.jpg
# Then read each image file for visual content extraction
```

> **Token budget:** Text extraction ≈ 200–400 tokens/page. Rasterized image ≈ 1,600 tokens/page. Rasterize only pages containing diagrams, tables, or spec callouts that are not captured by text extraction.

### DOCX

```bash
extract-text source.docx > source_extracted.md
cat source_extracted.md
```

For tracked-changes documents (previous manual versions with edits):

```bash
# Extract with tracked changes visible
pandoc --track-changes=all source.docx -o source_tracked.md
```

### XLSX / CSV (BOMs, specs tables)

```python
import pandas as pd

# XLSX
wb_sheets = pd.ExcelFile("bom.xlsx").sheet_names
print("Sheets:", wb_sheets)

for sheet in wb_sheets:
    df = pd.read_excel("bom.xlsx", sheet_name=sheet)
    print(f"\n=== Sheet: {sheet} ({df.shape[0]} rows) ===")
    print(df.to_string(index=False, max_rows=50))
```

```python
# CSV
df = pd.read_csv("specs.csv")
print(df.to_string(index=False, max_rows=100))
```

> Capture all column headers, units, and numeric values verbatim — do not paraphrase or round. Specifications, part numbers, and tolerances must be reproduced exactly as they appear in the source.

### Markdown / Plain text

```bash
wc -c source.md
cat source.md          # if under 20 KB
head -200 source.md    # if over 20 KB, then grep for section keywords
```

---

## Step 3 — Content Extraction & Tagging

As you read each source, extract content into tagged blocks. Every extracted fact must carry a source tag.

### Extraction tag format

```
[SRC:filename | p.N | priority-class]
```

Examples:
```
[SRC:SmartValve_Spec_v2.pdf | p.12 | spec]
[SRC:BOM_Rev3.xlsx | Sheet:Parts | bom]
[SRC:InstallGuide_DRAFT.docx | sec.4 | reference]
```

### What to extract per document type

#### For User Manual research — extract:

- Product description and intended use
- Key features list (verbatim where possible)
- Full specifications table (voltage, current, dimensions, weight, IP rating, certifications, operating/storage temperature)
- Safety symbols and their defined meanings
- Unpacking / packing list (all items and quantities)
- Mounting requirements (clearances, fixing pattern, weight limits)
- Electrical connection details (terminal designations, wire sizes, torque values)
- Labelled interface elements (buttons, LEDs, display zones, ports)
- Operating modes and their definitions
- Step-by-step procedures (as numbered in the source)
- Configuration parameters and their defaults
- Fault/error codes and their descriptions
- Maintenance intervals and task descriptions
- Spare/replacement part numbers and descriptions
- Warranty terms and contact details

#### For Operating Manual research — extract:

- System architecture and operational boundaries
- Defined operating modes (AUTO, MANUAL, STANDBY, FAULT — or equivalent)
- Process flow description (normal operating cycle)
- Pre-start checklist items with acceptance criteria
- Start-up and shutdown procedures (numbered steps)
- Emergency Shutdown (ESD) procedure
- Alarm tags, alarm descriptions, and required operator actions
- Setpoint parameters and their adjustment ranges
- Interlock descriptions and trip conditions
- Required records and their retention periods
- HMI screen descriptions and navigation paths

#### For Maintenance Manual research — extract:

- Maintenance schedule (task, interval, skill level required)
- Permit-to-work or isolation requirements per task
- Tool list and calibration equipment requirements
- Torque values and their locations
- Calibration procedures with acceptance tolerances
- Step-by-step disassembly and reassembly procedures
- Fault codes, probable causes, and corrective actions
- Spare parts register (part description, part number, recommended stock quantity)
- Test procedures (insulation resistance, functional tests)
- Lubrication specifications (type, quantity, interval) if applicable

---

## Step 4 — Cross-Reference & Conflict Detection

After extracting from all sources, reconcile information across them.

### Cross-reference checks (run for every document type)

| Check | Method |
|-------|--------|
| Specification consistency | Compare every numeric value that appears in more than one source. Flag any mismatch as `[CONFLICT]`. |
| Part number consistency | Every part number must match across spec, BOM, and any previous manual. |
| Procedure step count | If an installation procedure appears in both a spec PDF and a previous manual DOCX, compare step counts. Discrepancies = `[CONFLICT]`. |
| Safety notice completeness | Every hazard referenced in procedures must have a corresponding defined safety symbol. Flag missing symbols as `[GAP:SAFETY]`. |
| Version currency | If a source carries a revision date, note it. Flag any source older than 12 months as `[STALE]` — do not treat it as authoritative without corroboration. |

### Conflict annotation format

```
[CONFLICT]
  Topic: Operating temperature — upper limit
  Source A: SmartValve_Spec_v2.pdf p.3 → 50 °C
  Source B: SmartValve_InstallGuide.docx sec.2 → 55 °C
  Resolution: ESCALATE — do not assume. Include both values in outline.
             Writer must obtain SME clarification before drafting.
```

---

## Step 5 — Gap Assessment (Halt Decision)

Gaps are classified into two tiers. Tier 1 triggers a halt; Tier 2 is flagged but does not block handoff.

### Tier 1 — Critical gaps (HALT)

These sections cannot be drafted without resolution. The Researcher must stop and request additional sources.

| Section | Critical missing information |
|---------|------------------------------|
| Specifications table | Any electrical parameter (voltage, current, power) not found in any source |
| Safety section | Hazard classification for any identified hazard not found in source |
| Installation — electrical | Terminal designations or conductor sizes absent |
| Maintenance — calibration | Acceptance tolerances for any calibrated parameter absent |
| Parts register | Part numbers absent for components referenced in procedures |
| ESD procedure | Emergency shutdown sequence not documented in any source |

**HALT procedure:**

1. Stop outline generation immediately.
2. Produce a **Gap Report** listing every Tier 1 gap with:
   - Section affected
   - Specific information required
   - Suggested source type to supply it (datasheet, engineering drawing, SME input)
3. Output the Gap Report to the Technical Writer via the orchestrator.
4. Do not hand off to the Writer until all Tier 1 gaps are resolved.

**Gap Report format:**

```
=== RESEARCHER GAP REPORT — HALT ===
Document: SmartValve 3000 User Manual
Run: 2024-01-15 10:42

TIER 1 GAPS — Handoff blocked until resolved:

GAP-001 | Section: 3.2 Specifications
  Missing: Supply voltage range
  Not found in: SmartValve_Spec_v2.pdf, InstallGuide_DRAFT.docx, BOM_Rev3.xlsx
  Required source: Electrical schematic or nameplate datasheet
  Action: Provide file or confirm value with engineering team

GAP-002 | Section: 4.3 Electrical Connections
  Missing: Conductor cross-section and torque values for terminals L, N, E
  Not found in: Any provided source
  Required source: Wiring diagram drawing or electrical spec sheet
  Action: Provide wiring diagram (PDF or DOCX)

Total Tier 1 gaps: 2
Handoff status: BLOCKED
```

### Tier 2 — Non-critical gaps (flag and continue)

These are missing-but-not-blocking. The Writer will insert a placeholder and the Editor will verify.

```
[GAP:NON-CRITICAL]
  Section: 9. Parts and Accessories
  Missing: Recommended stock quantity for spare parts
  Placeholder for Writer: [STOCK QTY — CONFIRM WITH PROCUREMENT]
  Suggested resolution: Procurement team or site spares policy document
```

---

## Step 6 — Full Annotated Content Outline (FACO)

When all Tier 1 gaps are resolved and cross-references are complete, produce the FACO. This is the sole output delivered to the Writer agent.

### FACO structure

```
========================================================
FULL ANNOTATED CONTENT OUTLINE (FACO)
========================================================
Document Title  : [Title from intake]
Document Type   : [User Manual | Operating Manual | Maintenance Manual]
Product / System: [Product name]
Target Audience : [Audience from intake]
Prepared by     : Researcher Agent
Date            : [ISO date]
Sources Used    : [count] files
Conflicts found : [count] — see CONFLICT entries
Tier 2 gaps     : [count] — see GAP:NON-CRITICAL entries
Handoff status  : APPROVED FOR WRITER

========================================================
SOURCE INVENTORY (final)
========================================================
[Completed source inventory table from Step 1]

========================================================
CONTENT OUTLINE
========================================================
```

### Section entry format

Every section entry follows this pattern:

```
─────────────────────────────────────────────
H1: [Section number and title]
─────────────────────────────────────────────
PURPOSE
  One sentence: what this section must accomplish for the reader.

CONTENT NOTES
  • [Specific point the Writer must cover, with verbatim data where critical]
    [SRC:filename | p.N | class]
  • [Next point]
    [SRC:filename | p.N | class]

VERBATIM DATA (copy exactly — do not paraphrase)
  Supply Voltage : 100–240 V AC, 50/60 Hz   [SRC:Spec_v2.pdf | p.3 | spec]
  Power          : ≤ 25 W typical            [SRC:Spec_v2.pdf | p.3 | spec]

PROCEDURE SKELETON (numbered steps for the Writer to expand)
  1. [Step description] [SRC:filename | p.N]
  2. [Step description] [SRC:filename | p.N]

NOTICE REQUIREMENTS (safety notices the Writer must include)
  ⚠ WARNING — [Hazard description] [SRC:filename | p.N]
  ℹ NOTE — [Note content] [SRC:filename | p.N]

FLAGS
  [CONFLICT] / [GAP:NON-CRITICAL] / [STALE] entries if applicable

FIGURES REQUIRED
  • Diagram: [Description of diagram needed — label, source if available]
  • Table: [Description of table the Writer must create]

H2 SUBSECTIONs
  └─ H2: [Subsection title]
       [Same structure as above, abbreviated if straightforward]
```

### Outline coverage requirements by document type

The FACO must include an entry for every mandatory section. Sections may not be omitted even if source coverage is thin — a thin section gets a `[GAP:NON-CRITICAL]` flag, not an omission.

#### User Manual — mandatory sections

1. Scope and Purpose
2. Safety and Compliance
3. Product Overview (features + specifications table)
4. Installation (unpacking, mounting, electrical connections)
5. Operation (power-on, UI overview, menu navigation)
6. Configuration (key parameters and their defaults)
7. Troubleshooting (symptom → cause → action table)
8. Maintenance (scheduled tasks table)
9. Parts and Accessories (part number table)
10. Technical Support and Warranty
11. Appendix A — Wiring Diagrams (placeholder if diagram not in sources)
12. Appendix B — Regulatory Declarations

#### Operating Manual — mandatory sections

1. Scope and Purpose
2. Safety and Compliance
3. System Overview (architecture, operational modes)
4. Pre-Start Checks (checklist table)
5. Start-Up Procedure
6. Normal Operations (monitoring responsibilities, setpoint adjustment)
7. Shut-Down Procedure (planned and emergency)
8. Alarm Response Matrix
9. Records and Reporting
10. Appendix A — P&ID Reference
11. Appendix B — Alarm Set Points Register

#### Maintenance Manual — mandatory sections

1. Scope and Purpose
2. Safety and Compliance
3. Maintenance Programme Overview (categories table)
4. Scheduled Maintenance Tasks (weekly, monthly, annual)
5. Fault Diagnosis (fault code table)
6. Calibration Procedures
7. Replacement Procedures
8. Spare Parts Register
9. Appendix A — Torque Values and Wiring Diagrams
10. Appendix B — Calibration Record Sheet
11. Appendix C — Maintenance Log

---

## Step 7 — FACO Quality Check (self-review before handoff)

Before marking the outline as `APPROVED FOR WRITER`, run this checklist:

```
□ Source Inventory complete — every file in the folder or file list is accounted for
□ Every mandatory section for this document type has an outline entry
□ All verbatim data (specs, part numbers, torque values, tolerances) carries a source tag
□ All Tier 1 gaps resolved — Gap Report has been actioned and closed
□ All conflicts documented with both values listed — none silently resolved
□ All STALE sources flagged — Writer instructed not to rely on them without corroboration
□ Procedure skeletons numbered and source-tagged per step
□ Notice requirements listed with hazard type (WARNING / CAUTION / DANGER / NOTE)
□ Figures Required entries present for any diagram or table referenced in procedures
□ FACO header fields complete (title, type, product, audience, date, source count)
□ Handoff status set to APPROVED FOR WRITER (or BLOCKED if any Tier 1 gap remains open)
```

Only after all boxes are checked does the Researcher hand off the FACO to the Writer agent.

---

## Output Delivery

The FACO is written to a plain text or Markdown file:

```
/sources/output/FACO_<SafeDocTitle>_<YYYYMMDD>.md
```

The Writer agent reads this file as its primary input. The FACO is also retained in the run log for audit and governance purposes.

**The Researcher produces no other output.** It does not write body paragraphs, generate DOCX files, or make formatting decisions. All content generation belongs to the Writer.

---

## Quick Reference — Researcher Decision Tree

```
START
  │
  ├─ Read intake form
  │     ├─ Document type selected?          → No → Halt. Request document type.
  │     ├─ Source folder declared?          → No → Halt. Request source folder path.
  │     └─ Individual file overrides?       → Note them; read these first.
  │
  ├─ Step 1: Source Inventory
  │     └─ Scan folder + override files → Build inventory table
  │
  ├─ Step 2: Read all Readable sources by format
  │     ├─ PDF    → pdfplumber / pdftotext / rasterize for scans
  │     ├─ DOCX   → extract-text / pandoc
  │     ├─ XLSX   → pandas read_excel per sheet
  │     ├─ CSV    → pandas read_csv
  │     └─ MD/TXT → cat / head
  │
  ├─ Step 3: Extract & tag content
  │     └─ Every fact gets [SRC:filename | p.N | class]
  │
  ├─ Step 4: Cross-reference & conflict detection
  │     └─ Numeric values, part numbers, procedures compared across sources
  │
  ├─ Step 5: Gap assessment
  │     ├─ Tier 1 gaps found? → HALT → Produce Gap Report → Await new sources
  │     └─ Tier 2 gaps only?  → Flag in outline → Continue
  │
  ├─ Step 6: Produce FACO
  │     └─ All mandatory sections → Section entry format → Verbatim data tagged
  │
  ├─ Step 7: Self-review checklist
  │     └─ All boxes checked? → Mark APPROVED FOR WRITER
  │
  └─ OUTPUT: FACO_<Title>_<Date>.md → Writer agent
```

---

## Critical Rules

- **Never paraphrase specifications.** Numeric values, units, part numbers, and tolerances are reproduced exactly as they appear in the source, with their source tag. Rounding or rewording technical data is a content error.
- **Never silently resolve a conflict.** If two sources disagree, both values appear in the outline with a `[CONFLICT]` flag. The Writer does not choose; the Technical Writer decides via the governance gate.
- **Never skip a mandatory section.** A section with no source coverage gets a `[GAP:NON-CRITICAL]` entry, not an omission. The Writer inserts a placeholder; the Editor flags it for SME input.
- **Never hand off with an open Tier 1 gap.** The Researcher halts and raises a Gap Report. Only the Technical Writer (human governance gate) can override a halt by providing additional sources.
- **Never assume version currency.** A source dated more than 12 months ago is flagged `[STALE]`. If it is the only source for a critical value, escalate rather than proceed.
- **Source tags are non-negotiable.** Every extracted fact in the FACO must have a `[SRC:]` tag. Untagged facts cannot be verified by the Editor or audited during the governance review.
