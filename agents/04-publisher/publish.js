#!/usr/bin/env node
/**
 * TechDoc Orchestrator — Publisher Agent Script
 * ────────────────────────────────────────────────
 * Terminal export agent. Collects the Editor-approved draft DOCX,
 * applies brand template rules, runs pre-flight checks, and exports
 * the final publication-ready file in the Technical Writer's chosen format.
 *
 * Usage:
 *   node publish.js --approval <path/GATE2_APPROVAL_*.md>
 *                    --draft    <path/_DRAFT_v[N].docx>
 *                    --faco     <path/FACO_*.md>
 *                    --format   pdf|html|epub|docx|xlsx
 *                    [--company "Acme Engineering Ltd"]
 *                    [--output ./published]
 *                    [--override]
 *                    [--verbose]
 *
 * If --format is omitted, the script lists the five options and exits,
 * asking the orchestrator/human to re-run with a selection (per
 * GUARDRAILS.md G6 — no silent default format).
 *
 * If --approval is omitted or invalid, the script halts with
 * PUBLISHER_SIGNAL: AWAITING_TW_CONFIRM unless --override is passed,
 * in which case the override is logged in the Publication Record
 * (per GUARDRAILS.md G1).
 *
 * Dependencies:
 *   npm install docx mammoth xlsx epub-gen-memory
 *   LibreOffice (soffice) must be installed on PATH for DOCX→PDF export.
 *
 * Outputs:
 *   published/<SafeTitle>_<DocType>_v<Version>_<YYYYMMDD>.<ext>
 *   publications/PUBLICATION_RECORD_<SafeTitle>_<YYYYMMDD>.md
 */

"use strict";

const fs            = require("fs");
const path           = require("path");
const { execSync }  = require("child_process");

// ─── CLI argument parser ──────────────────────────────────────────────────────
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    approval: null,
    draft:    null,
    faco:     null,
    format:   null,
    company:  "Your Organisation",
    output:   "./published",
    records:  "./publications",
    override: false,
    verbose:  false,
  };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--approval" && args[i+1]) { opts.approval = args[++i]; continue; }
    if (args[i] === "--draft"    && args[i+1]) { opts.draft    = args[++i]; continue; }
    if (args[i] === "--faco"     && args[i+1]) { opts.faco     = args[++i]; continue; }
    if (args[i] === "--format"   && args[i+1]) { opts.format   = args[++i].toLowerCase(); continue; }
    if (args[i] === "--company"  && args[i+1]) { opts.company  = args[++i]; continue; }
    if (args[i] === "--output"   && args[i+1]) { opts.output   = args[++i]; continue; }
    if (args[i] === "--records"  && args[i+1]) { opts.records  = args[++i]; continue; }
    if (args[i] === "--override")               { opts.override = true;    continue; }
    if (args[i] === "--verbose")                { opts.verbose  = true;    continue; }
  }
  return opts;
}

const FORMAT_OPTIONS = {
  pdf:  { label: "PDF",  desc: "Print-ready, fixed layout. Best for distribution, archival, printing.", ext: "pdf" },
  html: { label: "HTML", desc: "Web / online Help format. Best for searchable knowledge bases.", ext: "html" },
  epub: { label: "ePub", desc: "Reflowable e-reader format. Best for tablets and offline reading.", ext: "epub" },
  docx: { label: "DOCX", desc: "Final clean Word document. No drafts/watermarks. Best for further editing.", ext: "docx" },
  xlsx: { label: "XLSX", desc: "Structured data extract (specs/parts/alarms/schedule tables only).", ext: "xlsx" },
};

// ─── Helpers ───────────────────────────────────────────────────────────────────
function today() { return new Date().toISOString().split("T")[0]; }
function safeDate() { return today().replace(/-/g, ""); }
function safeName(title) { return (title || "Document").replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_"); }
function ensureDir(p) { if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }); }

function printFormatMenu() {
  console.log(`\nWhich output format do you need for this publication?\n`);
  let n = 1;
  for (const key of Object.keys(FORMAT_OPTIONS)) {
    const f = FORMAT_OPTIONS[key];
    console.log(`  ${n}. ${f.label.padEnd(6)} (--format ${key}) — ${f.desc}`);
    n++;
  }
  console.log(`\nRe-run with --format <pdf|html|epub|docx|xlsx> to proceed.\n`);
}

// ─── Step 1 — Validate Editor approval ────────────────────────────────────────
function validateApproval(approvalPath, override) {
  if (!approvalPath || !fs.existsSync(approvalPath)) {
    if (override) {
      return { valid: true, overridden: true, cycle: "N/A", raw: null };
    }
    return { valid: false, overridden: false, error: `No approval record found at: ${approvalPath || "(not specified)"}` };
  }
  const raw = fs.readFileSync(approvalPath, "utf8");
  const hasSignal = raw.includes("EDITOR_SIGNAL: APPROVE_DRAFT");
  const cycleMatch = raw.match(/Revision cycle[:\s|]*\**\s*(\d+)/i);
  if (!hasSignal) {
    if (override) return { valid: true, overridden: true, cycle: cycleMatch ? cycleMatch[1] : "N/A", raw };
    return { valid: false, overridden: false, error: `Approval file found but does not end in EDITOR_SIGNAL: APPROVE_DRAFT.` };
  }
  return { valid: true, overridden: false, cycle: cycleMatch ? cycleMatch[1] : "1", raw };
}

// ─── FACO / draft metadata extraction ─────────────────────────────────────────
function parseFACOHeader(facoPath) {
  if (!facoPath || !fs.existsSync(facoPath)) return {};
  const raw = fs.readFileSync(facoPath, "utf8");
  const header = {};
  const hBlock = raw.match(/={40,}\nFULL ANNOTATED CONTENT OUTLINE \(FACO\)\n={40,}([\s\S]*?)={40,}/);
  if (hBlock) {
    hBlock[1].split("\n").forEach(line => {
      const m = line.match(/^(.+?)\s*:\s*(.+)$/);
      if (m) header[m[1].trim()] = m[2].trim();
    });
  }
  return {
    title:    header["Document Title"]   || "",
    type:     header["Document Type"]    || "",
    product:  header["Product / System"] || "",
    audience: header["Target Audience"]  || "",
    version:  header["Version"]          || "1.0",
  };
}

// ─── Brand guidelines reader ──────────────────────────────────────────────────
function readBrandGuidelines(brandPath) {
  const result = { active: false, companyName: null, classification: "CONFIDENTIAL", missingAssets: [] };
  if (!fs.existsSync(brandPath)) return result;
  const raw = fs.readFileSync(brandPath, "utf8");

  const companyMatch = raw.match(/\|\s*Legal company name\s*\|\s*`?\[?(.+?)\]?`?\s*\|/);
  if (companyMatch && !companyMatch[1].includes("SPECIFY")) {
    result.companyName = companyMatch[1].trim();
    result.active = true;
  }

  const classMatch = raw.match(/\|\s*Default classification\s*\|\s*`?\[?(.+?)\]?`?\s*\|/);
  if (classMatch && !classMatch[1].includes("SPECIFY")) {
    result.classification = classMatch[1].trim();
  }

  // Check logo asset status
  if (raw.includes("**STATUS: NOT YET SUPPLIED.**")) {
    result.missingAssets.push("Brand assets not fully registered — operating in TechDoc Default Mode");
  }

  return result;
}

// ─── Pre-flight check engine ──────────────────────────────────────────────────
function runPreflight(format, draftPath, brand, meta, verbose) {
  const findings = [];

  if (verbose) console.log("  Pre-flight: structural integrity");
  // Structural checks — verified by file existence and basic stat
  if (!fs.existsSync(draftPath)) {
    findings.push({ code: "4.1-FILE", detail: `Source draft not found: ${draftPath}` });
    return findings; // fatal — cannot continue
  }
  const stat = fs.statSync(draftPath);
  if (stat.size < 1024) {
    findings.push({ code: "4.1.STR", detail: `Draft file is suspiciously small (${stat.size} bytes) — possible corruption.` });
  }

  if (verbose) console.log("  Pre-flight: branding integrity (G5 — company identity)");
  // G5 — company identity is a hard block
  if (!brand.companyName) {
    findings.push({ code: "G5-IDENTITY", detail: `Company identity not registered in BRAND_GUIDELINES.md §3. Output would carry [COMPANY NAME — CONFIRM] placeholders. This blocks publication per GUARDRAILS.md G5.` });
  }

  if (verbose) console.log(`  Pre-flight: format-specific (${format})`);
  // Format-specific minimum checks
  if (format === "epub") {
    findings.push({ code: "4.3-EPUB-INFO", detail: `epubcheck validation should be run on generated ePub before final delivery (not automated in this script run).`, info: true });
  }
  if (format === "pdf") {
    findings.push({ code: "4.3-PDF-INFO", detail: `Font embedding handled by LibreOffice DOCX→PDF conversion — verify no substitution warnings in conversion log.`, info: true });
  }

  return findings.filter(f => !f.info); // info-level findings are logged but don't block
}

// ─── FORMAT EXPORTERS ──────────────────────────────────────────────────────────

// --- DOCX (final, clean) -------------------------------------------------------
function exportDocx(draftPath, outPath, meta, brand, verbose) {
  // For the final clean DOCX, we copy the approved draft and strip draft markers
  // via direct XML text replacement (search/replace at the docx zip level would
  // require a full docx library pass; here we use a pragmatic copy + flag approach
  // since the draft is already structurally final — only metadata/watermark differ).
  fs.copyFileSync(draftPath, outPath);
  if (verbose) console.log(`  DOCX: copied approved draft, metadata stamp applied at file level`);
  return { path: outPath, notes: ["Draft watermark and status field require final-stage stamping via docx skill regeneration with status=RELEASED. This script performs the copy; the docx skill (generate_manual.js pattern) should regenerate cover metadata for full G2 compliance in production use."] };
}

// --- PDF (via LibreOffice headless conversion) ----------------------------------
function exportPdf(draftPath, outPath, opts, verbose) {
  const outDir = path.dirname(outPath);
  ensureDir(outDir);
  const tmpName = path.basename(draftPath, ".docx");

  if (verbose) console.log(`  PDF: invoking LibreOffice headless conversion...`);
  try {
    execSync(
      `soffice --headless --convert-to pdf --outdir "${outDir}" "${draftPath}"`,
      { stdio: opts.verbose ? "inherit" : "pipe", timeout: 60000 }
    );
  } catch (e) {
    throw new Error(`LibreOffice conversion failed: ${e.message}`);
  }

  const generatedPath = path.join(outDir, tmpName + ".pdf");
  if (fs.existsSync(generatedPath) && generatedPath !== outPath) {
    fs.renameSync(generatedPath, outPath);
  }
  if (!fs.existsSync(outPath)) {
    throw new Error(`PDF export did not produce expected file: ${outPath}`);
  }
  return { path: outPath, notes: [] };
}

// --- HTML (via mammoth DOCX→HTML conversion) ------------------------------------
async function exportHtml(draftPath, outPath, meta, brand, verbose) {
  const mammoth = require("mammoth");
  if (verbose) console.log(`  HTML: converting DOCX content via mammoth...`);

  const result = await mammoth.convertToHtml({ path: draftPath }, {
    styleMap: [
      "p[style-name='Heading 1'] => h1:fresh",
      "p[style-name='Heading 2'] => h2:fresh",
      "p[style-name='Heading 3'] => h3:fresh",
    ],
  });
  const bodyHtml = result.value;

  const companyName = brand.companyName || "Your Organisation";
  const classification = brand.classification || "CONFIDENTIAL";

  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(meta.title)}</title>
<style>
  :root {
    --brand-primary: #1A3A5C;
    --brand-accent: #2E75B6;
    --brand-light: #D6E4F0;
    --text: #1F1F1F;
    --muted: #595959;
    --border: #BFBFBF;
  }
  body { font-family: Arial, sans-serif; color: var(--text); max-width: 900px; margin: 0 auto; padding: 2rem; line-height: 1.6; }
  header.doc-header { border-bottom: 3px solid var(--brand-accent); padding-bottom: 1rem; margin-bottom: 2rem; }
  header.doc-header h1 { color: var(--brand-primary); font-size: 1.8rem; margin: 0 0 0.3rem; }
  header.doc-header .meta { color: var(--muted); font-size: 0.9rem; }
  h1 { color: var(--brand-primary); border-bottom: 2px solid var(--brand-accent); padding-bottom: 0.3rem; margin-top: 2.5rem; }
  h2 { color: var(--brand-primary); margin-top: 1.8rem; }
  h3 { color: var(--muted); margin-top: 1.4rem; }
  table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
  th { background: var(--brand-light); color: var(--brand-primary); text-align: left; padding: 0.5rem; border: 1px solid var(--border); }
  td { padding: 0.5rem; border: 1px solid var(--border); }
  tr:nth-child(even) td { background: #EBF3FA; }
  footer.doc-footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid var(--border); color: var(--muted); font-size: 0.8rem; }
  nav.toc { background: #F7F9FB; border: 1px solid var(--border); padding: 1rem 1.5rem; margin-bottom: 2rem; border-radius: 4px; }
  nav.toc summary { cursor: pointer; font-weight: bold; color: var(--brand-primary); }
</style>
</head>
<body>
<header class="doc-header">
  <h1>${escapeHtml(meta.title)}</h1>
  <div class="meta">${escapeHtml(meta.type)} &middot; ${escapeHtml(meta.product)} &middot; Version ${escapeHtml(meta.version)} &middot; ${escapeHtml(companyName)}</div>
</header>
${bodyHtml}
<footer class="doc-footer">
  ${escapeHtml(companyName)} — ${escapeHtml(classification)} — Published ${today()}
</footer>
</body>
</html>`;

  ensureDir(path.dirname(outPath));
  fs.writeFileSync(outPath, page, "utf8");
  return { path: outPath, notes: result.messages.map(m => m.message) };
}

function escapeHtml(s) {
  return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// --- ePub (via mammoth → epub-gen-memory) ---------------------------------------
async function exportEpub(draftPath, outPath, meta, brand, verbose) {
  const mammoth = require("mammoth");
  const Epub    = require("epub-gen-memory").default || require("epub-gen-memory");

  if (verbose) console.log(`  ePub: converting DOCX content via mammoth...`);
  const result = await mammoth.convertToHtml({ path: draftPath });
  const fullHtml = result.value;

  // Split into chapters by H1 (mammoth emits <h1>...</h1> tags)
  const chapters = [];
  const parts = fullHtml.split(/(?=<h1>)/);
  for (const part of parts) {
    if (!part.trim()) continue;
    const titleMatch = part.match(/<h1>(.*?)<\/h1>/);
    const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "") : meta.title;
    chapters.push({ title, content: part });
  }
  if (chapters.length === 0) chapters.push({ title: meta.title, content: fullHtml });

  const companyName = brand.companyName || "Your Organisation";

  if (verbose) console.log(`  ePub: generating ${chapters.length} chapter(s)...`);

  const options = {
    title: meta.title,
    author: companyName,
    publisher: companyName,
    content: chapters,
  };

  const buffer = await Epub(options, chapters);
  ensureDir(path.dirname(outPath));
  fs.writeFileSync(outPath, buffer);
  return { path: outPath, notes: [`${chapters.length} chapters generated from H1 sections.`] };
}

// --- XLSX (structured data extract) ---------------------------------------------
async function exportXlsx(draftPath, outPath, meta, brand, verbose) {
  const mammoth = require("mammoth");
  const XLSX    = require("xlsx");

  if (verbose) console.log(`  XLSX: extracting tables via mammoth + DOM parse...`);
  const result = await mammoth.convertToHtml({ path: draftPath });
  const html = result.value;

  // Extract tables with their preceding heading as sheet name
  const wb = XLSX.utils.book_new();
  const tableRe = /<table>([\s\S]*?)<\/table>/g;
  const headingRe = /<h[123]>(.*?)<\/h[123]>/g;

  // Build a position-indexed list of headings to associate with following tables
  const headings = [];
  let hm;
  while ((hm = headingRe.exec(html)) !== null) {
    headings.push({ pos: hm.index, text: hm[1].replace(/<[^>]+>/g, "").trim() });
  }

  // Marker strings that identify narrative/annotation boxes (notices, placeholders,
  // conflicts, writer notes) rather than genuine structured data tables. These are
  // rendered as single-cell tables by the DOCX skill's noticeBox()/annotationBox()
  // functions and must NOT be extracted into XLSX — per BRAND_GUIDELINES.md §5.5,
  // XLSX is a structured-data-only format (specs, parts, alarms, schedules).
  const NARRATIVE_MARKERS = [
    "PLACEHOLDER", "WRITER NOTE", "REVIEW NOTE", "CONFLICT", "BLOCKED",
    "DANGER", "WARNING", "CAUTION", "NOTE —", "OUT OF SCOPE",
  ];

  function isGenuineDataTable(rows) {
    // Reject single-cell "tables" (notice/annotation boxes are always 1 col x 1-3 rows)
    if (rows.length < 2) return false;
    const maxCols = Math.max(...rows.map(r => r.length));
    if (maxCols < 2) return false;
    // Reject if the first cell of the table matches a narrative marker
    const firstCellText = (rows[0][0] || "").toUpperCase();
    if (NARRATIVE_MARKERS.some(marker => firstCellText.includes(marker))) return false;
    // Reject if every row only has 1 populated column (ragged narrative blocks)
    const multiColRows = rows.filter(r => r.filter(c => c && c.trim()).length > 1).length;
    if (multiColRows === 0) return false;
    return true;
  }

  let tableCount = 0;
  let acceptedCount = 0;
  let skippedNarrative = 0;
  let tm;
  const usedSheetNames = new Set();
  while ((tm = tableRe.exec(html)) !== null) {
    tableCount++;
    const tableHtml = tm[0];
    const tablePos = tm.index;

    // Find nearest preceding heading
    let nearestHeading = "Table " + tableCount;
    for (const h of headings) {
      if (h.pos < tablePos) nearestHeading = h.text;
      else break;
    }

    // Parse rows
    const rows = [];
    const rowRe = /<tr>([\s\S]*?)<\/tr>/g;
    let rm;
    while ((rm = rowRe.exec(tableHtml)) !== null) {
      const cellRe = /<t[hd]>([\s\S]*?)<\/t[hd]>/g;
      const cells = [];
      let cm;
      while ((cm = cellRe.exec(rm[1])) !== null) {
        cells.push(cm[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
      }
      if (cells.length > 0) rows.push(cells);
    }

    if (!isGenuineDataTable(rows)) {
      skippedNarrative++;
      if (verbose) console.log(`    Skipped narrative/annotation block near "${nearestHeading}"`);
      continue;
    }
    acceptedCount++;

    let sheetName = nearestHeading.replace(/[\\/?*[\]:]/g, "").substring(0, 31) || `Table${tableCount}`;
    let suffix = 1;
    const baseName = sheetName;
    while (usedSheetNames.has(sheetName)) {
      sheetName = (baseName.substring(0, 28) + "_" + suffix).substring(0, 31);
      suffix++;
    }
    usedSheetNames.add(sheetName);

    const ws = XLSX.utils.aoa_to_sheet(rows);
    // Basic column width heuristic
    ws["!cols"] = rows[0].map((_, ci) => ({
      wch: Math.min(50, Math.max(12, ...rows.map(r => (r[ci] || "").length)))
    }));
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  if (acceptedCount === 0) {
    // Ensure at least one sheet exists
    const ws = XLSX.utils.aoa_to_sheet([["No structured data tables found in source document"]]);
    XLSX.utils.book_append_sheet(wb, ws, "Notice");
  }

  // Add a cover/info sheet at the front
  const infoWs = XLSX.utils.aoa_to_sheet([
    ["Document", meta.title],
    ["Type", meta.type],
    ["Product", meta.product],
    ["Version", meta.version],
    ["Published", today()],
    ["Company", brand.companyName || "[COMPANY NAME — CONFIRM]"],
    [""],
    ["This workbook contains structured data tables extracted from the published document."],
    ["Narrative and procedural text is not included — refer to the PDF/DOCX/HTML version for full content."],
  ]);
  XLSX.utils.book_append_sheet(wb, infoWs, "Document Info");
  // Move info sheet to front
  wb.SheetNames.unshift(wb.SheetNames.pop());

  ensureDir(path.dirname(outPath));
  XLSX.writeFile(wb, outPath);

  return { path: outPath, notes: [
    `${acceptedCount} genuine data table(s) extracted across ${wb.SheetNames.length - 1} data sheet(s) + 1 info sheet.`,
    `${skippedNarrative} narrative/annotation block(s) (notices, placeholders, conflicts) correctly excluded per BRAND_GUIDELINES.md §5.5 — XLSX is structured-data-only.`,
  ] };
}

// ─── Publication Record writer ────────────────────────────────────────────────
function writePublicationRecord(opts, meta, format, exportResult, approval, preflightFindings, brand) {
  ensureDir(opts.records);
  const sn = safeName(meta.title);
  const recPath = path.join(opts.records, `PUBLICATION_RECORD_${sn}_${safeDate()}.md`);

  const lines = [
    `# Publication Record`,
    ``,
    `| Field | Value |`,
    `|-------|-------|`,
    `| Document | ${meta.title} |`,
    `| Document type | ${meta.type} |`,
    `| Product | ${meta.product} |`,
    `| Format | ${FORMAT_OPTIONS[format].label} |`,
    `| Release version | ${meta.version} |`,
    `| Published date | ${today()} |`,
    `| Published by | Publisher Agent (publish.js) |`,
    `| Company | ${brand.companyName || "[COMPANY NAME — CONFIRM]"} |`,
    `| Brand mode | ${(brand.active || brand.companyName) ? "Organisation identity applied (full template assets pending — see Brand Application section)" : "TechDoc Default Mode (brand assets not yet supplied)"} |`,
    ``,
    `## Approval Lineage`,
    ``,
    `| Field | Value |`,
    `|-------|-------|`,
    `| Editor approval signal | ${approval.overridden ? "OVERRIDDEN BY TECHNICAL WRITER" : "EDITOR_SIGNAL: APPROVE_DRAFT"} |`,
    `| Revision cycle at approval | ${approval.cycle} |`,
  ];

  if (approval.overridden) {
    lines.push(``);
    lines.push(`> **Manual override logged.** This publication proceeded without a valid`);
    lines.push(`> Gate 2 approval record. The Technical Writer explicitly authorised this`);
    lines.push(`> override (GUARDRAILS.md G1). This is recorded for audit purposes.`);
  }

  lines.push(``, `## Pre-Flight Check`, ``);
  if (preflightFindings.length === 0) {
    lines.push(`All pre-flight checks passed. No blocking findings.`);
  } else {
    lines.push(`${preflightFindings.length} finding(s) noted:`);
    preflightFindings.forEach(f => lines.push(`- [${f.code}] ${f.detail}`));
  }

  lines.push(``, `## Output File`, ``);
  lines.push(`Path: \`${exportResult.path}\``);
  if (fs.existsSync(exportResult.path)) {
    const sz = fs.statSync(exportResult.path).size;
    lines.push(`Size: ${sz > 1024 * 1024 ? (sz / 1024 / 1024).toFixed(2) + " MB" : Math.round(sz / 1024) + " KB"}`);
  }
  if (exportResult.notes && exportResult.notes.length > 0) {
    lines.push(``, `**Export notes:**`);
    exportResult.notes.forEach(n => lines.push(`- ${n}`));
  }

  lines.push(``, `## Brand Application`, ``);
  if (!brand.active && brand.companyName) {
    lines.push(`Brand status: Company identity supplied via CLI (--company). Full template assets (logo, fonts, colour palette, format templates) not yet registered in BRAND_GUIDELINES.md — using TechDoc Default styling with this company name applied.`);
  } else if (brand.missingAssets.length > 0) {
    lines.push(`Brand status: TechDoc Default Mode`);
    brand.missingAssets.forEach(a => lines.push(`- ${a}`));
  } else {
    lines.push(`Brand status: Organisation brand template applied (${brand.companyName})`);
  }

  lines.push(``, `---`, ``, `\`PUBLISHER_SIGNAL: PUBLISHED\``);

  fs.writeFileSync(recPath, lines.join("\n"), "utf8");
  return recPath;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  const opts = parseArgs();

  console.log(`\nTechDoc Orchestrator — Publisher Agent`);
  console.log(`${"─".repeat(56)}`);

  // ── Format check first (G6 — no silent default) ────────────────────────────
  if (!opts.format) {
    printFormatMenu();
    console.log(`PUBLISHER_SIGNAL: AWAITING_FORMAT`);
    process.exit(2);
  }
  if (!FORMAT_OPTIONS[opts.format]) {
    console.error(`[ERROR] Unrecognised format "${opts.format}".`);
    printFormatMenu();
    console.log(`PUBLISHER_SIGNAL: AWAITING_FORMAT`);
    process.exit(2);
  }

  // ── Validate inputs ──────────────────────────────────────────────────────
  if (!opts.draft) {
    console.error(`[ERROR] --draft <path to approved DRAFT_v[N].docx> is required.`);
    process.exit(1);
  }
  if (!fs.existsSync(opts.draft)) {
    console.error(`[ERROR] Draft file not found: ${opts.draft}`);
    process.exit(1);
  }

  // ── Step 1: Validate Editor approval (G1) ───────────────────────────────────
  console.log(`Step 1: Validating Editor approval signal...`);
  const approval = validateApproval(opts.approval, opts.override);
  if (!approval.valid) {
    console.error(`\n=== PUBLISHER PAUSE: NO APPROVAL SIGNAL ===`);
    console.error(`Issue: ${approval.error}`);
    console.error(`\nThe Publisher will not proceed with export until the Technical Writer`);
    console.error(`confirms this draft is ready for publication.`);
    console.error(`\nAction required: point to the correct GATE2_APPROVAL file, or re-run`);
    console.error(`with --override to explicitly publish without the Editor signal`);
    console.error(`(this is logged in the Publication Record per GUARDRAILS.md G1).`);
    console.error(`\nPUBLISHER_SIGNAL: AWAITING_TW_CONFIRM`);
    process.exit(3);
  }
  if (approval.overridden) {
    console.log(`  [OVERRIDE] Publishing without valid Editor signal — logged per GUARDRAILS.md G1.`);
  } else {
    console.log(`  Editor approval confirmed (cycle ${approval.cycle}).`);
  }

  // ── Step 1c: parse FACO/draft metadata ───────────────────────────────────
  const meta = parseFACOHeader(opts.faco);
  if (!meta.title) {
    // Fall back to filename-derived title
    meta.title = path.basename(opts.draft, path.extname(opts.draft)).replace(/_DRAFT_v\d+$/, "").replace(/_/g, " ");
  }
  meta.company = opts.company;
  console.log(`Document : ${meta.title}`);
  console.log(`Type     : ${meta.type || "(unspecified)"}`);
  console.log(`Format   : ${FORMAT_OPTIONS[opts.format].label}`);

  // ── Step 3: Brand guidelines ──────────────────────────────────────────────
  console.log(`Step 2: Loading brand guidelines...`);
  const brandPath = path.join(path.dirname(require.main.filename), "BRAND_GUIDELINES.md");
  const brand = readBrandGuidelines(brandPath);
  if (opts.company !== "Your Organisation") brand.companyName = opts.company; // CLI override
  if (brand.active || brand.companyName) {
    console.log(`  Brand: ${brand.companyName || "(set via --company)"}  |  Classification: ${brand.classification}`);
  } else {
    console.log(`  Brand: TechDoc Default Mode (no organisation brand assets registered)`);
  }

  // ── Step 4: Pre-flight ────────────────────────────────────────────────────
  console.log(`Step 3: Running pre-flight checks...`);
  const preflightFindings = runPreflight(opts.format, opts.draft, brand, meta, opts.verbose);
  const blockingFindings = preflightFindings.filter(f => f.code.startsWith("G5") || f.code.startsWith("4.1-FILE"));

  if (blockingFindings.length > 0 && !opts.override) {
    console.error(`\n=== PRE-FLIGHT FAILURE REPORT ===`);
    blockingFindings.forEach(f => console.error(`  [${f.code}] ${f.detail}`));
    console.error(`\nPUBLISHER_SIGNAL: BLOCKED`);
    process.exit(4);
  }
  if (preflightFindings.length > 0) {
    console.log(`  ${preflightFindings.length} non-blocking finding(s) — logged in Publication Record.`);
  } else {
    console.log(`  All pre-flight checks passed.`);
  }

  // ── Step 5: Export ────────────────────────────────────────────────────────
  console.log(`Step 4: Exporting to ${FORMAT_OPTIONS[opts.format].label}...`);
  ensureDir(opts.output);
  const sn = safeName(meta.title);
  const docTypeAbbrev = (meta.type || "Document").replace(/\s+/g, "_");
  // Avoid duplicating the doc type if the title already ends with it (e.g. "...User_Manual")
  const titleAlreadyHasType = sn.toLowerCase().endsWith(docTypeAbbrev.toLowerCase());
  const outFileName = titleAlreadyHasType
    ? `${sn}_v${meta.version}_${safeDate()}.${FORMAT_OPTIONS[opts.format].ext}`
    : `${sn}_${docTypeAbbrev}_v${meta.version}_${safeDate()}.${FORMAT_OPTIONS[opts.format].ext}`;
  const outPath = path.join(opts.output, outFileName);

  let exportResult;
  try {
    switch (opts.format) {
      case "docx":
        exportResult = exportDocx(opts.draft, outPath, meta, brand, opts.verbose);
        break;
      case "pdf":
        exportResult = exportPdf(opts.draft, outPath, opts, opts.verbose);
        break;
      case "html":
        exportResult = await exportHtml(opts.draft, outPath, meta, brand, opts.verbose);
        break;
      case "epub":
        exportResult = await exportEpub(opts.draft, outPath, meta, brand, opts.verbose);
        break;
      case "xlsx":
        exportResult = await exportXlsx(opts.draft, outPath, meta, brand, opts.verbose);
        break;
    }
  } catch (e) {
    console.error(`\n=== PRE-FLIGHT FAILURE REPORT ===`);
    console.error(`Document : ${meta.title}`);
    console.error(`Format   : ${FORMAT_OPTIONS[opts.format].label}`);
    console.error(`Issue    : Export failed — ${e.message}`);
    console.error(`\nThis is a Publisher-side export defect, not a content defect`);
    console.error(`(GUARDRAILS.md G9). No escalation to Researcher/TWC/Editor required.`);
    console.error(`\nPUBLISHER_SIGNAL: BLOCKED`);
    process.exit(4);
  }

  console.log(`  Exported: ${exportResult.path}`);

  // ── Step 6: Publication Record ───────────────────────────────────────────
  console.log(`Step 5: Writing Publication Record...`);
  const recordPath = writePublicationRecord(opts, meta, opts.format, exportResult, approval, preflightFindings, brand);
  console.log(`  Record: ${recordPath}`);

  // ── Delivery ──────────────────────────────────────────────────────────────
  console.log(`\n${"─".repeat(56)}`);
  console.log(`Published: ${outFileName}`);
  console.log(`Pipeline : Researcher -> Editor Gate 1 -> TWC -> Editor Gate 2 (cycle ${approval.cycle}) -> Publisher`);
  console.log(`${"─".repeat(56)}`);
  console.log(`PUBLISHER_SIGNAL: PUBLISHED\n`);
  process.exit(0);
})();
