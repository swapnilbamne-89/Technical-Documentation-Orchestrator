# Content Strategy — Technical Editor Agent
**TechDoc Orchestrator | Content management and strategy principles for editorial review**
Version: 1.0

---

## Purpose

This document defines the content strategy and content management principles the Technical Editor applies during Gate 2, Track C review. It is not a checklist — the checklist is in `EDIT_CHECKLIST.md §2.3`. This document explains the *why* behind each principle, gives the Editor the reasoning to apply principles to novel situations, and provides the framework for the Content Strategy Memo (CSM).

---

## Part 1 — Information Architecture Principles

### 1.1 Task-based information architecture

Technical manuals for industrial products follow a consistent user mental model. The reader arrives with a task in mind, not a desire to read sequentially. The document structure must match the task lifecycle:

```
ORIENTATION     → What is this? What does it do?      (Product Overview)
PRECONDITIONS   → What do I need to know first?        (Safety, Scope)
SETUP           → How do I get it working?             (Installation)
USE             → How do I operate it?                 (Operation, Configuration)
PROBLEMS        → What if something goes wrong?        (Troubleshooting)
UPKEEP          → How do I keep it working?            (Maintenance)
REFERENCE       → What are the part numbers/specs?     (Parts, Appendices)
```

Deviations from this sequence require justification. A document that places Troubleshooting before Operation, for instance, forces the reader to understand failure states before they understand normal states — a cognitive burden that increases error risk.

**Editor test:** Can an operator who has never used this product pick up the manual at Section 1 and reach first successful operation of the product by following sections sequentially, without needing to skip forward? If not, the information architecture is deficient.

### 1.2 Forward dependencies — the most common IA failure

A forward dependency exists when Section N tells the reader to "see Section M" where M > N, or when understanding Section N requires knowledge that is only introduced in Section M.

**Examples of forward dependencies (all failures):**

- Section 4 (Installation) says: "Before connecting power, configure the network settings as described in Section 6."
  → Reader cannot complete installation without jumping to a section they haven't reached yet.

- Section 7 (Troubleshooting) says: "The FAULT LED indicates a hardware error. See Section 3 for LED descriptions."
  → Acceptable (backward reference) only if the LED descriptions genuinely belong in Section 3.

- Section 2 (Safety) says: "Always apply LOTO before maintenance. LOTO procedures are in Section 8."
  → Acceptable only if the LOTO procedure in Section 8 is a repeat of the one introduced in Section 2, not the only occurrence.

**Resolution:** Move forward-referenced content earlier, or add a self-contained summary at the point of first need.

### 1.3 Consistent procedural depth

One of the most common quality failures in technical documentation is inconsistent depth — some procedures have 12 numbered steps with expected results and sub-steps, while others have 2 sentences. This creates an implicit reliability signal: readers learn that highly detailed sections are where errors are likely, and they skim lightly detailed sections, missing critical steps.

**Editor test:** Are all procedures of similar complexity at similar depth? If not, identify which sections are over-specified and which are under-specified.

### 1.4 Reference material belongs in appendices

Appendices are for material the reader consults but does not read through. This includes:

- Specification tables that duplicate body content at higher precision
- Full wiring diagrams (body text references them; appendix contains them)
- Blank forms and log sheets
- Regulatory declarations and certificates
- Glossaries

**Appendices must not contain:**
- Procedural steps the reader must follow (these belong in the body)
- Safety notices not referenced by a body section
- First-use definitions of abbreviations (these belong in the body at first use)

---

## Part 2 — Audience Calibration Principles

### 2.1 The three audience levels in TechDoc documents

| Audience | Assumed knowledge | Vocabulary level | Detail required |
|----------|------------------|-----------------|-----------------|
| End users / operators | Product-specific training; no electrical or mechanical background | Plain language; avoid all jargon | Maximum procedural detail; every step explicit |
| Maintenance technicians | Trade qualification; electrical and mechanical competency | Technical terms permitted; must still be defined at first use | Intermediate; steps may assume tool use and basic diagnostics |
| Field engineers | Engineering degree or equivalent; system-level understanding | Full technical vocabulary; abbreviations after one definition | Minimum; focus on system behaviour, parameters, integration |

The declared audience from the FACO header defines which row applies to the entire document. A document cannot simultaneously target operators (row 1) and field engineers (row 3) without a clearly marked "audience scope" statement in Section 1.

### 2.2 Jargon creep — the most common audience failure

Jargon creep occurs when a section written by a subject matter expert uses domain vocabulary appropriate to their level, not the audience's level.

**Common jargon creep patterns:**

| SME vocabulary | Operator-appropriate equivalent |
|---------------|--------------------------------|
| "Energise the circuit" | "Apply power" or "Switch on" |
| "Commissioning" | "Setting up for first use" |
| "BMS interlock" | "Building management system automatic safety shutoff" (define BMS) |
| "PLC I/O" | "Programmable controller input/output signals" (define PLC) |
| "Dead-band" | "Tolerance zone" or "No-response range" |

**Editor test:** Read each procedure step and ask: could an operator with product-specific training but no electrical background complete this step without additional knowledge? If not, the vocabulary or assumed knowledge is inappropriate.

### 2.3 Tool and access requirements must match audience

Every procedure implies a set of required tools and access conditions. These must be achievable by the declared audience.

**Examples of audience-tool mismatches:**

- A User Manual (audience: operators) instructs: "Measure the insulation resistance with a 500 V DC megohmmeter."
  → Operators do not carry megohmmeters. This step belongs in a Maintenance Manual.

- A Maintenance Manual (audience: technicians) instructs: "Recalibrate the control algorithm's PID coefficients using the engineering parameter menu."
  → Technicians do not adjust PID parameters. This step belongs in a Field Engineering guide or a privileged-access procedure.

When the Editor identifies a tool or access mismatch, the finding must specify both the mismatch and the recommended re-allocation (move to a different manual, restrict with access credentials, or add as a NOTE to call a field engineer).

---

## Part 3 — Content Coverage Parity

### 3.1 The coverage parity matrix

Coverage parity means that every element introduced in one section has a corresponding element in the relevant other section. The Editor verifies four cross-reference relationships:

```
FEATURES ←→ PROCEDURES
Every feature described in Product Overview must have a procedure in Operation
or Configuration that shows the reader how to use it.

WARNINGS ←→ HAZARD-GENERATING PROCEDURES
Every safety warning in Safety and Compliance must correspond to a procedure
step that generates the described hazard.

FAULT CODES ←→ COMPONENTS/PROCEDURES
Every fault code in Troubleshooting must reference the component or procedure
that generates or resolves the fault.

SPARE PARTS ←→ MAINTENANCE/REPLACEMENT PROCEDURES
Every part in the Parts Register must be mentioned in at least one
maintenance task or replacement procedure.
```

### 3.2 Phantom references

A phantom reference is a cross-reference to a section, figure, or table that does not exist in the document.

Common sources of phantom references:
- Draft text copied from an earlier document type (e.g., User Manual text referencing "Figure 3" when no figures exist in this draft)
- Section renumbering that was not propagated to all cross-references
- FACO section entries that promised "Refer to Appendix C" but Appendix C was not in the mandatory section list

The Editor must verify every cross-reference destination exists in the draft. Phantom references are MAJOR findings.

### 3.3 Orphaned content

Orphaned content is material present in the draft that is not referenced by any other section and does not logically belong in its current location.

Common orphaned content patterns:
- A warning in Section 7 (Troubleshooting) that is never triggered by any procedure
- A spare part in the Parts Register that does not appear in any procedure
- A configuration parameter in Section 6 that is never mentioned in normal operation

Orphaned content may indicate a coverage gap (the procedure that should reference this item is missing) or dead content (the item should be removed from this document).

---

## Part 4 — Content Reuse and Single-Sourcing

### 4.1 Why single-sourcing matters in a multi-manual product set

The TechDoc Orchestrator produces User Manuals, Operating Manuals, and Maintenance Manuals for the same product. These three document types share substantial content:

| Shared content block | Appears in |
|---------------------|-----------|
| Product name and description | All three |
| Safety notices (electrical hazards, ESD) | All three |
| Specifications table | User Manual, Maintenance Manual |
| Parts register | User Manual, Maintenance Manual |
| Company name and contact details | All three |
| Regulatory compliance statement | All three |

When this content is authored independently in each document, paraphrase variation is inevitable. "Contact with energised terminals causes death or serious injury" in the User Manual becomes "Touching live terminals may cause fatal injury" in the Maintenance Manual. Both may be published. Neither is wrong, but they create a documentation inconsistency that erodes reader trust and creates liability.

**Single-sourcing principle:** Shared content blocks should be authored once and reused verbatim. In the current workflow, the Editor enforces verbatim consistency by checking that every occurrence of a shared block is identical.

In future workflow evolution, these blocks should be extracted to a shared content library and injected at publication time.

### 4.2 Identifying single-source candidates

During Gate 2 Track C review, the Editor identifies single-source candidates and records them in the Content Strategy Memo. A candidate is any content block that:

- Appears more than once in the current document
- Is likely to appear in other documents in the product set
- Has legal, safety, or regulatory significance (making consistency critical)
- Is longer than 2 sentences (shorter blocks have low reuse ROI)

**Candidate identification format for the CSM:**

```
SINGLE-SOURCE CANDIDATE
Block ID    : SSC-001
Content     : [Brief description of the block]
Occurrences : [List all sections where it appears]
Proposed ID : shared/[ProductName]/[BlockType]/[BlockID]
Priority    : HIGH / MEDIUM / LOW
Rationale   : [Why this is a good candidate]
```

### 4.3 Product name consistency

The product name declared in the FACO header (`Product / System`) is the canonical name for the entire document. It must appear in exactly that form — including spacing, capitalisation, and any alphanumeric suffix — every time it appears in the document.

Common product name variants to check:
- "SmartValve 3000" vs "Smart Valve 3000" (space)
- "SmartValve 3000" vs "SmartValve3000" (no space)
- "SmartValve 3000" vs "SV3000" (abbreviation — permitted only after definition at first use)
- "SmartValve 3000" vs "the unit" (generic reference — permitted after first use)

---

## Part 5 — Governance and Metadata Readiness

### 5.1 Draft document lifecycle

Every document produced by the TechDoc Orchestrator passes through a defined lifecycle. The metadata on the document must accurately reflect its current lifecycle stage:

| Stage | Status field | Watermark | Version |
|-------|-------------|-----------|---------|
| Coauthor output | DRAFT v1 — Pending Peer Review | DRAFT v1 — NOT FOR PUBLICATION | v1 |
| After peer review | DRAFT v2 — Pending Technical Review | DRAFT v2 — NOT FOR PUBLICATION | v2 |
| After technical review | DRAFT v3 — Pending Final Approval | DRAFT v3 — NOT FOR PUBLICATION | v3 |
| Publisher output | APPROVED — Document Control | [no watermark] | Release number |

The Editor must verify the metadata matches the actual stage. A document at peer review stage that carries no watermark, or that shows status "Final", is a governance failure — it may be mistaken for an approved document and distributed.

### 5.2 Revision history

Revision history tables record the version, date, author, and change summary for each document revision. They are a document control requirement for published documents.

**Revision history must NOT appear in draft documents.** In a draft, the revision history would record the drafting cycle, not the change history of the published document. Adding it at the draft stage pre-pollutes the revision history with workflow artefacts.

The Publisher agent adds the revision history table at the final publication stage.

### 5.3 Classification and distribution statements

If the organisation requires document classification (e.g., CONFIDENTIAL, INTERNAL USE ONLY) or distribution statements (e.g., "For authorised personnel only"), these belong in the footer — not in the body text, not in the header, and not on the cover page alone.

The TechDoc Orchestrator's DOCX skill generates "CONFIDENTIAL" in the footer by default. The Editor verifies this is present and consistent.

---

## Part 6 — Content Strategy Memo Template

The CSM is produced on every Gate 2 review. Use this template:

```markdown
# Content Strategy Memo
Document     : <Title>
Review cycle : <N>
Date         : <ISO date>
Prepared by  : Technical Editor Agent

---

## 1. Information Architecture Assessment

**Rating:** [ ] Effective  [ ] Needs improvement  [ ] Restructure required

**Summary:**
[2–3 sentences on overall IA quality]

**Specific findings:**
[List CS-IA findings from Track C1 with recommended restructuring]

**Recommended actions:**
[Ordered list — most impactful first]

---

## 2. Audience Calibration Assessment

**Target audience:** <from FACO>
**Rating:** [ ] Appropriate  [ ] Over-specified  [ ] Under-specified

**Summary:**
[2–3 sentences]

**Specific findings:**
[List CS-AC findings from Track C2]

**Recommended actions:**

---

## 3. Coverage Parity Assessment

**Coverage matrix:**

| Feature / Warning / Fault code / Part | Corresponding section | Status |
|---------------------------------------|----------------------|--------|
| [Feature 1 from Product Overview] | [Section N.N] | ✓ / MISSING |
| [Warning 1 from Safety] | [Section N.N step N] | ✓ / MISSING |
| [Fault code F001] | [Section N.N] | ✓ / MISSING |
| [Part: PART-NUMBER-01] | [Section N.N] | ✓ / MISSING |

**Coverage gaps identified:**
[List gaps with recommended additions]

---

## 4. Content Reuse Opportunities

[List single-source candidates using the SSC format from §4.2]

**Estimated future effort saved by single-sourcing these blocks:**
[N blocks × average 2 documents per block = N author decisions eliminated per document revision]

---

## 5. Governance Readiness Assessment

**Metadata completeness:** [ ] Complete  [ ] Incomplete
**Watermark present:** [ ] Yes  [ ] No
**Draft status correct:** [ ] Yes  [ ] No

**Ready for:**
[ ] Peer review (internal)
[ ] Technical review (SME)
[ ] Final approval

**Blocking items (if any):**

---

## 6. Next Revision Priorities

Ordered list of improvements recommended for the next draft cycle,
including MINOR findings not captured in the Revision Request:

1. [Highest-impact improvement]
2.
3.
4.
5.

---

*This memo is retained in the project review record and informs
the content strategy for all subsequent documents in this product set.*
```
