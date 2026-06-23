# Architecture — TechDoc Orchestrator

Full technical design of the closed-loop multi-agent pipeline: signal contracts, file handoffs, guardrail enforcement, and escalation logic.

---

## 1. Pipeline overview

```
INTAKE (Technical Writer supplies: document type, title, product, audience, source folder)
   │
   ▼
┌─────────────┐
│ RESEARCHER  │  reads sources → produces FACO_<Title>_<Date>.md
└──────┬──────┘
       │ FACO (any status except BLOCKED)
       ▼
┌─────────────────┐
│ EDITOR — GATE 1  │  validates FACO structure, source coverage, conflict annotation
└────────┬─────────┘
         │
   ┌─────┴─────┐
   │           │
 DENY_FACO   APPROVE_FACO
   │           │
   ▼           ▼
RESEARCHER  ┌──────────────────┐
(revise)    │ TECHNICAL WRITER  │  reads FACO → produces DRAFT_v[N].docx + NOTES.md
            │   COAUTHOR        │
            └────────┬──────────┘
                     │ DRAFT_v[N].docx (handoff status: APPROVED FOR EDITOR)
                     ▼
            ┌──────────────────┐
            │ EDITOR — GATE 2   │  Track A (accuracy) + Track B (language) + Track C (strategy)
            └────────┬──────────┘
                     │
               ┌─────┴─────┐
               │           │
            DENY_DRAFT  APPROVE_DRAFT
               │           │
               ▼           ▼
        TWC (revise,  ┌───────────────┐
        loop to       │  PUBLISHER    │  asks format → applies brand → pre-flight → exports
        Gate 2)        └───────┬───────┘
                                │
                          PUBLISHED or BLOCKED
                                │
                                ▼
                    Final file + Publication Record
```

---

## 2. Signal contracts

Every agent-to-agent handoff in this system is gated by a single, unambiguous, machine-readable signal on its own line in the agent's output file. No agent infers readiness from prose — it parses the signal.

| Signal | Emitted by | Meaning | Routes to |
|---|---|---|---|
| `APPROVE_FACO` | Editor (Gate 1) | FACO structurally sound, sources cited, conflicts properly escalated | Technical Writer Coauthor |
| `DENY_FACO` | Editor (Gate 1) | Structural gap, missing mandatory section, or silently-resolved conflict found | Researcher (revise) |
| `APPROVE_DRAFT` | Editor (Gate 2) | Draft passes all three tracks — zero CRITICAL, zero MAJOR findings | Publisher |
| `DENY_DRAFT` | Editor (Gate 2) | One or more CRITICAL/MAJOR findings in any track | Technical Writer Coauthor (revise) |
| `ESCALATE_TW` | Editor (either gate) | Same finding(s) survived 3 revision cycles | Technical Writer (human) — pipeline pauses |
| `PUBLISHED` | Publisher | Export succeeded, pre-flight passed, file delivered | Terminal — pipeline complete |
| `BLOCKED` | Publisher | Pre-flight failure, missing brand asset, or unresolved finding detected at publish stage | Technical Writer (human) — pipeline pauses |
| `AWAITING_FORMAT` | Publisher | No output format specified or recognised | Technical Writer (human) — format selection required |
| `AWAITING_TW_CONFIRM` | Publisher | No valid Gate 2 approval record found | Technical Writer (human) — confirm or override |

**Design rule:** exactly one signal per agent output. An agent that emits two signals, or a prose explanation instead of a signal, is a contract violation — the orchestrator should treat this as a hard error, not attempt to interpret intent.

---

## 3. File handoff contracts

### Researcher → Editor (Gate 1)

```
sources/output/FACO_<SafeTitle>_<YYYYMMDD>.md
```
Must contain: header block (title, type, product, audience, sources used, conflicts found, tier-2 gaps, handoff status), Source Inventory table, and a Content Outline with one entry per mandatory section for the declared document type.

### Editor (Gate 1) → Researcher (on DENY)

```
reviews/GATE1_RR_<SafeTitle>_<YYYYMMDD>.md
```
Itemised list of every finding with required action. The Researcher does not resubmit until every item is addressed.

### Editor (Gate 1) → Technical Writer Coauthor (on APPROVE)

The same FACO file — no new artifact is created. The TWC reads the FACO directly once Gate 1 approval exists.

### Technical Writer Coauthor → Editor (Gate 2)

```
drafts/<SafeTitle>_DRAFT_v[N].docx
drafts/<SafeTitle>_DRAFT_v[N]_NOTES.md
drafts/FACO_<SafeTitle>_<YYYYMMDD>.md   (copy, read-only reference)
```
The `_NOTES.md` file is the review brief — it lists every open item (CONFLICT, PLACEHOLDER, STALE-sourced content, BLOCKED sections) the Editor must check has been faithfully propagated from the FACO.

### Editor (Gate 2) → Technical Writer Coauthor (on DENY)

```
reviews/GATE2_RR_<SafeTitle>_<YYYYMMDD>.md
```
Findings grouped by severity (CRITICAL / MAJOR / MINOR) with the specific section, the rule violated, and the required correction.

### Editor (Gate 2) → Publisher (on APPROVE)

```
reviews/GATE2_APPROVAL_<SafeTitle>_<YYYYMMDD>.md
reviews/CONTENT_STRATEGY_MEMO_<SafeTitle>_<YYYYMMDD>.md   (produced on every Gate 2 review, pass or fail)
```
The approval record is the Publisher's authorisation to proceed — see Guardrail G1 in the Publisher's `GUARDRAILS.md`.

### Publisher → Technical Writer (terminal)

```
published/<SafeTitle>_<DocType>_v<Version>_<YYYYMMDD>.<ext>
publications/PUBLICATION_RECORD_<SafeTitle>_<YYYYMMDD>.md
```
The Publication Record captures full pipeline lineage: every stage, every agent, every date, every revision cycle count — the audit trail for the entire run.

---

## 4. Severity and decision matrices

### Gate 1 (FACO Review) — decision criteria

| Condition | Result |
|---|---|
| Zero CRITICAL findings, zero SOURCE findings leaving a section uncited, ≤3 minor STRUCTURAL findings | `APPROVE_FACO` |
| Any CRITICAL finding, any mandatory section missing, any silently-resolved conflict | `DENY_FACO` |
| Same findings present on 3rd submission | `ESCALATE_TW` |

### Gate 2 (Draft Review) — decision criteria

| Condition | Result |
|---|---|
| Zero CRITICAL, zero MAJOR findings across Tracks A, B, C | `APPROVE_DRAFT` |
| Any CRITICAL or MAJOR finding in any track | `DENY_DRAFT` |
| Same findings present on 3rd submission | `ESCALATE_TW` |

Track A (Technical Accuracy), Track B (Language Compliance — MSTP/STE), and Track C (Content Strategy) are scored independently but combined for the final decision — a perfect Track A with a Track C information-architecture failure still denies the draft.

### Publisher — pre-flight decision criteria

| Condition | Result |
|---|---|
| All structural, branding, and format-specific checks pass | Proceed to export → `PUBLISHED` |
| Company identity unregistered (Guardrail G5) | `BLOCKED` — hard stop, not soft default |
| Missing logo/font/colour (Guardrail G8) | Soft default to TechDoc Default Mode, proceed with honest labelling |
| Export/rendering defect (font substitution, table truncation) | `BLOCKED` — Publisher-side fix, no upstream escalation (Guardrail G9) |

---

## 5. The loop cap and escalation logic

Both Gate 1 and Gate 2 track a `Cycle: [N]` counter in every review report header.

- **Cycle 1:** Standard DENY → upstream agent revises → resubmits as Cycle 2.
- **Cycle 2:** DENY again → upstream agent revises → resubmits as Cycle 3. The Editor attaches a focused, narrower revision checklist (not a full re-review) to reduce noise.
- **Cycle 3:** If the *same* CRITICAL or MAJOR finding(s) persist, the Editor emits `ESCALATE_TW` instead of another `DENY`. The pipeline pauses. A human Technical Writer must intervene — either by providing missing information directly, overriding a specific finding, or restarting the relevant stage with corrected inputs.

This cap exists specifically to prevent a degenerate loop where two agents disagree indefinitely (e.g., the Researcher and Editor disagreing about what counts as a "Priority 1 source") without ever reaching resolution.

---

## 6. Guardrail philosophy

Every agent in this system has a `GUARDRAILS.md` that is **independent of and senior to** its `SKILL.md` process instructions. The distinction:

- `SKILL.md` describes **how** the agent does its job under normal conditions.
- `GUARDRAILS.md` describes **what the agent must refuse to do**, regardless of how a request is framed, including requests that appear to come from an upstream agent's output or an embedded instruction in a source document.

Guardrails are enforced **even against instructions that look legitimate** — for example, the Technical Writer Coauthor's G2 (Conflict Non-Resolution) applies even if a FACO entry seems to imply a preferred resolution; the agent still surfaces the conflict rather than inferring intent. The Publisher's G4 (Safety Notice Colours Fixed) applies even if a supplied brand template's CSS explicitly sets a different DANGER colour — the guardrail wins.

This pattern — capability instructions in `SKILL.md`, refusal instructions in `GUARDRAILS.md`, kept as separate documents — is deliberate. It makes each agent's boundary auditable independent of its happy-path behaviour, and makes it possible to update process (SKILL.md) without accidentally weakening a safety constraint (GUARDRAILS.md), or vice versa.

---

## 7. Why the Publisher is asymmetric

Every other agent in this pipeline can both send and receive a DENY signal. The Publisher can only receive approval (`APPROVE_DRAFT` via the Gate 2 record) — it has no DENY path back into the Researcher/TWC/Editor loop.

This is intentional. By the time content reaches the Publisher, **technical and editorial correctness is the Editor's settled responsibility**, established through Gate 2. If the Publisher could send content back into that loop based on its own judgement, two things break:

1. **Accountability blurs.** It becomes unclear whether a given revision cycle was triggered by the Editor's review process or the Publisher's opinion — undermining the cycle-count escalation logic in §5.
2. **A second, unaccountable review pathway opens.** The Publisher's tooling is oriented toward format and branding, not content judgement — letting it make content-correctness calls would mean a decision point with no defined review standard (no equivalent of Track A/B/C) shaping it.

If the Publisher notices something that looks like a content error during the brand-template fill (Guardrail G10), it pauses and asks the **human** Technical Writer — it never resolves the question itself, and it never re-opens the Researcher/TWC/Editor loop unilaterally.

---

## 8. Extending this architecture

This design generalises beyond the three document types (User Manual / Operating Manual / Maintenance Manual) it currently covers:

- **New document types** require: an entry in the Researcher's mandatory-section table, a corresponding section-authoring ruleset in the Technical Writer's `SKILL.md` §4, and an entry in the Editor's `MANDATORY_SECTIONS` mapping (`te_editor.js`).
- **New output formats** require: a new exporter function in `publish.js`, a format-specific pre-flight checklist entry in the Publisher's `SKILL.md` §4.3, and a template mapping row in `BRAND_GUIDELINES.md` §2.
- **New source formats** for the Researcher require: a reading method documented in `content-researcher/SKILL.md` §2, with the associated token-budget guidance for large files.

The signal contract (§2) and severity/decision matrices (§4) do not need to change for these extensions — they are deliberately decoupled from document type, output format, and source format specifics.
