# Edit Checklist — Technical Editor Agent
**TechDoc Orchestrator | Structured review forms for Gate 1 and Gate 2**
Version: 1.0

---

## How to use this document

Complete the checklist sequentially. Do not skip items. Every `[ ]` must become `[✓]` (pass) or `[✗]` (fail) before the review is considered complete. Every `[✗]` must generate a finding entry in the Review Report. The severity code is shown next to each item.

---

## §1 — GATE 1: FACO Review Checklist

### Review header (complete before starting)

```
GATE 1 FACO REVIEW
==================
Document title  : _______________________________________________
Document type   : [ ] User Manual  [ ] Operating Manual  [ ] Maintenance Manual
FACO file       : FACO_<SafeTitle>_<YYYYMMDD>.md
Review date     : _______________________________________________
Reviewer        : Technical Editor Agent
Revision cycle  : [ ] 1st submission  [ ] 2nd  [ ] 3rd (→ ESCALATE_TW if fail)
```

---

### §1.1 — Header Block Validation

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| 1.1.01 | Document Title field is present and non-empty | [ ] | [ ] | S | |
| 1.1.02 | Document Title matches the orchestrator intake form | [ ] | [ ] | S | |
| 1.1.03 | Document Type is one of the three permitted types | [ ] | [ ] | C | |
| 1.1.04 | Product / System field matches intake form | [ ] | [ ] | S | |
| 1.1.05 | Target Audience is present and specific | [ ] | [ ] | S | |
| 1.1.06 | Date is in ISO format (YYYY-MM-DD) | [ ] | [ ] | S | |
| 1.1.07 | Sources Used numeric count is present | [ ] | [ ] | S | |
| 1.1.08 | Conflicts found numeric count is present | [ ] | [ ] | S | |
| 1.1.09 | Tier 2 gaps numeric count is present | [ ] | [ ] | S | |
| 1.1.10 | Handoff status reads exactly "APPROVED FOR WRITER" | [ ] | [ ] | C | |

**§1.1 findings:** _______________________________________________

---

### §1.2 — Source Inventory Audit

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| 1.2.01 | Source Inventory table is present | [ ] | [ ] | C | |
| 1.2.02 | Row count in inventory matches "Sources Used" header field | [ ] | [ ] | S | |
| 1.2.03 | At least one Priority 1 or 2 source (spec or datasheet) is present | [ ] | [ ] | C | |
| 1.2.04 | Every source file listed exists in the declared source folder | [ ] | [ ] | SO | |
| 1.2.05 | Every Priority Class assignment follows the Researcher SKILL.md table | [ ] | [ ] | S | |
| 1.2.06 | Every Status field is one of the four permitted values | [ ] | [ ] | S | |
| 1.2.07 | No Corrupt or Empty source is the sole source for a mandatory section | [ ] | [ ] | C | |
| 1.2.08 | STALE flags in body are consistent with sources listed as older than 12 months | [ ] | [ ] | S | |

**§1.2 findings:** _______________________________________________

---

### §1.3 — Mandatory Section Coverage

Record the document type and tick every mandatory section present in the FACO:

**Document type selected:** _______________________________

#### User Manual sections
| Section | Present | FACO entry has PURPOSE | Has at least 1 CONTENT NOTE | Finding |
|---------|---------|----------------------|----------------------------|---------|
| 1. Scope and Purpose | [ ] | [ ] | [ ] | |
| 2. Safety and Compliance | [ ] | [ ] | [ ] | |
| 3. Product Overview | [ ] | [ ] | [ ] | |
| 4. Installation | [ ] | [ ] | [ ] | |
| 5. Operation | [ ] | [ ] | [ ] | |
| 6. Configuration | [ ] | [ ] | [ ] | |
| 7. Troubleshooting | [ ] | [ ] | [ ] | |
| 8. Maintenance | [ ] | [ ] | [ ] | |
| 9. Parts and Accessories | [ ] | [ ] | [ ] | |
| 10. Technical Support and Warranty | [ ] | [ ] | [ ] | |
| Appendix A — Wiring Diagrams | [ ] | [ ] | [ ] | |
| Appendix B — Regulatory Declarations | [ ] | [ ] | [ ] | |

#### Operating Manual sections
| Section | Present | FACO entry has PURPOSE | Has at least 1 CONTENT NOTE | Finding |
|---------|---------|----------------------|----------------------------|---------|
| 1. Scope and Purpose | [ ] | [ ] | [ ] | |
| 2. Safety and Compliance | [ ] | [ ] | [ ] | |
| 3. System Overview | [ ] | [ ] | [ ] | |
| 4. Pre-Start Checks | [ ] | [ ] | [ ] | |
| 5. Start-Up Procedure | [ ] | [ ] | [ ] | |
| 6. Normal Operations | [ ] | [ ] | [ ] | |
| 7. Shut-Down Procedure | [ ] | [ ] | [ ] | |
| 8. Alarm Response Matrix | [ ] | [ ] | [ ] | |
| 9. Records and Reporting | [ ] | [ ] | [ ] | |
| Appendix A — P&ID Reference | [ ] | [ ] | [ ] | |
| Appendix B — Alarm Set Points Register | [ ] | [ ] | [ ] | |

#### Maintenance Manual sections
| Section | Present | FACO entry has PURPOSE | Has at least 1 CONTENT NOTE | Finding |
|---------|---------|----------------------|----------------------------|---------|
| 1. Scope and Purpose | [ ] | [ ] | [ ] | |
| 2. Safety and Compliance | [ ] | [ ] | [ ] | |
| 3. Maintenance Programme Overview | [ ] | [ ] | [ ] | |
| 4. Scheduled Maintenance Tasks | [ ] | [ ] | [ ] | |
| 5. Fault Diagnosis | [ ] | [ ] | [ ] | |
| 6. Calibration Procedures | [ ] | [ ] | [ ] | |
| 7. Replacement Procedures | [ ] | [ ] | [ ] | |
| 8. Spare Parts Register | [ ] | [ ] | [ ] | |
| Appendix A — Torque Values | [ ] | [ ] | [ ] | |
| Appendix B — Calibration Record Sheet | [ ] | [ ] | [ ] | |
| Appendix C — Maintenance Log | [ ] | [ ] | [ ] | |

**§1.3 findings:** _______________________________________________

---

### §1.4 — Verbatim Data and Procedure Skeleton Checks

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| 1.4.01 | Specifications section has a VERBATIM DATA block with ≥ 5 entries | [ ] | [ ] | C | |
| 1.4.02 | Every VERBATIM DATA entry carries a [SRC:] tag | [ ] | [ ] | SO | |
| 1.4.03 | Parts Register section has VERBATIM DATA with part numbers | [ ] | [ ] | SO | |
| 1.4.04 | Installation section has a PROCEDURE SKELETON | [ ] | [ ] | C | |
| 1.4.05 | Operation section has a PROCEDURE SKELETON | [ ] | [ ] | C | |
| 1.4.06 | Every PROCEDURE SKELETON step carries a [SRC:] tag | [ ] | [ ] | SO | |
| 1.4.07 | Safety section has NOTICE REQUIREMENTS | [ ] | [ ] | C | |
| 1.4.08 | At least one DANGER or WARNING notice is present in NOTICE REQUIREMENTS | [ ] | [ ] | C | |

**§1.4 findings:** _______________________________________________

---

### §1.5 — Conflict and Gap Annotation Quality

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| 1.5.01 | [CONFLICT] count in header matches body count | [ ] | [ ] | S | |
| 1.5.02 | Every [CONFLICT] lists Source A with file + page + value | [ ] | [ ] | C | |
| 1.5.03 | Every [CONFLICT] lists Source B with file + page + value | [ ] | [ ] | C | |
| 1.5.04 | Every [CONFLICT] resolution field reads "ESCALATE" | [ ] | [ ] | C | |
| 1.5.05 | No [CONFLICT] shows a selected value (silent resolution) | [ ] | [ ] | C | |
| 1.5.06 | [GAP:NON-CRITICAL] count in header matches body count | [ ] | [ ] | S | |
| 1.5.07 | Every [GAP:NON-CRITICAL] names the missing information | [ ] | [ ] | S | |
| 1.5.08 | Every [GAP:NON-CRITICAL] provides a suggested resolution source | [ ] | [ ] | S | |
| 1.5.09 | No [GAP:CRITICAL] flags appear in the FACO body | [ ] | [ ] | C | |
| 1.5.10 | [STALE] flags identify the source filename | [ ] | [ ] | S | |

**§1.5 findings:** _______________________________________________

---

### §1.6 — Source Citation Spot-Check (minimum 5 entries)

| Entry # | FACO value | Source file cited | Page/section cited | Value at source | Match? | Finding |
|---------|-----------|-------------------|--------------------|-----------------|--------|---------|
| 1 | | | | | [ ] | |
| 2 | | | | | [ ] | |
| 3 | | | | | [ ] | |
| 4 | | | | | [ ] | |
| 5 | | | | | [ ] | |

**§1.6 findings:** _______________________________________________

---

### §1.7 — Gate 1 Decision

```
CRITICAL findings  : _____
SOURCE findings    : _____
STRUCTURAL findings: _____

APPROVE criteria met?
  [ ] Zero CRITICAL findings
  [ ] Zero SOURCE findings that leave a mandatory section without any source
  [ ] Structural findings ≤ 3 and all are minor formatting issues

DECISION: [ ] APPROVE_FACO   [ ] DENY_FACO   [ ] ESCALATE_TW

EDITOR_SIGNAL: ________________________
```

---

---

## §2 — GATE 2: Draft Review Checklist

### Review header (complete before starting)

```
GATE 2 DRAFT REVIEW
===================
Document title  : _______________________________________________
Draft file      : <SafeTitle>_DRAFT_v[N].docx
Notes file      : <SafeTitle>_DRAFT_v[N]_NOTES.md
FACO reference  : FACO_<SafeTitle>_<YYYYMMDD>.md
Review date     : _______________________________________________
Reviewer        : Technical Editor Agent
Revision cycle  : [ ] 1st  [ ] 2nd  [ ] 3rd (→ ESCALATE_TW if fail)
```

---

### §2.1 — TRACK A: Technical Accuracy

#### A1 — Verbatim Data Fidelity (spot-check minimum 8 values)

| # | Section | FACO value | Draft value | Units match | Match? | Severity | Finding ref |
|---|---------|-----------|------------|-------------|--------|----------|-------------|
| 1 | | | | | [ ] | | |
| 2 | | | | | [ ] | | |
| 3 | | | | | [ ] | | |
| 4 | | | | | [ ] | | |
| 5 | | | | | [ ] | | |
| 6 | | | | | [ ] | | |
| 7 | | | | | [ ] | | |
| 8 | | | | | [ ] | | |

#### A2 — Procedure Step Coverage

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| A2.01 | Every FACO skeleton step is present in the draft | [ ] | [ ] | CRIT | |
| A2.02 | No step present in draft is absent from FACO skeleton | [ ] | [ ] | CRIT | |
| A2.03 | Step order matches FACO skeleton order | [ ] | [ ] | CRIT | |
| A2.04 | Expected results present where skeleton specifies them | [ ] | [ ] | MAJ | |
| A2.05 | Pre-requisites/pre-conditions placed before step 1 | [ ] | [ ] | MAJ | |

#### A3 — Notice Placement and Level

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| A3.01 | Every FACO NOTICE REQUIREMENT is present in draft | [ ] | [ ] | CRIT | |
| A3.02 | Every notice level matches FACO specification | [ ] | [ ] | CRIT | |
| A3.03 | Every notice is placed before the relevant step | [ ] | [ ] | CRIT | |
| A3.04 | No notice level has been downgraded from FACO spec | [ ] | [ ] | CRIT | |
| A3.05 | DANGER/WARNING follow hazard+consequence+avoidance | [ ] | [ ] | MAJ | |

#### A4 — CONFLICT and PLACEHOLDER Propagation

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| A4.01 | Every FACO [CONFLICT] appears as WRITER NOTE in draft | [ ] | [ ] | CRIT | |
| A4.02 | Every FACO [GAP:NON-CRITICAL] appears as PLACEHOLDER | [ ] | [ ] | CRIT | |
| A4.03 | No CONFLICT silently resolved in draft | [ ] | [ ] | CRIT | |
| A4.04 | No PLACEHOLDER filled with invented content | [ ] | [ ] | CRIT | |
| A4.05 | STALE sources carry REVIEW NOTE in draft | [ ] | [ ] | MAJ | |

#### A5 — Section Completeness

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| A5.01 | All mandatory sections present in draft | [ ] | [ ] | CRIT | |
| A5.02 | No section present in draft is absent from FACO | [ ] | [ ] | MAJ | |
| A5.03 | Section numbering is sequential with no gaps | [ ] | [ ] | MAJ | |
| A5.04 | Appendix letters are sequential A, B, C... | [ ] | [ ] | MAJ | |

**§2.1 Track A total findings — CRIT: ___ MAJ: ___ MIN: ___**

---

### §2.2 — TRACK B: Language Compliance

#### B1 — STE: Procedure Steps

Sample a minimum of 20 procedure steps across all procedural sections:

| Step ref | Word count | Single action? | Imperative verb first? | No passive voice? | Pass? | Finding ref |
|----------|-----------|----------------|----------------------|-------------------|-------|-------------|
| | | [ ] | [ ] | [ ] | [ ] | |
| | | [ ] | [ ] | [ ] | [ ] | |
| | | [ ] | [ ] | [ ] | [ ] | |
| | | [ ] | [ ] | [ ] | [ ] | |
| | | [ ] | [ ] | [ ] | [ ] | |

*(Add rows as needed for all 20+ steps)*

#### B2 — STE: Descriptive Text

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| B2.01 | No descriptive sentence exceeds 25 words | [ ] | [ ] | MIN | |
| B2.02 | One topic per paragraph throughout | [ ] | [ ] | MIN | |
| B2.03 | No paragraph exceeds 6 sentences | [ ] | [ ] | MIN | |
| B2.04 | First sentence of each paragraph states the topic | [ ] | [ ] | MIN | |

#### B3 — Terminology

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| B3.01 | "connect" used consistently (not "attach", "hook up", "link") | [ ] | [ ] | MAJ | |
| B3.02 | "press" used for physical buttons (not "push", "hit") | [ ] | [ ] | MAJ | |
| B3.03 | "select" used for on-screen menu items (not "choose", "click") | [ ] | [ ] | MAJ | |
| B3.04 | "verify" used for state-checks (not "check", "make sure") | [ ] | [ ] | MAJ | |
| B3.05 | "install" used for physical fitting (not "mount", "fit" — unless quoting a section title) | [ ] | [ ] | MAJ | |
| B3.06 | All abbreviations defined at first use in body text | [ ] | [ ] | MAJ | |
| B3.07 | No abbreviations appear in DANGER/WARNING/CAUTION notices | [ ] | [ ] | MAJ | |
| B3.08 | "simply" / "just" / "easily" — NOT present anywhere | [ ] | [ ] | MAJ | |
| B3.09 | "please" — NOT present in any procedure step or notice | [ ] | [ ] | MAJ | |
| B3.10 | "ensure" — NOT present as a primary action in procedure steps | [ ] | [ ] | MAJ | |
| B3.11 | "utilise" — NOT present anywhere (use "use") | [ ] | [ ] | MAJ | |
| B3.12 | "obviously" / "clearly" — NOT present anywhere | [ ] | [ ] | MAJ | |
| B3.13 | "in order to" — NOT present anywhere (use "to") | [ ] | [ ] | MIN | |
| B3.14 | "prior to" — NOT present anywhere (use "before") | [ ] | [ ] | MIN | |
| B3.15 | "it should be noted that" — NOT present anywhere | [ ] | [ ] | MIN | |

#### B4 — Notice Language Structure

For each notice in the document:

| Notice location | Level | Has hazard ID? | Has consequence? | Has avoidance? | ≤ 3 sentences? | Pass? | Finding ref |
|-----------------|-------|---------------|-----------------|----------------|---------------|-------|-------------|
| | | [ ] | [ ] | [ ] | [ ] | [ ] | |
| | | [ ] | [ ] | [ ] | [ ] | [ ] | |
| | | [ ] | [ ] | [ ] | [ ] | [ ] | |
| | | [ ] | [ ] | [ ] | [ ] | [ ] | |

*(Add rows for every notice in the document)*

#### B5 — MSTP Structure

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| B5.01 | Every H1 opens with an introductory sentence before any list or table | [ ] | [ ] | MIN | |
| B5.02 | Every H2 opens with an introductory sentence before any list or table | [ ] | [ ] | MIN | |
| B5.03 | Bulleted lists used only for non-sequential items | [ ] | [ ] | MAJ | |
| B5.04 | Numbered lists used only for sequential procedures | [ ] | [ ] | MAJ | |
| B5.05 | Tables have an introductory sentence before them | [ ] | [ ] | MIN | |
| B5.06 | Cross-references use section numbers, not "below" or "above" | [ ] | [ ] | MIN | |
| B5.07 | No heading level deeper than H3 is used | [ ] | [ ] | MAJ | |
| B5.08 | Sub-steps use a/b/c format, not nested numbering | [ ] | [ ] | MIN | |

#### B6 — Numbers and Units

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| B6.01 | Space between all numerals and unit symbols (25 W, 2.5 Nm) | [ ] | [ ] | MIN | |
| B6.02 | En dash used for all numeric ranges (100–240 V) | [ ] | [ ] | MIN | |
| B6.03 | No sentence begins with a numeral | [ ] | [ ] | MIN | |
| B6.04 | Tolerances: value ± tolerance unit format | [ ] | [ ] | MIN | |
| B6.05 | Temperature ranges: both values carry sign (–20 °C to +70 °C) | [ ] | [ ] | MIN | |
| B6.06 | × used for dimensions, not letter x | [ ] | [ ] | MIN | |
| B6.07 | ≤ / ≥ used for limits, not <= or >= | [ ] | [ ] | MIN | |

**§2.2 Track B total findings — CRIT: ___ MAJ: ___ MIN: ___**

---

### §2.3 — TRACK C: Content Strategy

| # | Check | Pass | Fail | Severity | Finding ref |
|---|-------|------|------|----------|-------------|
| **C1 — Information Architecture** | | | | | |
| C1.01 | Document follows general-to-specific, then task sequence | [ ] | [ ] | MAJ | |
| C1.02 | No section requires the reader to have read a later section | [ ] | [ ] | MAJ | |
| C1.03 | Related procedures are grouped, not scattered across sections | [ ] | [ ] | MAJ | |
| C1.04 | No procedural content buried in appendices | [ ] | [ ] | MAJ | |
| **C2 — Audience Calibration** | | | | | |
| C2.01 | Vocabulary level matches declared audience throughout | [ ] | [ ] | MAJ | |
| C2.02 | No unexplained jargon for non-expert audience sections | [ ] | [ ] | MAJ | |
| C2.03 | Procedural detail level is consistent across all sections | [ ] | [ ] | MAJ | |
| C2.04 | No steps require tools/skills unavailable to declared audience | [ ] | [ ] | MAJ | |
| **C3 — Coverage Parity** | | | | | |
| C3.01 | Every product feature in Overview has a corresponding procedure | [ ] | [ ] | MAJ | |
| C3.02 | Every safety warning has a corresponding procedure that generates the hazard | [ ] | [ ] | MAJ | |
| C3.03 | Every fault code has a corresponding component or procedure referenced | [ ] | [ ] | MAJ | |
| C3.04 | Every spare part in Parts Register is in at least one procedure | [ ] | [ ] | MAJ | |
| C3.05 | No procedure references a component not introduced earlier | [ ] | [ ] | MAJ | |
| **C4 — Content Reuse** | | | | | |
| C4.01 | Repeated safety notices are identical across every occurrence | [ ] | [ ] | MIN | |
| C4.02 | Product name format is consistent throughout | [ ] | [ ] | MIN | |
| C4.03 | Company name and contact details format is consistent | [ ] | [ ] | MIN | |
| C4.04 | No section duplicates procedural content from another section | [ ] | [ ] | MAJ | |
| **C5 — Metadata and Governance** | | | | | |
| C5.01 | Document version on cover page matches FACO version | [ ] | [ ] | MAJ | |
| C5.02 | Date on cover is current run date, not FACO or source date | [ ] | [ ] | MAJ | |
| C5.03 | Draft watermark present in header | [ ] | [ ] | MAJ | |
| C5.04 | Status field reads "DRAFT v[N] — Pending Review" | [ ] | [ ] | MAJ | |
| C5.05 | No publication-ready language ("Final", "Approved", "Released") | [ ] | [ ] | MAJ | |
| C5.06 | No revision history table present in draft | [ ] | [ ] | MIN | |

**§2.3 Track C total findings — CRIT: ___ MAJ: ___ MIN: ___**

---

### §2.4 — Gate 2 Decision

```
TOTAL FINDINGS SUMMARY
======================
Track A (Technical Accuracy) : CRIT ___ | MAJ ___ | MIN ___
Track B (Language Compliance) : CRIT ___ | MAJ ___ | MIN ___
Track C (Content Strategy)   : CRIT ___ | MAJ ___ | MIN ___
─────────────────────────────────────────
TOTALS                        : CRIT ___ | MAJ ___ | MIN ___

APPROVE criteria:
  [ ] Zero CRITICAL findings across all tracks
  [ ] Zero MAJOR findings across all tracks
  [ ] MINOR findings documented and attached as revision list

DECISION: [ ] APPROVE_DRAFT   [ ] DENY_DRAFT   [ ] ESCALATE_TW

EDITOR_SIGNAL: ________________________

Content Strategy Memo: [ ] Produced and attached (mandatory — every review)
```
