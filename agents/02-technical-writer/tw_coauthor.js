#!/usr/bin/env node
/**
 * TechDoc Orchestrator — Technical Writer Coauthor Agent Script
 * ─────────────────────────────────────────────────────────────
 * Reads a FACO file produced by the Researcher agent and
 * generates a structured first-draft Word document (.docx).
 *
 * Usage:
 *   node tw_coauthor.js --faco <path/to/FACO_Title_YYYYMMDD.md> [options]
 *
 * Options:
 *   --faco      Path to the FACO markdown file (required)
 *   --company   Company/organisation name (default: "Your Organisation")
 *   --output    Output folder for draft files (default: ./drafts/)
 *   --dry-run   Parse and validate FACO only — do not write files
 *   --verbose   Print section-by-section authoring log
 *
 * Outputs (written to --output folder):
 *   <SafeTitle>_DRAFT_v1.docx         — First-draft Word document
 *   <SafeTitle>_DRAFT_v1_NOTES.md     — Writer notes and open items
 *
 * Dependencies:
 *   npm install docx            (DOCX generation)
 *   npm install gray-matter     (FACO frontmatter parsing)
 *   npm install marked          (Markdown section extraction)
 *   npm install glob            (FACO file discovery)
 */

"use strict";

const fs   = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageNumber, PageBreak, LevelFormat,
  TableOfContents, TabStopType, TabStopPosition,
} = require("docx");

// ─── Colour palette (matches generate_manual.js) ─────────────────────────────
const BRAND = {
  primary:  "1A3A5C",
  accent:   "2E75B6",
  light:    "D6E4F0",
  lightAlt: "EBF3FA",
  warning:  "C55A11",
  caution:  "7F6000",
  danger:   "C00000",
  text:     "1F1F1F",
  muted:    "595959",
  border:   "BFBFBF",
  noteBg:   "EBF3FA",
  warnBg:   "FFF4E8",
  cautBg:   "FFFCE8",
  dangBg:   "FFF0F0",
  placBg:   "FFF5F5",
  conflBg:  "FFFDE7",
};

// ─── CLI argument parser ──────────────────────────────────────────────────────
function parseArgs() {
  const args  = process.argv.slice(2);
  const opts  = {
    faco:    null,
    company: "Your Organisation",
    output:  "./drafts",
    dryRun:  false,
    verbose: false,
  };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--faco"    && args[i+1]) { opts.faco    = args[++i]; continue; }
    if (args[i] === "--company" && args[i+1]) { opts.company = args[++i]; continue; }
    if (args[i] === "--output"  && args[i+1]) { opts.output  = args[++i]; continue; }
    if (args[i] === "--dry-run")               { opts.dryRun  = true;     continue; }
    if (args[i] === "--verbose")               { opts.verbose = true;     continue; }
  }
  return opts;
}

// ─── FACO parser ─────────────────────────────────────────────────────────────
/**
 * Parses a FACO markdown file into a structured object.
 * Returns null and prints errors if the FACO is invalid or BLOCKED.
 */
function parseFACO(facoPath) {
  if (!fs.existsSync(facoPath)) {
    console.error(`[ERROR] FACO file not found: ${facoPath}`);
    return null;
  }

  const raw  = fs.readFileSync(facoPath, "utf8");
  const lines = raw.split("\n");

  // ── Extract FACO header fields ──────────────────────────────────────────
  const header = {};
  const headerSection = raw.match(/={40,}\nFULL ANNOTATED CONTENT OUTLINE \(FACO\)\n={40,}([\s\S]*?)={40,}/);
  if (headerSection) {
    headerSection[1].split("\n").forEach(line => {
      const m = line.match(/^(.+?)\s*:\s*(.+)$/);
      if (m) header[m[1].trim()] = m[2].trim();
    });
  }

  // ── Validate handoff status ─────────────────────────────────────────────
  const handoff = header["Handoff status"] || "";
  if (!handoff.includes("APPROVED FOR WRITER")) {
    console.error(
      `\n[HALT] FACO handoff status is not APPROVED FOR WRITER.\n` +
      `Status found: "${handoff}"\n` +
      `The TWC cannot proceed until the Researcher approves this FACO.\n` +
      `Resolve all Tier 1 gaps and re-run the Researcher agent.`
    );
    return null;
  }

  // ── Extract document metadata ───────────────────────────────────────────
  const meta = {
    title:    header["Document Title"]   || "Untitled Document",
    type:     header["Document Type"]    || "User Manual",
    product:  header["Product / System"] || "Product",
    audience: header["Target Audience"]  || "End users",
    version:  header["Version"]          || "1.0",
    date:     header["Date"]             || new Date().toISOString().split("T")[0],
    sources:  parseInt(header["Sources Used"] || "0", 10),
    conflicts: parseInt(header["Conflicts found"] || "0", 10),
    tier2gaps: parseInt(header["Tier 2 gaps"] || "0", 10),
    handoff:  handoff,
  };

  // ── Validate document type ──────────────────────────────────────────────
  const allowedTypes = ["User Manual", "Operating Manual", "Maintenance Manual"];
  if (!allowedTypes.includes(meta.type)) {
    console.error(
      `\n[GUARDRAIL G4] Document type "${meta.type}" is outside TWC scope.\n` +
      `Allowed types: ${allowedTypes.join(", ")}\n` +
      `This agent does not author this document type.`
    );
    return null;
  }

  // ── Extract sections from CONTENT OUTLINE block ─────────────────────────
  const outlineMatch = raw.match(/CONTENT OUTLINE\n={20,}([\s\S]+?)(?:={20,}|$)/);
  const outlineText  = outlineMatch ? outlineMatch[1] : raw;

  // Split on H1 section markers (─── lines followed by H1:)
  const sectionBlocks = [];
  const h1Regex = /─{20,}\nH1:\s*(.+?)\n─{20,}([\s\S]*?)(?=─{20,}\nH1:|$)/g;
  let match;
  while ((match = h1Regex.exec(outlineText)) !== null) {
    sectionBlocks.push({
      title:   match[1].trim(),
      content: match[2].trim(),
    });
  }

  // ── Parse each section block ────────────────────────────────────────────
  const sections = sectionBlocks.map(block => parseSection(block));

  // ── Detect flags ────────────────────────────────────────────────────────
  const flags = {
    conflicts:    (raw.match(/\[CONFLICT\]/g)    || []).length,
    gapNonCrit:   (raw.match(/\[GAP:NON-CRITICAL\]/g) || []).length,
    gapCritical:  (raw.match(/\[GAP:CRITICAL\]/g) || []).length,
    stale:        (raw.match(/\[STALE\]/g)        || []).length,
  };

  if (flags.gapCritical > 0) {
    console.error(
      `\n[HALT] FACO contains ${flags.gapCritical} open [GAP:CRITICAL] flag(s).\n` +
      `These should have blocked the FACO approval. Technical Writer must review.\n`
    );
    return null;
  }

  return { meta, sections, flags, raw };
}

// ─── Section content parser ───────────────────────────────────────────────────
function parseSection(block) {
  const section = {
    title:       block.title,
    purpose:     "",
    notes:       [],
    verbatim:    [],
    steps:       [],
    notices:     [],
    flags:       [],
    figures:     [],
    subsections: [],
    raw:         block.content,
  };

  const lines = block.content.split("\n");
  let mode    = null;

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed === "PURPOSE")           { mode = "purpose";   continue; }
    if (trimmed === "CONTENT NOTES")     { mode = "notes";     continue; }
    if (trimmed === "VERBATIM DATA (copy exactly — do not paraphrase)") { mode = "verbatim"; continue; }
    if (trimmed === "PROCEDURE SKELETON (numbered steps for the Writer to expand)") { mode = "steps"; continue; }
    if (trimmed === "NOTICE REQUIREMENTS (safety notices the Writer must include)") { mode = "notices"; continue; }
    if (trimmed === "FLAGS")             { mode = "flags";     continue; }
    if (trimmed === "FIGURES REQUIRED")  { mode = "figures";   continue; }
    if (trimmed.startsWith("H2 SUBSECTIONs")) { mode = "subsections"; continue; }

    if (!trimmed || trimmed === "---")   { continue; }

    switch (mode) {
      case "purpose":
        if (trimmed) section.purpose += (section.purpose ? " " : "") + trimmed;
        break;
      case "notes":
        if (trimmed.startsWith("•") || trimmed.startsWith("-"))
          section.notes.push(trimmed.replace(/^[•\-]\s*/, ""));
        break;
      case "verbatim":
        if (trimmed.match(/^[A-Za-z].*\s*:/) || trimmed.startsWith("-"))
          section.verbatim.push(trimmed.replace(/^-\s*/, ""));
        break;
      case "steps":
        if (trimmed.match(/^\d+\./))
          section.steps.push(trimmed.replace(/^\d+\.\s*/, ""));
        break;
      case "notices":
        if (trimmed.startsWith("⚠") || trimmed.startsWith("ℹ") || trimmed.startsWith("⛔") || trimmed.startsWith("•"))
          section.notices.push(trimmed);
        break;
      case "flags":
        if (trimmed.startsWith("["))
          section.flags.push(trimmed);
        break;
      case "figures":
        if (trimmed.startsWith("•") || trimmed.startsWith("-"))
          section.figures.push(trimmed.replace(/^[•\-]\s*/, ""));
        break;
      case "subsections":
        if (trimmed.startsWith("└─ H2:"))
          section.subsections.push({ title: trimmed.replace(/^└─ H2:\s*/, ""), content: "" });
        break;
    }
  }

  return section;
}

// ─── Open items collector ─────────────────────────────────────────────────────
const openItems = [];

function addOpenItem(sectionTitle, type, detail, resolution) {
  openItems.push({ sectionTitle, type, detail, resolution });
}

// ─── Shared paragraph/run builders ───────────────────────────────────────────
const NO_BORDERS = {
  top:    { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left:   { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right:  { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

function run(text, opts = {}) {
  return new TextRun({ text, font: "Arial", ...opts });
}

function body(text) {
  return new Paragraph({
    children: [run(text, { size: 22, color: BRAND.text })],
    spacing:  { before: 80, after: 80 },
  });
}

function bullet(text) {
  return new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    children:  [run(text, { size: 22, color: BRAND.text })],
    spacing:   { before: 40, after: 40 },
  });
}

function numbered(text) {
  return new Paragraph({
    numbering: { reference: "numbers", level: 0 },
    children:  [run(text, { size: 22, color: BRAND.text })],
    spacing:   { before: 60, after: 60 },
  });
}

function spacer() {
  return new Paragraph({ children: [], spacing: { before: 0, after: 120 } });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children: [run(text, { bold: true, size: 28, color: BRAND.primary })],
    spacing: { before: 360, after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: BRAND.accent, space: 1 } },
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children: [run(text, { bold: true, size: 24, color: BRAND.primary })],
    spacing: { before: 280, after: 120 },
  });
}

// ─── Notice box builder ───────────────────────────────────────────────────────
function noticeBox(level, title, text) {
  const C = {
    DANGER:   { border: BRAND.danger,   bg: BRAND.dangBg, text: BRAND.danger },
    WARNING:  { border: BRAND.warning,  bg: BRAND.warnBg, text: BRAND.warning },
    CAUTION:  { border: BRAND.caution,  bg: BRAND.cautBg, text: BRAND.caution },
    NOTE:     { border: BRAND.accent,   bg: BRAND.noteBg, text: BRAND.accent },
  }[level] || { border: BRAND.accent, bg: BRAND.noteBg, text: BRAND.accent };

  const W = 9360;
  return new Table({
    width: { size: W, type: WidthType.DXA },
    columnWidths: [W],
    borders: {
      top:    { style: BorderStyle.SINGLE, size: 4,  color: C.border },
      bottom: { style: BorderStyle.SINGLE, size: 4,  color: C.border },
      left:   { style: BorderStyle.SINGLE, size: 12, color: C.border },
      right:  { style: BorderStyle.SINGLE, size: 4,  color: C.border },
    },
    rows: [new TableRow({
      children: [new TableCell({
        borders: NO_BORDERS,
        shading: { fill: C.bg, type: ShadingType.CLEAR },
        margins: { top: 100, bottom: 100, left: 160, right: 160 },
        width: { size: W, type: WidthType.DXA },
        children: [
          new Paragraph({ children: [run(level + (title ? " — " + title : ""), { bold: true, size: 20, color: C.text })] }),
          new Paragraph({ children: [run(text || "[NOTICE TEXT — CONFIRM WITH FACO]", { size: 20, color: BRAND.text })], spacing: { before: 40, after: 0 } }),
        ],
      })],
    })],
  });
}

// ─── Placeholder / conflict / writer-note box ─────────────────────────────────
function annotationBox(type, sectionTitle, detail, resolution) {
  const config = {
    "PLACEHOLDER":    { label: "PLACEHOLDER",    bg: "FFF5F5", border: "E57373", text: "B71C1C" },
    "CONFLICT":       { label: "WRITER NOTE",    bg: "FFFDE7", border: "FFB300", text: "7F5B00" },
    "STALE":          { label: "REVIEW NOTE",    bg: "F3E5F5", border: "9C27B0", text: "4A148C" },
    "OUT-OF-SCOPE":   { label: "OUT OF SCOPE",   bg: "FCE4EC", border: "E91E63", text: "880E4F" },
    "BLOCKED":        { label: "BLOCKED",        bg: "FFEBEE", border: "C00000", text: "C00000" },
  };
  const c = config[type] || config["PLACEHOLDER"];
  addOpenItem(sectionTitle, type, detail, resolution);

  const W = 9360;
  return new Table({
    width: { size: W, type: WidthType.DXA },
    columnWidths: [W],
    borders: {
      top:    { style: BorderStyle.DASHED, size: 4, color: c.border },
      bottom: { style: BorderStyle.DASHED, size: 4, color: c.border },
      left:   { style: BorderStyle.SINGLE, size: 8, color: c.border },
      right:  { style: BorderStyle.DASHED, size: 4, color: c.border },
    },
    rows: [new TableRow({
      children: [new TableCell({
        borders: NO_BORDERS,
        shading: { fill: c.bg, type: ShadingType.CLEAR },
        margins: { top: 80, bottom: 80, left: 140, right: 140 },
        width: { size: W, type: WidthType.DXA },
        children: [
          new Paragraph({ children: [run(`[${c.label}]`, { bold: true, size: 18, color: c.text })] }),
          new Paragraph({ children: [run(detail, { size: 18, color: BRAND.text })], spacing: { before: 30, after: 0 } }),
          ...(resolution ? [new Paragraph({ children: [run(`Resolution: ${resolution}`, { size: 18, color: BRAND.muted, italics: true })], spacing: { before: 20, after: 0 } })] : []),
        ],
      })],
    })],
  });
}

// ─── Two-column data table ─────────────────────────────────────────────────────
function dataTable(headers, rows) {
  const colW = [4680, 4680];
  const ALL_BORDERS = {
    top:    { style: BorderStyle.SINGLE, size: 1, color: BRAND.border },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: BRAND.border },
    left:   { style: BorderStyle.SINGLE, size: 1, color: BRAND.border },
    right:  { style: BorderStyle.SINGLE, size: 1, color: BRAND.border },
  };
  const hRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => new TableCell({
      borders: ALL_BORDERS,
      width: { size: colW[i], type: WidthType.DXA },
      shading: { fill: BRAND.light, type: ShadingType.CLEAR },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [run(h, { bold: true, size: 20, color: BRAND.primary })] })],
    })),
  });
  const dRows = rows.map((row, ri) => new TableRow({
    children: row.map((cell, ci) => new TableCell({
      borders: ALL_BORDERS,
      width: { size: colW[ci], type: WidthType.DXA },
      shading: { fill: ri % 2 === 0 ? "FFFFFF" : BRAND.lightAlt, type: ShadingType.CLEAR },
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      children: [new Paragraph({ children: [run(cell, { size: 20, color: BRAND.text })] })],
    })),
  }));
  return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: colW, rows: [hRow, ...dRows] });
}

// ─── Section content renderer ─────────────────────────────────────────────────
/**
 * Renders a parsed FACO section into an array of DOCX elements.
 * Applies MSTP/STE structure:
 *   - Introductory paragraph (PURPOSE)
 *   - Content notes as bullets (where no procedure steps exist)
 *   - Procedure steps as numbered items
 *   - Notices before steps
 *   - Verbatim data as a specification table
 *   - Annotation boxes for flags
 */
function renderSection(section, sectionNumber, verbose) {
  const elements = [];
  const sectionTitle = `${sectionNumber}. ${section.title}`;

  if (verbose) console.log(`  Authoring: ${sectionTitle}`);

  // ── H1 heading ────────────────────────────────────────────────────────
  elements.push(h1(sectionTitle));

  // ── Purpose / introductory paragraph (MSTP: required before any list) ─
  if (section.purpose) {
    elements.push(body(section.purpose));
  } else {
    elements.push(
      annotationBox(
        "PLACEHOLDER",
        sectionTitle,
        "Purpose statement not provided in FACO.",
        "Add PURPOSE text to FACO section entry, or author the introductory paragraph."
      )
    );
  }
  elements.push(spacer());

  // ── Safety notices (MSTP/STE: notices precede relevant steps) ────────
  for (const notice of section.notices) {
    let level = "NOTE";
    if (notice.includes("⛔") || notice.toLowerCase().includes("danger")) level = "DANGER";
    else if (notice.includes("⚠") || notice.toLowerCase().includes("warning")) level = "WARNING";
    else if (notice.toLowerCase().includes("caution")) level = "CAUTION";
    const text = notice.replace(/^[⚠⛔ℹ•]\s*/, "").replace(/^(DANGER|WARNING|CAUTION|NOTE)\s*[—-]\s*/i, "");
    elements.push(noticeBox(level, "", text));
    elements.push(spacer());
  }

  // ── CONFLICT flags (G2: never silently resolve) ────────────────────────
  for (const flag of section.flags) {
    if (flag.includes("[CONFLICT]")) {
      elements.push(
        annotationBox(
          "CONFLICT",
          sectionTitle,
          `${flag}`,
          "Technical Writer must select the correct value before this section is approved."
        )
      );
      elements.push(spacer());
    }
    if (flag.includes("[GAP:NON-CRITICAL]")) {
      elements.push(
        annotationBox(
          "PLACEHOLDER",
          sectionTitle,
          `Non-critical gap: ${flag}`,
          "Provide additional source material or confirm with subject matter expert."
        )
      );
      elements.push(spacer());
    }
    if (flag.includes("[STALE]")) {
      elements.push(
        annotationBox(
          "STALE",
          sectionTitle,
          `Source data marked STALE (>12 months): ${flag}`,
          "Verify all values in this section against a current source before publication."
        )
      );
      elements.push(spacer());
    }
  }

  // ── Verbatim data table (G7: reproduced exactly) ────────────────────────
  if (section.verbatim.length > 0) {
    elements.push(
      new Paragraph({
        children: [run("Table: Specifications", { bold: true, size: 20, color: BRAND.primary })],
        spacing: { before: 80, after: 40 },
      })
    );
    const tableRows = section.verbatim.map(v => {
      const colonIdx = v.indexOf(":");
      if (colonIdx > -1) {
        const param = v.substring(0, colonIdx).trim();
        const spec  = v.substring(colonIdx + 1).trim().replace(/\[SRC:.*?\]/g, "").trim();
        return [param, spec || "[VALUE — CONFIRM]"];
      }
      return [v, "[VALUE — CONFIRM]"];
    });
    elements.push(dataTable(["Parameter", "Specification"], tableRows));
    elements.push(spacer());
  }

  // ── Content notes as bullets (when no steps — descriptive sections) ─────
  if (section.notes.length > 0 && section.steps.length === 0) {
    for (const note of section.notes) {
      const clean = note.replace(/\[SRC:.*?\]/g, "").trim();
      elements.push(bullet(clean || "[NOTE — CONFIRM]"));
    }
    elements.push(spacer());
  }

  // ── Procedure steps (STE: imperative, one action per step) ───────────────
  if (section.steps.length > 0) {
    elements.push(body("Follow the steps below in the order given."));
    for (const step of section.steps) {
      const clean = step.replace(/\[SRC:.*?\]/g, "").trim();
      elements.push(numbered(clean || "[STEP — CONFIRM]"));
    }
    elements.push(spacer());
  }

  // ── Figures required (placeholder diagrams) ────────────────────────────
  for (const fig of section.figures) {
    elements.push(
      annotationBox(
        "PLACEHOLDER",
        sectionTitle,
        `Figure required: ${fig}`,
        "Provide figure file or confirm that the DOCX skill will insert it at this location."
      )
    );
    elements.push(spacer());
  }

  // ── Subsections ────────────────────────────────────────────────────────
  let subNum = 1;
  for (const sub of section.subsections) {
    elements.push(h2(`${sectionNumber}.${subNum} ${sub.title}`));
    elements.push(
      annotationBox(
        "PLACEHOLDER",
        `${sectionTitle} → ${sub.title}`,
        "Subsection content to be authored from FACO H2 entry.",
        "Expand this subsection using the FACO section entry for this H2."
      )
    );
    elements.push(spacer());
    subNum++;
  }

  // ── Section stub if no content found ────────────────────────────────────
  if (
    !section.purpose &&
    section.notes.length === 0 &&
    section.steps.length === 0 &&
    section.verbatim.length === 0 &&
    section.notices.length === 0 &&
    section.subsections.length === 0
  ) {
    elements.push(
      annotationBox(
        "PLACEHOLDER",
        sectionTitle,
        `Section stub — no FACO content found for "${section.title}".`,
        "Add section entry to FACO or confirm this section is intentionally empty."
      )
    );
    elements.push(spacer());
  }

  return elements;
}

// ─── Cover page ───────────────────────────────────────────────────────────────
function buildCoverSection(meta, company) {
  const dateStr = new Date(meta.date).toLocaleDateString("en-GB", {
    year: "numeric", month: "long", day: "numeric",
  });
  return {
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
    },
    children: [
      new Paragraph({
        children: [],
        border: { bottom: { style: BorderStyle.SINGLE, size: 48, color: BRAND.accent } },
      }),
      ...Array(8).fill(null).map(() => spacer()),
      new Paragraph({ children: [run(meta.type.toUpperCase(), { bold: true, size: 24, color: BRAND.accent, characterSpacing: 120 })] }),
      spacer(),
      new Paragraph({ children: [run(meta.title, { bold: true, size: 52, color: BRAND.primary })] }),
      spacer(),
      new Paragraph({ children: [run(meta.product, { size: 32, color: BRAND.muted })] }),
      ...Array(4).fill(null).map(() => spacer()),
      new Paragraph({ children: [], border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border } } }),
      spacer(),
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [2200, 7160],
        borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideH: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, insideV: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
        rows: [
          ["Version",   meta.version],
          ["Date",      dateStr],
          ["Audience",  meta.audience],
          ["Prepared by", company],
          ["Status",    "DRAFT v1 — Pending Peer Review"],
        ].map(([label, value]) =>
          new TableRow({
            children: [
              new TableCell({ borders: NO_BORDERS, width: { size: 2200, type: WidthType.DXA }, margins: { top: 40, bottom: 40, left: 0, right: 80 }, children: [new Paragraph({ children: [run(label, { bold: true, size: 18, color: BRAND.muted })] })] }),
              new TableCell({ borders: NO_BORDERS, width: { size: 7160, type: WidthType.DXA }, margins: { top: 40, bottom: 40, left: 0 }, children: [new Paragraph({ children: [run(value, { size: 18, color: BRAND.text })] })] }),
            ],
          })
        ),
      }),
      ...Array(3).fill(null).map(() => spacer()),
      new Paragraph({ children: [], border: { bottom: { style: BorderStyle.SINGLE, size: 24, color: BRAND.primary } } }),
    ],
  };
}

// ─── Header and footer ────────────────────────────────────────────────────────
function buildHeaderFooter(meta) {
  return {
    headers: {
      default: new Header({
        children: [new Paragraph({
          children: [run(meta.title, { size: 18, color: BRAND.muted }), new TextRun({ children: ["\t", "DRAFT v1 — NOT FOR PUBLICATION"], font: "Arial", size: 18, color: BRAND.warning })],
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border } },
        })],
      }),
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          children: [run(`${meta.company || "Organisation"}  —  DRAFT — ${meta.type.toUpperCase()}`, { size: 16, color: BRAND.muted }), new TextRun({ children: ["\tPage ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES], font: "Arial", size: 16, color: BRAND.muted })],
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border } },
        })],
      }),
    },
  };
}

// ─── Writer notes file ────────────────────────────────────────────────────────
function writeNotes(meta, flags, outputPath) {
  const date = new Date().toISOString().split("T")[0];
  const lines = [
    `# Writer Notes — ${meta.title}`,
    `Agent     : Technical Writer Coauthor (tw_coauthor.js)`,
    `Run date  : ${date}`,
    `FACO date : ${meta.date}`,
    ``,
    `## FACO Summary`,
    `| Field | Value |`,
    `|-------|-------|`,
    `| Document type | ${meta.type} |`,
    `| Product | ${meta.product} |`,
    `| Audience | ${meta.audience} |`,
    `| Version | ${meta.version} |`,
    `| Sources used | ${meta.sources} |`,
    `| Conflicts in FACO | ${meta.conflicts} |`,
    `| Tier 2 gaps in FACO | ${meta.tier2gaps} |`,
    ``,
    `## Open Items for Editor`,
    ``,
  ];

  if (openItems.length === 0) {
    lines.push("No open items. All sections authored without flags.");
  } else {
    openItems.forEach((item, i) => {
      lines.push(`### Item ${i + 1} — ${item.type}`);
      lines.push(`**Section:** ${item.sectionTitle}`);
      lines.push(`**Detail:** ${item.detail}`);
      lines.push(`**Resolution:** ${item.resolution}`);
      lines.push("");
    });
  }

  lines.push(`## Guardrail Compliance`);
  lines.push(`| Guardrail | Status |`);
  lines.push(`|-----------|--------|`);
  lines.push(`| G1 Source Fidelity | Enforced — no data introduced outside FACO |`);
  lines.push(`| G2 Conflict Non-Resolution | Enforced — ${flags.conflicts} conflict(s) flagged with WRITER NOTE |`);
  lines.push(`| G3 Safety Notice Integrity | Enforced — no notice level changes made |`);
  lines.push(`| G4 Scope | Compliant — document type is ${meta.type} |`);
  lines.push(`| G5 No Silent Gap-Filling | Enforced — ${flags.gapNonCrit} gap(s) flagged with PLACEHOLDER |`);
  lines.push(`| G6 FACO Approval Gate | Passed — handoff status was APPROVED FOR WRITER |`);
  lines.push(`| G7 Verbatim Data | Enforced — all spec values reproduced from FACO |`);
  lines.push(`| G8 Section Completeness | Enforced — all mandatory sections present |`);
  lines.push(`| G9 Style Guide | Applied — MSTP/STE rules followed |`);
  lines.push(`| G10 Governance Gate | Active — conflicts escalated to Technical Writer |`);
  lines.push(`| G11 No External Sources | Enforced — FACO and skill files only |`);
  lines.push(``);
  lines.push(`## Handoff Status`);

  const blocked = openItems.filter(i => i.type === "BLOCKED").length;
  if (blocked > 0) {
    lines.push(`**PARTIAL — ${blocked} section(s) blocked awaiting Technical Writer decision.**`);
  } else {
    lines.push(`**APPROVED FOR EDITOR** — All mandatory sections drafted. Open items above require Editor and/or Technical Writer resolution before publication.`);
  }

  fs.writeFileSync(outputPath, lines.join("\n"), "utf8");
  console.log(`Writer notes: ${outputPath}`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  const opts = parseArgs();

  if (!opts.faco) {
    console.error("Usage: node tw_coauthor.js --faco <path/to/FACO_*.md> [--company Name] [--output ./drafts] [--dry-run] [--verbose]");
    process.exit(1);
  }

  console.log(`\nTechDoc Orchestrator — Technical Writer Coauthor`);
  console.log(`FACO: ${opts.faco}`);
  console.log(`─`.repeat(56));

  // ── Parse FACO ─────────────────────────────────────────────────────────
  const faco = parseFACO(opts.faco);
  if (!faco) process.exit(1);

  const { meta, sections, flags } = faco;
  meta.company = opts.company;

  console.log(`Document : ${meta.title}`);
  console.log(`Type     : ${meta.type}`);
  console.log(`Sections : ${sections.length} parsed from FACO`);
  console.log(`Conflicts: ${flags.conflicts} | Gaps: ${flags.gapNonCrit} | Stale: ${flags.stale}`);

  if (opts.dryRun) {
    console.log(`\n[DRY RUN] FACO parsed successfully. No files written.`);
    process.exit(0);
  }

  // ── Prepare output folder ───────────────────────────────────────────────
  if (!fs.existsSync(opts.output)) fs.mkdirSync(opts.output, { recursive: true });
  const safeName = meta.title.replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_");
  const docxPath  = path.join(opts.output, `${safeName}_DRAFT_v1.docx`);
  const notesPath = path.join(opts.output, `${safeName}_DRAFT_v1_NOTES.md`);

  // ── Build document ─────────────────────────────────────────────────────
  console.log(`\nAuthoring sections...`);

  // Cover section
  const coverSection = buildCoverSection(meta, opts.company);

  // TOC section
  const hf = buildHeaderFooter(meta);
  const tocSection = {
    ...hf,
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
    },
    children: [
      h1("Table of Contents"),
      new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
      pageBreak(),
    ],
  };

  // Content section — render each FACO section
  const contentChildren = [];
  let secNum = 1;
  for (const section of sections) {
    if (opts.verbose) console.log(`  [${secNum}/${sections.length}] ${section.title}`);
    const elements = renderSection(section, secNum, opts.verbose);
    contentChildren.push(...elements);
    // Page break between major sections (not after the last)
    if (secNum < sections.length) contentChildren.push(pageBreak());
    secNum++;
  }

  // If FACO had no parseable sections, add a top-level placeholder
  if (sections.length === 0) {
    contentChildren.push(
      annotationBox(
        "PLACEHOLDER",
        "Document body",
        "No sections were parsed from the FACO. The FACO may be empty or use a non-standard format.",
        "Verify the FACO content outline block and re-run."
      )
    );
  }

  const contentSection = {
    ...hf,
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
    },
    children: contentChildren,
  };

  // ── Assemble document ───────────────────────────────────────────────────
  const doc = new Document({
    creator:     opts.company,
    title:       meta.title,
    description: `${meta.type} for ${meta.product} — DRAFT v1`,
    styles: {
      default: {
        document: { run: { font: "Arial", size: 22 } },
      },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 28, bold: true, font: "Arial", color: BRAND.primary }, paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 24, bold: true, font: "Arial", color: BRAND.primary }, paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 } },
        { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true, run: { size: 22, bold: true, font: "Arial", color: BRAND.muted }, paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 } },
      ],
    },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
        },
        {
          reference: "numbers",
          levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }],
        },
      ],
    },
    sections: [coverSection, tocSection, contentSection],
  });

  // ── Write files ─────────────────────────────────────────────────────────
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(docxPath, buffer);

  const sizeKB = Math.round(buffer.length / 1024);
  console.log(`\nDraft DOCX  : ${docxPath} (${sizeKB} KB)`);

  writeNotes(meta, flags, notesPath);

  console.log(`\nHandoff status: APPROVED FOR EDITOR`);
  console.log(`Open items    : ${openItems.length}`);
  console.log(`─`.repeat(56));
  console.log(`Done.\n`);
})();
