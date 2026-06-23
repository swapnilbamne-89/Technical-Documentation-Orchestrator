# Brand Guidelines — Publisher Agent
**TechDoc Orchestrator | Brand asset registry and template mapping**
Version: 1.0

---

## How to use this document

This document is the single source of truth for every visual and brand decision the Publisher makes. It does not contain design opinions — it contains a registry of assets, exact values, and a mapping of which template applies to which output format.

**This file ships with placeholder values.** The organisation supplies its real brand assets (logo files, template files, exact hex codes, font files or licenses) and the Technical Writer updates the Asset Registry (§1) and Template Registry (§2) below before the first production run. Until real assets are supplied, the Publisher operates in **TechDoc Default Mode** (§7) and labels every output accordingly.

---

## §1 — Brand Asset Registry

### 1.1 Logo files

| Asset | Path | Format | Usage |
|-------|------|--------|-------|
| Primary logo (full colour) | `/assets/brand/logo_primary.svg` | SVG | Cover pages, PDF/DOCX header |
| Primary logo (full colour, PNG fallback) | `/assets/brand/logo_primary.png` | PNG, 600 DPI min | Formats that do not support SVG (XLSX, some ePub readers) |
| Monochrome logo (for dark backgrounds) | `/assets/brand/logo_mono_white.svg` | SVG | Cover page if cover background is a brand-colour fill |
| Favicon / small mark | `/assets/brand/mark_32px.png` | PNG, 32×32 | HTML output, browser tab icon |

**STATUS: NOT YET SUPPLIED.** Until these files exist at the paths above, the Publisher uses the TechDoc default placeholder mark (a neutral grey rectangle with "[LOGO]" text) and flags every cover page with `[BRAND ASSET PENDING]` in the Publication Record.

### 1.2 Colour palette

| Role | Hex code | Usage |
|------|----------|-------|
| Primary brand colour | `#______` | Headings, accents, cover page title text |
| Secondary brand colour | `#______` | Table headers, section dividers |
| Accent colour | `#______` | Links, callout borders (HTML/ePub) |
| Safety — Danger | `#C00000` | DANGER notices (fixed — do not override; see G4 in GUARDRAILS.md) |
| Safety — Warning | `#C55A11` | WARNING notices (fixed — do not override) |
| Safety — Caution | `#7F6000` | CAUTION notices (fixed — do not override) |
| Safety — Note | `#2E75B6` | NOTE notices (fixed unless brand accent is specified) |
| Body text | `#______` | Default: `#1F1F1F` (near-black) unless brand specifies otherwise |
| Muted / secondary text | `#______` | Default: `#595959` |

**STATUS: NOT YET SUPPLIED.** Hex codes marked `#______` default to the TechDoc Default palette in §7.1 until populated.

> **Critical exception:** Safety notice colours (Danger/Warning/Caution) are **never** overridden by brand colours, even when supplied. See `GUARDRAILS.md` G4. A brand's "accent red" must not replace the regulatory DANGER red if they differ — the Publisher keeps safety colours at their fixed values regardless of brand palette.

### 1.3 Typography

| Role | Font family | Fallback | Usage |
|------|------------|----------|-------|
| Headings | `______` | Arial | H1, H2, H3 |
| Body text | `______` | Arial | Paragraphs, list items, table cells |
| Monospace (if used) | `______` | Courier New | Part numbers, code-like values (rare in these document types) |

**STATUS: NOT YET SUPPLIED.** Fonts default to Arial (TechDoc Default) until populated. If a brand font is supplied but unavailable in a given output format's rendering engine (e.g., an ePub reader that doesn't embed the font), the Publisher uses the documented fallback and notes this in the pre-flight report — this is not a failure, but it must be logged.

### 1.4 Cover page layout

| Element | Specification |
|---------|---------------|
| Logo placement | Top-left, 1 inch margin from page edge |
| Logo size | Maximum 2 inches wide, proportional height |
| Title block position | Lower third of cover page |
| Background | White / brand-colour fill — `[SPECIFY]` |
| Cover image (ePub only) | `/assets/brand/cover_template.png` — `[SPECIFY DIMENSIONS]` |

**STATUS: NOT YET SUPPLIED.** Defaults to the TechDoc Default cover layout in §7.2.

---

## §2 — Template Registry

The Technical Writer supplies full template files per format. The Publisher does not improvise layout — it fills the supplied template with content from the Editor-approved draft.

| Format | Template file | Path | Status |
|--------|---------------|------|--------|
| PDF | Branded DOCX template (converted to PDF at export) | `/assets/templates/manual_template.docx` | NOT YET SUPPLIED |
| HTML | HTML/CSS template package | `/assets/templates/html/` (index.html, styles.css, nav.js) | NOT YET SUPPLIED |
| ePub | ePub CSS template | `/assets/templates/epub_styles.css` | NOT YET SUPPLIED |
| DOCX (final) | Branded DOCX template (same as PDF source) | `/assets/templates/manual_template.docx` | NOT YET SUPPLIED |
| XLSX | Branded XLSX template (header/footer styling, logo cell) | `/assets/templates/data_extract_template.xlsx` | NOT YET SUPPLIED |

### 2.1 Template fill mapping

Every template must define named insertion points. The Publisher maps Editor-approved draft content to these points — it does not invent new layout structures.

```
{{DOCUMENT_TITLE}}        ← from FACO/draft header
{{DOCUMENT_TYPE}}         ← User Manual | Operating Manual | Maintenance Manual
{{PRODUCT_NAME}}          ← from FACO/draft header
{{VERSION}}               ← release version, set by Publisher at Step 5a
{{RELEASE_DATE}}          ← today's date, set by Publisher at Step 5a
{{COMPANY_NAME}}          ← from BRAND_GUIDELINES.md §3
{{LOGO}}                  ← from §1.1 asset registry
{{TOC}}                   ← auto-generated from draft heading structure
{{BODY_CONTENT}}          ← full Editor-approved section content, in order
{{REVISION_HISTORY_TABLE}}← populated by Publisher at Step 5a
{{FOOTER_CLASSIFICATION}} ← from BRAND_GUIDELINES.md §4
```

If a supplied template does not define one or more of these insertion points, halt and request a corrected template — do not improvise a substitute location.

---

## §3 — Company Identity

| Field | Value |
|-------|-------|
| Legal company name | `[SPECIFY — e.g. "Acme Engineering Ltd"]` |
| Short name (footer use) | `[SPECIFY]` |
| Registered address | `[SPECIFY — appears in regulatory appendices if required]` |
| Support contact (phone) | `[SPECIFY]` |
| Support contact (email) | `[SPECIFY]` |
| Support portal URL | `[SPECIFY]` |
| Document control system reference | `[SPECIFY — e.g. internal DMS document ID prefix]` |

**STATUS: NOT YET SUPPLIED.** Until populated, the Publisher uses `[COMPANY NAME — CONFIRM]` placeholders in every location these fields would appear, and flags this in the pre-flight report as a publication-blocking item (this is the one placeholder type that DOES block — see `GUARDRAILS.md` G5).

---

## §4 — Classification and Distribution

| Field | Value | Applies to |
|-------|-------|-----------|
| Default classification | `[SPECIFY — e.g. "CONFIDENTIAL", "INTERNAL USE ONLY", "PUBLIC"]` | Footer, all formats |
| Distribution statement (if required) | `[SPECIFY — e.g. "For authorised personnel only"]` | Footer or cover page |
| Export control statement (if applicable) | `[SPECIFY]` | Cover page or Appendix B (Regulatory) |

**STATUS: NOT YET SUPPLIED.** Defaults to "CONFIDENTIAL" (TechDoc Default, matching the base DOCX skill behaviour) until specified otherwise.

---

## §5 — Format-Specific Brand Application

### 5.1 PDF

- Apply the DOCX template (§2) and export to PDF
- Embed all fonts (no font substitution in the final PDF)
- Set PDF document properties: Title = document title, Author = company name (§3), Subject = document type
- Apply PDF/A archival standard only if `[SPECIFY: archival policy yes/no]` in §6

### 5.2 HTML

- Apply the HTML/CSS template (§2)
- Logo appears in the page header on every screen, linked to `[SPECIFY: company homepage or support portal URL]`
- Navigation sidebar uses the document's heading structure (H1/H2) as the nav tree
- Apply responsive breakpoints per the supplied CSS — do not introduce new breakpoints
- Package as a single ZIP if multi-file, or single self-contained HTML if the template supports inlining

### 5.3 ePub

- Apply the ePub CSS template (§2)
- Cover image per §1.4
- Reflowable text only — do not lock font size or fixed positioning
- Validate against epubcheck before signing off pre-flight (§4.3 of SKILL.md)

### 5.4 DOCX (final, clean)

- Apply the same branded DOCX template used for PDF (§2)
- Remove ALL draft-stage artifacts: watermarks, WRITER NOTE boxes, PLACEHOLDER boxes, tracked changes, comments
- Insert the completed Revision History table (Publisher populates this — see SKILL.md Step 5a)
- Document protection: `[SPECIFY: read-only recommended / no protection / password-protected]`

### 5.5 XLSX

- Apply the branded XLSX template (§2) — logo in the top-left cell merge of each sheet, company colours on header rows
- Extract only structured tabular content: Specifications, Parts Register, Alarm Response Matrix, Maintenance Schedule, Calibration Record values
- One sheet per table type; sheet names use the section title (e.g., "Specifications", "Parts Register")
- Do not extract narrative/procedural text into XLSX — this format is for structured data only

---

## §6 — Archival and Compliance Policy

| Policy | Value |
|--------|-------|
| PDF/A required? | `[SPECIFY: Yes/No]` |
| Document retention period | `[SPECIFY]` |
| Accessibility standard (e.g. WCAG 2.1 AA for HTML) | `[SPECIFY]` |
| Long-term archival format of record | `[SPECIFY — typically PDF/A or DOCX]` |

**STATUS: NOT YET SUPPLIED.** No archival policy is enforced by default; this section must be completed by the Technical Writer or document control owner before formats requiring compliance (e.g., regulated industries) are published.

---

## §7 — TechDoc Default Mode

This section defines the fallback behaviour when brand assets in §1–§6 have not yet been supplied. TechDoc Default Mode allows the Publisher to function and produce usable output during development and testing, while clearly marking output as non-final branding.

### 7.1 Default colour palette

| Role | Hex code |
|------|----------|
| Primary | `#1A3A5C` (deep navy) |
| Secondary / accent | `#2E75B6` (corporate blue) |
| Table header fill | `#D6E4F0` (light blue) |
| Zebra row fill | `#EBF3FA` |
| Danger | `#C00000` |
| Warning | `#C55A11` |
| Caution | `#7F6000` |
| Note | `#2E75B6` |
| Body text | `#1F1F1F` |
| Muted text | `#595959` |
| Border | `#BFBFBF` |

### 7.2 Default cover layout

Matches the layout produced by `generate_manual.js` / `tw_coauthor.js`: top accent bar, document type label, title, product name, metadata table (version/date/audience/prepared-by/status), bottom accent bar. Logo placeholder reads `[LOGO]` in a bordered box, top-left.

### 7.3 Default typography

Arial throughout, matching the base DOCX skill output.

### 7.4 Marking TechDoc Default output

Every output produced in TechDoc Default Mode carries a small footer notation:

```
Styled with TechDoc Default — organisation brand assets not yet applied
```

This notation is removed automatically once real brand assets are registered in §1–§6 and the Publisher re-runs with the updated `BRAND_GUIDELINES.md`.

---

## §8 — Asset Update Procedure

When the organisation supplies brand assets:

1. Place logo files at the paths specified in §1.1
2. Update all `#______` hex codes in §1.2 with confirmed brand colours (except safety colours — see the exception note in §1.2)
3. Update font family names in §1.3
4. Place template files at the paths specified in §2
5. Complete §3 (Company Identity) and §4 (Classification) fields
6. Complete §6 (Archival policy) if applicable to the organisation's industry
7. Change every `**STATUS: NOT YET SUPPLIED.**` line in this document to `**STATUS: ACTIVE — updated <date>.**`
8. Re-run the Publisher on a test document to confirm template fill and pre-flight checks pass with the new assets

The Publisher reads this file fresh on every run — no caching. Asset updates take effect immediately on the next publish.

---

*This document is version-controlled. Brand asset updates should be logged with the date and the name of the person who supplied/approved the update.*
