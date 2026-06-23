# Style Guide — Technical Manual Authoring
**TechDoc Orchestrator | Technical Writer Coauthor Agent**
Version: 1.0 | Based on: Microsoft Manual of Style (MSTP) + ASD-STE100 Simplified Technical English (STE)

---

## How to use this guide

This guide is the authoritative language and formatting reference for all content produced by the Technical Writer Coauthor agent. Read it completely before writing any section. When a rule conflicts between MSTP and STE, apply the **STE rule** — STE is the stricter standard and governs all technical procedures, warnings, and specifications.

The guide is divided into seven sections:

1. Language Fundamentals (STE)
2. Document Structure and Hierarchy (MSTP)
3. Procedure Writing Rules (STE + MSTP)
4. Safety Notice Language and Hierarchy (MSTP + industry standard)
5. Tables and Lists
6. Terminology and Vocabulary
7. Numbers, Units, and Symbols

---

## Section 1 — Language Fundamentals (STE)

STE (ASD-STE100) defines two categories of words: **approved words** and **technical names**. All other words are subject to restriction.

### 1.1 Sentence length

- **Maximum 20 words per sentence** in procedures, warnings, and specifications.
- **Maximum 25 words per sentence** in descriptive or explanatory text (overview paragraphs, purpose statements).
- Count every word including articles and prepositions.
- If a sentence exceeds the limit, split it into two sentences.

**Non-compliant:**
> Before performing any maintenance activity on the SmartValve 3000, ensure that all power sources have been disconnected, locked out, and tagged in accordance with the applicable site lock-out/tag-out procedure.

**Compliant:**
> Disconnect all power sources before performing maintenance. Lock out and tag each source per the site lock-out/tag-out procedure.

### 1.2 One instruction per sentence

Each sentence in a procedure communicates one physical action. Compound instructions using "and" to join two actions are non-compliant in STE.

**Non-compliant:**
> Remove the cover and inspect the PCB for damage.

**Compliant:**
> Remove the cover.
> Inspect the PCB for damage.

### 1.3 Active voice — mandatory for procedures

All procedure steps use active voice. Passive voice is permitted only in descriptive explanatory text and only when the agent of the action is genuinely unknown or irrelevant.

**Non-compliant (procedure):**
> The unit is powered on by applying AC supply voltage.

**Compliant:**
> Apply AC supply voltage to power on the unit.

### 1.4 Verb form — imperative for instructions

All procedural steps begin with an imperative verb (second person, present tense). Do not use "you should", "you must", or "the operator should" to introduce a step.

| Non-compliant | Compliant |
|---------------|-----------|
| You should connect the earth conductor first. | Connect the earth conductor first. |
| The technician must torque the screws to 2.5 Nm. | Torque the screws to 2.5 Nm. |
| It is necessary to verify the supply voltage. | Verify the supply voltage. |

### 1.5 Verb tense consistency

- **Procedures:** present tense, imperative (e.g., "Connect", "Press", "Verify")
- **Descriptions and overviews:** present tense, indicative (e.g., "The unit monitors", "The controller uses")
- **Results and expected states:** present tense (e.g., "The STATUS LED turns green.")
- **Historical / version context:** past tense only where unavoidable

### 1.6 One term per concept

Choose one approved term for each technical concept and use it consistently throughout the document. Do not use synonyms for technical terms.

**Non-compliant:**
> Press the START button. ... Activate the run switch. ... The initiation key starts the sequence.

**Compliant:**
> Press the START button. ... Press the START button again. ... The START button initiates the sequence.

Refer to Section 6 (Terminology) for the approved term list for this document type.

### 1.7 Pronouns

- Use "you" for the reader only when it is unambiguous (avoid overuse)
- Do not use "we", "our", or "us" to refer to the writing team
- Do not use "it" when the antecedent is more than one sentence away — restate the noun

---

## Section 2 — Document Structure and Hierarchy (MSTP)

### 2.1 Heading levels

The document uses three heading levels. Do not create a fourth level.

| Level | Usage | Example |
|-------|-------|---------|
| H1 | Top-level sections (numbered) | `4. Installation` |
| H2 | Subsections (numbered) | `4.1 Mounting` |
| H3 | Sub-subsections (numbered, sparingly) | `4.1.1 Wall mounting` |

H3 is permitted only when a subsection has genuinely distinct sub-topics that each require procedure steps. A list of items within one subsection does not justify an H3.

### 2.2 Section numbering

- Sections are numbered sequentially: 1, 2, 3 ...
- Subsections follow the parent: 1.1, 1.2, 2.1, 2.2 ...
- Sub-subsections: 1.1.1, 1.1.2 (maximum depth)
- Appendices are lettered: Appendix A, Appendix B ...
- Do not use unnumbered sections in the body of the document

### 2.3 Paragraph structure

- One topic per paragraph
- Maximum 6 sentences per paragraph
- First sentence states the topic (do not bury the main point)
- Do not use paragraph breaks as a substitute for structure — if two topics appear in one section, consider a subsection

### 2.4 Cross-references

- Refer to sections by their number: "See Section 4.3."
- Refer to tables and figures by their label: "Refer to Table 3."
- Do not use positional references: "the table below", "see above" — section order may change

### 2.5 Introductory sentences

Every H1 and H2 section opens with at least one introductory sentence before any list or table. Lists and tables without introductory sentences violate MSTP structure.

**Non-compliant:**
> **4.2 Mounting**
> - Select a dry, well-ventilated location.
> - Mark the fixing holes.

**Compliant:**
> **4.2 Mounting**
> Mount the unit in a location that is dry, well-ventilated, and free from vibration.
> - Select a location with 100 mm clearance on all sides.
> - Mark the fixing holes using the supplied template.

---

## Section 3 — Procedure Writing Rules (STE + MSTP)

### 3.1 Step format

```
N.  [Imperative verb] [object] [condition/location if needed].
    Result: [Expected observable outcome, if applicable.]
```

Examples:
```
1.  Apply 100–240 V AC supply voltage at the main isolator.
    Result: The STATUS LED flashes amber during the self-test sequence.

2.  Wait for the self-test to complete (approximately 5 seconds).
    Result: The STATUS LED turns solid green and the HOME screen appears.

3.  Press F1 (MENU) to open the main menu.
```

### 3.2 What goes before step 1 — prerequisites

Place prerequisites, required tools, safety notices, and access conditions in a block before the numbered steps. Use the following sequence:

```
[WARNING / DANGER / CAUTION if applicable]

Prerequisites:
- [Required condition 1 — e.g., unit is de-energised]
- [Required condition 2 — e.g., calibrated torque wrench available]

Required tools:
- [Tool 1 with specification]
- [Tool 2]

1.  [First step — the reader is now ready to begin]
```

### 3.3 Sub-steps

Use sub-steps for actions within a single step that cannot be separated (e.g., sub-menu navigation sequences):

```
3.  Navigate to the Date and Time setting.
    3a. Press F1 (MENU).
    3b. Select System.
    3c. Select Date & Time.
```

Sub-steps go no deeper than `3a.`, `3b.` — do not create `3a.i.`.

### 3.4 Preconditions inside steps

Do not embed a precondition inside a step. Make it a separate step or place it in the prerequisites block.

**Non-compliant:**
> 3. If the unit is de-energised, remove the enclosure cover.

**Compliant:**
> Prerequisites: Verify the unit is de-energised (STATUS LED is off).
> 3. Remove the enclosure cover.

### 3.5 Verification steps

Verification steps (Make sure, Confirm, Check, Verify) are valid procedural steps. They confirm a state rather than perform an action. Format them the same as action steps:

```
5.  Verify that the STATUS LED is solid green.
    Result: If the LED is not solid green, do not proceed. See Section 7 (Troubleshooting).
```

### 3.6 Conditional steps

Conditional steps use the format `If [condition], [action].` Place the condition first, action second. One condition per step.

```
6.  If the FAULT LED is amber, record the fault code shown on the display.
7.  If the FAULT LED is red, initiate an emergency shutdown per Section 7.2.
```

### 3.7 Expected results

State the expected result when:
- The result is not obvious from the action
- The result is the starting condition for the next step
- An incorrect result requires the reader to stop or take alternative action

Do not state expected results for trivial mechanical actions (tightening a screw, inserting a cable).

---

## Section 4 — Safety Notice Language and Hierarchy

The four notice types must be used consistently and correctly. Using the wrong level trivialises real hazards.

### 4.1 Notice hierarchy

| Level | When to use | Consequence if ignored |
|-------|-------------|----------------------|
| DANGER | Imminent hazard — injury or death is certain or highly probable without this warning | Death or severe irreversible injury |
| WARNING | Potential hazard — injury or death may result | Death, serious injury, or severe equipment damage |
| CAUTION | Potential hazard — minor personal injury or equipment damage may result | Minor injury or recoverable equipment damage |
| NOTE | Information that helps the reader but does not involve a hazard | Inconvenience or suboptimal outcome |

**Critical rule:** When in doubt between DANGER and WARNING, use DANGER. When in doubt between WARNING and CAUTION, use WARNING. Never downgrade a notice to avoid alarming the reader.

### 4.2 Notice language structure

All DANGER, WARNING, and CAUTION notices follow this structure:

```
[LEVEL]
[Hazard identification — what the danger is]
[Consequence — what will happen if the notice is ignored]
[Avoidance — what the reader must do to avoid the hazard]
```

**Non-compliant:**
> WARNING: Be careful with electricity.

**Compliant:**
> WARNING: Risk of electric shock.
> Contact with energised terminals can cause death or serious injury.
> Disconnect and lock out all power sources before opening the enclosure.

### 4.3 Note structure

NOTE notices are informational. They do not use the hazard/consequence/avoidance structure.

```
NOTE: [Information that is helpful, supplementary, or clarifying.]
```

### 4.4 Placement rules

- Place notices **before** the step or action they apply to — not after
- Place a WARNING or DANGER at the top of the section if it applies to all steps in that section
- Do not stack more than two consecutive notices of the same level without intervening text
- Place a DANGER at the start of a procedure if any single step is life-critical

### 4.5 Notice length

- DANGER / WARNING: 3 sentences maximum (hazard + consequence + avoidance)
- CAUTION: 2 sentences maximum
- NOTE: 2 sentences maximum

If a safety topic requires more than this, write a dedicated safety subsection (e.g., "2.3 Electrical Safety") and cross-reference it in the notice.

---

## Section 5 — Tables and Lists

### 5.1 Table design

- Tables require an introductory sentence before them (MSTP rule)
- Tables have a maximum of three columns in standard sections; four columns only in appendices or specialised reference sections
- Column headers: title case, bold
- Table cells: sentence case, no trailing period
- Numeric values: right-aligned within cells; text values: left-aligned
- Zebra rows: alternate white and light blue (handled by `generate_manual.js` `dataTable()` function)
- Do not merge cells unless the merged cell is a genuine category header (e.g., a group label across a row)

### 5.2 Table captions

Tables in the body of the document do not require captions in this document type. The introductory sentence serves as the contextual label.

If the document type requires a List of Tables (consult the FACO for this requirement), add a label above each table: `Table N: [Description]`.

### 5.3 Bulleted lists

Use bulleted lists for:
- Non-sequential items (features, contents, attributes)
- Items where order does not matter
- Three or more items of the same category

Do not use bulleted lists for:
- Procedures (use numbered steps)
- Two-item lists (write as prose: "The kit includes a bracket and four M5 screws.")
- Items that have a natural sequence (use numbered steps instead)

### 5.4 Numbered lists

Use numbered lists only for:
- Procedures (sequential steps)
- Ranked or prioritised items

Do not mix bullets and numbers within the same list.

### 5.5 List items — language rules

- Begin each bullet with a capital letter
- Do not end bullets with a period unless the bullet is a full sentence (prefer short noun phrases or imperative clauses)
- All bullets in a list must be grammatically parallel (all noun phrases, or all verb phrases — do not mix)

---

## Section 6 — Terminology and Vocabulary

### 6.1 Approved terms — use these; reject alternatives

| Approved term | Reject |
|---------------|--------|
| connect | hook up, attach, link, wire up |
| disconnect | unplug, detach, unhook |
| press | push, hit, click (for physical buttons) |
| select | choose, pick, click (for menu items on a touch display) |
| enter | type, input, key in |
| verify | check, make sure, confirm (use sparingly — see Note) |
| install | mount, fit, put in |
| remove | take out, uninstall, take off |
| replace | swap, substitute, change |
| configure | set up, programme (for software settings) |
| display | shows, indicates (for screen content) |
| indicator | light, lamp, LED (use "LED" when the specific type is confirmed in the source) |
| enclosure | housing, case, box, cabinet |
| terminal | connector, port (for screw-type electrical connection points) |
| fault | error, failure, alarm (use "fault" for hardware failure states; "alarm" for process threshold breaches) |
| setpoint | set point, target value, desired value |
| procedure | process, method, steps (in the context of a numbered task sequence) |

> **Note on "verify" vs "confirm" vs "check":** These are near-synonyms in general English, but in STE "verify" is the approved word for confirming a measured or observed state. Use "verify" consistently. "Confirm" is reserved for user-input confirmation steps (e.g., "Confirm at the prompt").

### 6.2 Abbreviations and acronyms

- Define every abbreviation at first use: `Lock-out/tag-out (LOTO)`
- After first-use definition, use the abbreviation consistently — do not alternate between the full term and the abbreviation
- Do not define abbreviations in notices (WARNING, CAUTION, DANGER, NOTE) — spell out in full
- Common technical abbreviations that do not require definition: AC, DC, Hz, V, A, W, kg, mm, IP

### 6.3 Forbidden words and phrases

The following words and phrases are prohibited in all sections:

| Forbidden | Reason | Alternative |
|-----------|--------|-------------|
| simply / just / easily | Minimises difficulty — offensive to users who find the task hard | [omit] |
| obviously / clearly / naturally | Condescending | [omit or rewrite] |
| leverage (as a verb) | Business jargon | use, apply |
| utilise | Inflated synonym | use |
| in order to | Verbose | to |
| due to the fact that | Verbose | because |
| prior to | Formal synonym | before |
| subsequent to | Formal synonym | after |
| it should be noted that | Padding — if it is worth noting, state it directly | [state the point directly] |
| please | Unnecessary — procedures are instructions, not requests | [omit] |
| ensure | Overused — creates ambiguity about whether this is a step | verify, confirm |
| state-of-the-art | Marketing language | [describe the specific capability] |
| user-friendly | Marketing language | [describe the specific usability feature] |
| intuitive | Marketing language | [describe the specific design feature] |

### 6.4 Units and measurement terms

See Section 7 for numeric and unit formatting rules.

---

## Section 7 — Numbers, Units, and Symbols

### 7.1 Numerals vs words

- Use numerals for all measurements: `5 mm`, `2.5 Nm`, `100 V`
- Use numerals for steps: `5 seconds`, `3 times`
- Use numerals for all numbers 10 and above
- Use words for numbers one through nine when not a measurement: "three function keys", "two conductors"
- Never begin a sentence with a numeral — rewrite to place the numeral mid-sentence, or spell it out

### 7.2 Ranges

- Use an en dash (–) for numeric ranges: `100–240 V AC`
- State both units if the unit changes across the range: `–20 °C to +70 °C` (not `–20 to 70 °C`)
- Use "to" for non-numeric ranges: "from STANDBY to AUTO mode"

### 7.3 Tolerances

- Format: `value ± tolerance unit`: `4.00 mA ± 0.02 mA`
- Percentage tolerances: `50.0 ± 0.5 %`
- Do not use "approx.", "approximately", or "~" in specifications — if an approximate value must appear, write "approximately X" in full

### 7.4 Electrical units

| Quantity | Symbol | Usage example |
|----------|--------|---------------|
| Voltage | V | 100–240 V AC |
| Current | A, mA | 4–20 mA |
| Power | W, kW | ≤ 25 W |
| Frequency | Hz | 50/60 Hz |
| Resistance | Ω, kΩ | 120 Ω |
| Capacitance | µF, nF | 100 µF |

Use the correct SI prefix — do not write "milliamps" in a specification; write "mA".

### 7.5 Mechanical units

| Quantity | Symbol | Usage example |
|----------|--------|---------------|
| Length | mm, m | 200 mm × 150 mm × 80 mm |
| Mass | kg, g | 1.4 kg |
| Torque | Nm | 2.5 Nm |
| Pressure | bar, kPa | 6 bar |
| Temperature | °C | 0 °C to +50 °C |
| Force | N | — |

### 7.6 Spacing between value and unit

Always place a single space between the numeral and the unit symbol:

- Correct: `25 W`, `2.5 Nm`, `50 Hz`, `1.4 kg`
- Incorrect: `25W`, `2.5Nm`, `50Hz`, `1.4kg`

Exception: the degree symbol for angles attaches directly to the numeral: `90°`. The degree symbol for temperature attaches to the unit: `25 °C` (space before `°C`).

### 7.7 Special symbols in text

| Symbol | Correct usage | Incorrect |
|--------|---------------|-----------|
| × | Dimensions: `200 mm × 150 mm` | Do not use `x` (letter) for multiplication in dimensions |
| ≤ / ≥ | Limits: `≤ 25 W`, `≥ 80%` | Do not use `<=` or `>=` |
| – | En dash for ranges: `100–240 V` | Do not use hyphen `-` for ranges |
| — | Em dash for parenthetical breaks (use sparingly) | Do not use double hyphen `--` |
| ± | Tolerances: `±0.5%` | Do not use `+/-` |

---

## Quick Reference Card

### Before you write any sentence — ask:
1. Is this sentence ≤ 20 words (procedure) or ≤ 25 words (description)?
2. Does this sentence contain exactly one action (procedure steps)?
3. Is the verb imperative and active (procedure steps)?
4. Is the term approved (Section 6)?
5. Are numerals and units formatted correctly (Section 7)?

### Before you publish any notice — ask:
1. Is the hazard level correct (DANGER / WARNING / CAUTION / NOTE)?
2. Does the notice appear before the relevant step?
3. Does the notice follow the hazard + consequence + avoidance structure (not applicable to NOTE)?
4. Is the notice ≤ 3 sentences (2 for CAUTION and NOTE)?

### Abbreviation first-use checklist:
- Defined at first use in the body text (not in the notice)? ✓
- Used consistently after definition? ✓
- Spelled out in full in all notices? ✓

---

*This style guide is maintained by the TechDoc Orchestrator project. Raise any rule conflicts or gaps as a Jira issue tagged `twc-style-guide`.*
