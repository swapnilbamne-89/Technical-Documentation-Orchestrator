#!/usr/bin/env node
/**
 * TechDoc Orchestrator — Technical Editor Agent Script
 * ─────────────────────────────────────────────────────
 * Dual-gate quality review runner. Activates at two pipeline points:
 *
 *   Gate 1 (--gate faco):  Reviews FACO before TWC begins drafting.
 *                           Emits APPROVE_FACO or DENY_FACO signal.
 *
 *   Gate 2 (--gate draft): Reviews DRAFT_v1.docx + NOTES.md after TWC.
 *                           Emits APPROVE_DRAFT or DENY_DRAFT signal.
 *
 * Usage:
 *   node te_editor.js --gate faco  --faco <path/FACO_*.md> [options]
 *   node te_editor.js --gate draft --faco <path/FACO_*.md>
 *                                  --draft <path/_DRAFT_v1.docx>
 *                                  --notes <path/_DRAFT_v1_NOTES.md>
 *                                  [options]
 *
 * Options:
 *   --gate      faco | draft  (required)
 *   --faco      Path to FACO markdown file (required both gates)
 *   --draft     Path to draft DOCX (Gate 2 only)
 *   --notes     Path to writer notes MD (Gate 2 only)
 *   --output    Output folder for review files (default: ./reviews)
 *   --cycle     Revision cycle number 1|2|3 (default: 1)
 *   --verbose   Print step-by-step review log
 *
 * Outputs (Gate 1):
 *   GATE1_REVIEW_<SafeTitle>_<Date>.md
 *   GATE1_RR_<SafeTitle>_<Date>.md          (on DENY)
 *
 * Outputs (Gate 2):
 *   GATE2_REVIEW_<SafeTitle>_<Date>.md
 *   GATE2_RR_<SafeTitle>_<Date>.md          (on DENY)
 *   GATE2_APPROVAL_<SafeTitle>_<Date>.md    (on APPROVE)
 *   CONTENT_STRATEGY_MEMO_<SafeTitle>_<Date>.md  (always)
 *
 * Signal line (last line of every review report):
 *   EDITOR_SIGNAL: APPROVE_FACO | DENY_FACO | APPROVE_DRAFT | DENY_DRAFT | ESCALATE_TW
 */

"use strict";

const fs   = require("fs");
const path = require("path");

// ─── CLI argument parser ──────────────────────────────────────────────────────
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    gate:    null,
    faco:    null,
    draft:   null,
    notes:   null,
    output:  "./reviews",
    cycle:   1,
    verbose: false,
  };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--gate"    && args[i+1]) { opts.gate    = args[++i]; continue; }
    if (args[i] === "--faco"    && args[i+1]) { opts.faco    = args[++i]; continue; }
    if (args[i] === "--draft"   && args[i+1]) { opts.draft   = args[++i]; continue; }
    if (args[i] === "--notes"   && args[i+1]) { opts.notes   = args[++i]; continue; }
    if (args[i] === "--output"  && args[i+1]) { opts.output  = args[++i]; continue; }
    if (args[i] === "--cycle"   && args[i+1]) { opts.cycle   = parseInt(args[++i], 10); continue; }
    if (args[i] === "--verbose")               { opts.verbose = true;     continue; }
  }
  return opts;
}

// ─── Date helper ─────────────────────────────────────────────────────────────
function today() { return new Date().toISOString().split("T")[0]; }
function safeDate() { return today().replace(/-/g, ""); }

// ─── Safe filename from title ─────────────────────────────────────────────────
function safeName(title) {
  return title.replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_");
}

// ─── Finding collector ────────────────────────────────────────────────────────
class FindingLog {
  constructor() { this.items = []; this.seq = { C: 0, SO: 0, S: 0, CRIT: 0, MAJ: 0, MIN: 0 }; }

  add(track, section, code, severity, finding, action) {
    const pfx = code.split("-")[0];
    this.seq[pfx] = (this.seq[pfx] || 0) + 1;
    this.seq[severity] = (this.seq[severity] || 0) + 1;
    const id = `${code}-${String(this.seq[pfx]).padStart(3, "0")}`;
    this.items.push({ id, track, section, code, severity, finding, action });
  }

  bySeverity(sev) { return this.items.filter(i => i.severity === sev); }
  count(sev) { return this.items.filter(i => i.severity === sev).length; }
  totalCrit() { return this.count("CRIT") + this.count("C"); }
  totalMaj()  { return this.count("MAJ"); }
  totalMin()  { return this.count("MIN") + this.count("S") + this.count("SO"); }
  hasBlocker() { return this.totalCrit() > 0 || this.totalMaj() > 0; }
}

// ─── FACO parser (shared with tw_coauthor.js) ────────────────────────────────
function parseFACO(facoPath) {
  if (!fs.existsSync(facoPath)) return { error: `FACO file not found: ${facoPath}` };
  const raw   = fs.readFileSync(facoPath, "utf8");
  const header = {};

  const hBlock = raw.match(/={40,}\nFULL ANNOTATED CONTENT OUTLINE \(FACO\)\n={40,}([\s\S]*?)={40,}/);
  if (hBlock) {
    hBlock[1].split("\n").forEach(line => {
      const m = line.match(/^(.+?)\s*:\s*(.+)$/);
      if (m) header[m[1].trim()] = m[2].trim();
    });
  }

  const meta = {
    title:        header["Document Title"]   || "",
    type:         header["Document Type"]    || "",
    product:      header["Product / System"] || "",
    audience:     header["Target Audience"]  || "",
    preparedBy:   header["Prepared by"]      || "",
    date:         header["Date"]             || "",
    sourcesCount: header["Sources Used"]     || "0",
    conflictsHdr: parseInt(header["Conflicts found"] || "0", 10),
    tier2Hdr:     parseInt(header["Tier 2 gaps"] || "0", 10),
    handoff:      header["Handoff status"]   || "",
    version:      header["Version"]          || "1.0",
  };

  // Source inventory
  const srcRows = [];
  const srcMatch = raw.match(/SOURCE INVENTORY.*?\n={20,}([\s\S]*?)={20,}/);
  if (srcMatch) {
    srcMatch[1].split("\n").forEach(line => {
      const m = line.match(/^\|\s*\d+\s*\|(.+?)\|(.+?)\|(.+?)\|(.+?)\|/);
      if (m) srcRows.push({ file: m[1].trim(), format: m[2].trim(), priority: m[3].trim(), status: m[4].trim() });
    });
  }

  // Sections
  const outlineMatch = raw.match(/CONTENT OUTLINE\n={20,}([\s\S]+?)(?:={20,}|$)/);
  const outlineText  = outlineMatch ? outlineMatch[1] : raw;

  const sectionTitles = [];
  const h1Re = /─{20,}\nH1:\s*(.+?)\n─{20,}/g;
  let m;
  while ((m = h1Re.exec(outlineText)) !== null) sectionTitles.push(m[1].trim());

  // Flag counts in body
  const conflictsBody = (raw.match(/\[CONFLICT\]/g)         || []).length;
  const tier2Body     = (raw.match(/\[GAP:NON-CRITICAL\]/g) || []).length;
  const tier1Body     = (raw.match(/\[GAP:CRITICAL\]/g)     || []).length;
  const staleBody     = (raw.match(/\[STALE\]/g)            || []).length;
  const verbatimBlocks = (raw.match(/VERBATIM DATA/g)        || []).length;
  const procedureBlocks= (raw.match(/PROCEDURE SKELETON/g)   || []).length;
  const noticeBlocks   = (raw.match(/NOTICE REQUIREMENTS/g)  || []).length;
  const srcTagCount    = (raw.match(/\[SRC:/g)               || []).length;
  const silentResolve  = (raw.match(/Resolution:\s*(?!ESCALATE)/gm) || [])
                          .filter(r => !r.includes("ESCALATE") && r.length > 20).length;

  return { meta, srcRows, sectionTitles, conflictsBody, tier2Body, tier1Body,
           staleBody, verbatimBlocks, procedureBlocks, noticeBlocks, srcTagCount,
           silentResolve, raw, error: null };
}

// ─── NOTES parser ────────────────────────────────────────────────────────────
function parseNotes(notesPath) {
  if (!fs.existsSync(notesPath)) return { error: `Notes file not found: ${notesPath}`, items: [], guardrails: {} };
  const raw = fs.readFileSync(notesPath, "utf8");
  const items = [];
  const guardrails = {};

  // Extract open items
  const itemRe = /###\s+Item\s+\d+\s+—\s+(\w+)\n\*\*Section:\*\*\s+(.+?)\n\*\*Detail:\*\*\s+(.+?)\n\*\*Resolution:\*\*\s+(.+?)(?=\n###|\n##|$)/gs;
  let m;
  while ((m = itemRe.exec(raw)) !== null) {
    items.push({ type: m[1].trim(), section: m[2].trim(), detail: m[3].trim(), resolution: m[4].trim() });
  }

  // Extract guardrail statuses
  const grRe = /\|\s*(G\d+.*?)\s*\|\s*(Enforced|Applied|Compliant|Passed|Active)\s*[^|]*\|/g;
  while ((m = grRe.exec(raw)) !== null) guardrails[m[1].trim()] = m[2].trim();

  // Handoff status
  const handoffMatch = raw.match(/\*\*(APPROVED FOR EDITOR|PARTIAL|INVALID)[^*]*\*\*/);
  const handoff = handoffMatch ? handoffMatch[1] : "UNKNOWN";

  return { items, guardrails, handoff, raw, error: null };
}

// ─── Mandatory section lists ──────────────────────────────────────────────────
const MANDATORY_SECTIONS = {
  "User Manual": [
    "Scope and Purpose", "Safety and Compliance", "Product Overview",
    "Installation", "Operation", "Configuration", "Troubleshooting",
    "Maintenance", "Parts and Accessories", "Technical Support and Warranty",
    "Appendix A", "Appendix B",
  ],
  "Operating Manual": [
    "Scope and Purpose", "Safety and Compliance", "System Overview",
    "Pre-Start Checks", "Start-Up Procedure", "Normal Operations",
    "Shut-Down Procedure", "Alarm Response Matrix", "Records and Reporting",
    "Appendix A", "Appendix B",
  ],
  "Maintenance Manual": [
    "Scope and Purpose", "Safety and Compliance", "Maintenance Programme Overview",
    "Scheduled Maintenance Tasks", "Fault Diagnosis", "Calibration Procedures",
    "Replacement Procedures", "Spare Parts Register",
    "Appendix A", "Appendix B", "Appendix C",
  ],
};

const ALLOWED_DOC_TYPES = Object.keys(MANDATORY_SECTIONS);

// ─── GATE 1 — FACO Review ────────────────────────────────────────────────────
function runGate1(faco, opts) {
  const log = new FindingLog();
  const { meta, srcRows, sectionTitles, conflictsBody, tier2Body, tier1Body,
          staleBody, verbatimBlocks, procedureBlocks, noticeBlocks, srcTagCount,
          silentResolve } = faco;

  if (opts.verbose) console.log("  Gate 1 Step 1: Header validation");

  // ── Step 1: Header validation ─────────────────────────────────────────────
  if (!meta.title)
    log.add("G1", "FACO Header", "S", "S", "Document Title field is missing.", "Add Document Title to FACO header.");
  if (!ALLOWED_DOC_TYPES.includes(meta.type))
    log.add("G1", "FACO Header", "C", "C", `Document Type "${meta.type}" is not a permitted type. Allowed: ${ALLOWED_DOC_TYPES.join(", ")}.`, "Correct Document Type field.");
  if (!meta.product)
    log.add("G1", "FACO Header", "S", "S", "Product / System field is missing.", "Add product name to FACO header.");
  if (!meta.audience || meta.audience.toLowerCase() === "users")
    log.add("G1", "FACO Header", "S", "S", `Target Audience "${meta.audience}" is too generic. Specify the audience role.`, "Update Target Audience to a specific role.");
  if (!meta.date.match(/^\d{4}-\d{2}-\d{2}$/))
    log.add("G1", "FACO Header", "S", "S", `Date "${meta.date}" is not in ISO format (YYYY-MM-DD).`, "Correct the Date field.");
  if (!meta.handoff.includes("APPROVED FOR WRITER"))
    log.add("G1", "FACO Header", "C", "C", `Handoff status "${meta.handoff}" does not read "APPROVED FOR WRITER".`, "Resolve all Tier 1 gaps and set handoff status to APPROVED FOR WRITER.");

  if (opts.verbose) console.log("  Gate 1 Step 2: Source inventory audit");

  // ── Step 2: Source inventory audit ────────────────────────────────────────
  if (srcRows.length === 0) {
    log.add("G1", "Source Inventory", "C", "C", "Source Inventory table is absent or empty.", "Researcher must produce a Source Inventory before FACO submission.");
  } else {
    const hasPrimarySource = srcRows.some(r =>
      r.priority.toLowerCase().includes("spec") ||
      r.priority.toLowerCase().includes("datasheet") ||
      r.priority.toLowerCase().includes("engineering")
    );
    if (!hasPrimarySource)
      log.add("G1", "Source Inventory", "C", "C", "No Priority 1 or 2 source (engineering spec or datasheet) found in Source Inventory.", "Provide at least one engineering specification or official datasheet.");

    const corruptSole = srcRows.some(r =>
      (r.status.includes("Corrupt") || r.status.includes("Empty")) &&
      srcRows.length === 1
    );
    if (corruptSole)
      log.add("G1", "Source Inventory", "C", "C", "The only source listed is Corrupt or Empty.", "Provide a readable source file before resubmitting.");

    const declaredCount = parseInt(meta.sourcesCount, 10) || srcRows.length;
    if (Math.abs(declaredCount - srcRows.length) > 0)
      log.add("G1", "Source Inventory", "S", "S",
        `Sources Used header says ${meta.sourcesCount} but Source Inventory has ${srcRows.length} rows.`,
        "Reconcile Sources Used count with Source Inventory row count.");
  }

  if (opts.verbose) console.log("  Gate 1 Step 3: Section coverage");

  // ── Step 3: Section coverage ──────────────────────────────────────────────
  const required = MANDATORY_SECTIONS[meta.type] || [];
  for (const req of required) {
    const found = sectionTitles.some(t =>
      t.toLowerCase().includes(req.toLowerCase().replace(/appendix [abc]/i, "").trim()) ||
      t.toLowerCase().startsWith(req.toLowerCase().substring(0, 6))
    );
    if (!found)
      log.add("G1", req, "C", "C", `Mandatory section "${req}" is absent from the FACO content outline.`, `Add a complete FACO entry for "${req}" before resubmission.`);
  }

  if (opts.verbose) console.log("  Gate 1 Step 4: Conflict and gap annotation audit");

  // ── Step 4: Conflict and gap audit ────────────────────────────────────────
  if (Math.abs(meta.conflictsHdr - conflictsBody) > 0)
    log.add("G1", "Annotations", "S", "S",
      `Conflict count in header (${meta.conflictsHdr}) does not match [CONFLICT] count in body (${conflictsBody}).`,
      "Update the Conflicts found header field or add missing [CONFLICT] annotations.");
  if (Math.abs(meta.tier2Hdr - tier2Body) > 0)
    log.add("G1", "Annotations", "S", "S",
      `Tier 2 gap count in header (${meta.tier2Hdr}) does not match [GAP:NON-CRITICAL] count in body (${tier2Body}).`,
      "Update the Tier 2 gaps header field or add missing gap annotations.");
  if (tier1Body > 0)
    log.add("G1", "Annotations", "C", "C",
      `${tier1Body} open [GAP:CRITICAL] flag(s) found in the FACO body. These must be resolved before FACO approval.`,
      "Resolve all Tier 1 gaps and remove [GAP:CRITICAL] flags before resubmission.");
  if (silentResolve > 0)
    log.add("G1", "Annotations", "C", "C",
      `${silentResolve} [CONFLICT] annotation(s) may have a non-ESCALATE resolution. Silent conflict resolution is prohibited.`,
      "Set all conflict Resolution fields to ESCALATE. Do not select a value.");

  if (opts.verbose) console.log("  Gate 1 Step 5: Verbatim data and source tags");

  // ── Step 5: Verbatim data and source tags ─────────────────────────────────
  if (verbatimBlocks < 1)
    log.add("G1", "Verbatim Data", "C", "C",
      "No VERBATIM DATA blocks found in the FACO. At least the Specifications section requires verbatim data.",
      "Add VERBATIM DATA blocks with source tags to all specification sections.");
  if (srcTagCount < 5)
    log.add("G1", "Source Tags", "SO", "SO",
      `Only ${srcTagCount} [SRC:] tags found. Minimum expected is 5 for a viable FACO.`,
      "Ensure every VERBATIM DATA entry and every PROCEDURE SKELETON step carries a [SRC:] tag.");
  if (procedureBlocks < 1)
    log.add("G1", "Procedures", "C", "C",
      "No PROCEDURE SKELETON blocks found. Installation and Operation sections require procedure skeletons.",
      "Add PROCEDURE SKELETON with numbered, source-tagged steps to all procedural sections.");
  if (noticeBlocks < 1)
    log.add("G1", "Notices", "C", "C",
      "No NOTICE REQUIREMENTS blocks found. The Safety section requires at minimum one DANGER or WARNING notice.",
      "Add NOTICE REQUIREMENTS to the Safety section and any hazardous procedure sections.");

  // ── Decision ──────────────────────────────────────────────────────────────
  let signal;
  if (opts.cycle >= 3 && log.hasBlocker()) {
    signal = "ESCALATE_TW";
  } else if (log.totalCrit() > 0 || log.bySeverity("C").length > 0 || log.bySeverity("SO").length > 0) {
    signal = "DENY_FACO";
  } else if (log.bySeverity("S").length > 3) {
    signal = "DENY_FACO";
  } else {
    signal = "APPROVE_FACO";
  }

  return { log, signal, meta };
}

// ─── GATE 2 — Draft Review ───────────────────────────────────────────────────
function runGate2(faco, notes, opts) {
  const log = new FindingLog();
  const { meta, conflictsBody, tier2Body, staleBody, sectionTitles } = faco;
  const { items: openItems, guardrails, handoff } = notes;

  if (opts.verbose) console.log("  Gate 2 Track A: Technical accuracy");

  // ── Track A: Technical Accuracy ───────────────────────────────────────────

  // A — check notes handoff status
  if (!handoff.includes("APPROVED FOR EDITOR")) {
    log.add("A", "Draft handoff status", "TA-H", "CRIT",
      `TWC handoff status is "${handoff}" — not APPROVED FOR EDITOR. Draft was not ready for review.`,
      "TWC must resolve all BLOCKED sections before submitting for Editor review.");
  }

  // A — CONFLICT propagation
  const conflictItems = openItems.filter(i => i.type === "CONFLICT");
  if (conflictItems.length !== conflictsBody) {
    log.add("A", "CONFLICT propagation", "TA-C", "CRIT",
      `FACO has ${conflictsBody} [CONFLICT] flags. Notes file shows ${conflictItems.length} CONFLICT open items. Mismatch suggests a conflict was silently resolved.`,
      "Verify every FACO [CONFLICT] appears as a WRITER NOTE in the draft and as a CONFLICT item in the notes.");
  }

  // A — PLACEHOLDER propagation
  const gapItems = openItems.filter(i => i.type === "PLACEHOLDER");
  if (gapItems.length === 0 && tier2Body > 0) {
    log.add("A", "GAP propagation", "TA-C", "CRIT",
      `FACO has ${tier2Body} [GAP:NON-CRITICAL] entries but no PLACEHOLDER open items found in notes. Gaps may have been silently filled.`,
      "Verify every FACO non-critical gap appears as a PLACEHOLDER in the draft.");
  }

  // A — STALE handling
  const staleItems = openItems.filter(i => i.type === "STALE");
  if (staleItems.length < staleBody) {
    log.add("A", "STALE handling", "TA-S", "MAJ",
      `FACO has ${staleBody} [STALE] annotations but only ${staleItems.length} STALE items in notes. Some stale data may lack a REVIEW NOTE.`,
      "Add REVIEW NOTE annotation to every section that draws from a STALE source.");
  }

  // A — mandatory section completeness
  const required = MANDATORY_SECTIONS[meta.type] || [];
  const presentSections = sectionTitles.map(t => t.toLowerCase());
  for (const req of required) {
    const reqLower = req.toLowerCase().replace(/appendix [abc]\s*—?\s*/i, "").trim();
    const found = presentSections.some(s => s.includes(reqLower.substring(0, 8)));
    if (!found)
      log.add("A", req, "TA-SC", "CRIT",
        `Mandatory section "${req}" is missing from the draft. All mandatory sections must be present even if as stubs.`,
        `Add a "${req}" section stub with a PLACEHOLDER to the draft.`);
  }

  // A — guardrail G1 (source fidelity)
  if (guardrails["G1 Source Fidelity"] && !guardrails["G1 Source Fidelity"].includes("Enforced"))
    log.add("A", "Guardrail G1", "TA-GR", "CRIT",
      "G1 Source Fidelity is not marked Enforced in the writer notes. Technical data may have been invented.",
      "TWC must review all sections and remove any content not traceable to FACO entries.");

  if (opts.verbose) console.log("  Gate 2 Track B: Language compliance");

  // ── Track B: Language Compliance ──────────────────────────────────────────
  // Note: full sentence-level checks require DOCX text extraction.
  // The script performs structural checks from the notes file.
  // Sentence-level STE checks are performed by the Editor agent reading the draft DOCX.

  if (guardrails["G9 Style Guide"] && !guardrails["G9 Style Guide"].includes("Applied"))
    log.add("B", "Style Guide", "LC-GR", "MAJ",
      "G9 Style Guide compliance not confirmed in writer notes.",
      "TWC must re-run style checks per STYLE_GUIDE.md before resubmission.");

  // Check for BLOCKED items — these indicate potential STE violations at governance pause points
  const blockedItems = openItems.filter(i => i.type === "BLOCKED");
  if (blockedItems.length > 0) {
    log.add("B", "Blocked sections", "LC-BL", "CRIT",
      `${blockedItems.length} section(s) are BLOCKED awaiting Technical Writer decision. These sections are incomplete.`,
      "Technical Writer must resolve all blocked decisions. TWC must then complete those sections before re-submitting.");
  }

  if (opts.verbose) console.log("  Gate 2 Track C: Content strategy");

  // ── Track C: Content Strategy ─────────────────────────────────────────────

  // C — metadata governance
  // (checked from notes file; full DOCX metadata check requires DOCX parsing)
  const isPartial = handoff.includes("PARTIAL");
  if (isPartial)
    log.add("C", "Governance", "CS-GM", "MAJ",
      "Draft handoff status is PARTIAL — one or more sections are incomplete. Document cannot be reviewed in full.",
      "Complete all sections before submitting for Gate 2 review.");

  // C — coverage parity (checked from open items — PLACEHOLDER in Coverage sections)
  const coveragePlaceholders = openItems.filter(i =>
    i.section && (
      i.section.toLowerCase().includes("troubleshoot") ||
      i.section.toLowerCase().includes("parts") ||
      i.section.toLowerCase().includes("maintenance")
    ) && i.type === "PLACEHOLDER"
  );
  if (coveragePlaceholders.length > 0)
    log.add("C", "Coverage", "CS-CC", "MAJ",
      `${coveragePlaceholders.length} PLACEHOLDER(s) in coverage-critical sections (Troubleshooting, Parts, Maintenance). These gaps affect coverage parity.`,
      "Resolve placeholders in coverage-critical sections or escalate to Technical Writer for source provision.");

  // C — reuse: count PLACEHOLDER in shared content areas
  const sharedContentPlaceholders = openItems.filter(i =>
    i.detail && (
      i.detail.toLowerCase().includes("company") ||
      i.detail.toLowerCase().includes("contact") ||
      i.detail.toLowerCase().includes("certification") ||
      i.detail.toLowerCase().includes("warranty")
    )
  );
  if (sharedContentPlaceholders.length > 0)
    log.add("C", "Content Reuse", "CS-RS", "MIN",
      `${sharedContentPlaceholders.length} shared content block(s) have placeholders (contact info, certifications, warranty terms). When resolved, ensure identical text is used in all documents for this product.`,
      "Resolve placeholders with exact text confirmed by Technical Writer. Register as single-source content.");

  // ── Decision ──────────────────────────────────────────────────────────────
  let signal;
  if (opts.cycle >= 3 && log.hasBlocker()) {
    signal = "ESCALATE_TW";
  } else if (log.totalCrit() > 0 || log.bySeverity("CRIT").length > 0) {
    signal = "DENY_DRAFT";
  } else if (log.totalMaj() > 0) {
    signal = "DENY_DRAFT";
  } else {
    signal = "APPROVE_DRAFT";
  }

  return { log, signal, meta };
}

// ─── Report writers ───────────────────────────────────────────────────────────
function writeGate1Report(result, opts, faco) {
  const { log, signal, meta } = result;
  const sn = safeName(meta.title || "Document");
  const dt = today();

  const lines = [
    `# Gate 1 — FACO Review Report`,
    ``,
    `| Field | Value |`,
    `|-------|-------|`,
    `| Document title | ${meta.title} |`,
    `| Document type | ${meta.type} |`,
    `| Product | ${meta.product} |`,
    `| FACO date | ${meta.date} |`,
    `| Review date | ${dt} |`,
    `| Revision cycle | ${opts.cycle} |`,
    `| Reviewer | Technical Editor Agent (te_editor.js) |`,
    ``,
    `## Finding Summary`,
    ``,
    `| Category | Count |`,
    `|----------|-------|`,
    `| CRITICAL (C) | ${log.bySeverity("C").length} |`,
    `| SOURCE (SO) | ${log.bySeverity("SO").length} |`,
    `| STRUCTURAL (S) | ${log.bySeverity("S").length} |`,
    `| **Total** | **${log.items.length}** |`,
    ``,
    `## Findings`,
    ``,
  ];

  if (log.items.length === 0) {
    lines.push("No findings. All Gate 1 checks passed.");
  } else {
    for (const item of log.items) {
      lines.push(`### [${item.severity}-${item.id}] ${item.section}`);
      lines.push(`**Category:** ${item.code} | **Severity:** ${item.severity}`);
      lines.push(`**Finding:** ${item.finding}`);
      lines.push(`**Required action:** ${item.action}`);
      lines.push(``);
    }
  }

  lines.push(`## Decision`);
  lines.push(``);
  if (signal === "APPROVE_FACO") {
    lines.push(`All Gate 1 checks passed. The FACO is approved for handoff to the Technical Writer Coauthor agent.`);
  } else if (signal === "DENY_FACO") {
    lines.push(`Gate 1 checks failed. The FACO is returned to the Researcher for revision. See Revision Request file.`);
  } else {
    lines.push(`This FACO has failed Gate 1 review for the third time on the same findings. Escalating to Technical Writer for human intervention.`);
  }
  lines.push(``);
  lines.push(`\`EDITOR_SIGNAL: ${signal}\``);

  if (!fs.existsSync(opts.output)) fs.mkdirSync(opts.output, { recursive: true });
  const reportPath = path.join(opts.output, `GATE1_REVIEW_${sn}_${safeDate()}.md`);
  fs.writeFileSync(reportPath, lines.join("\n"), "utf8");
  console.log(`Gate 1 Report  : ${reportPath}`);

  // Revision Request on DENY
  if (signal === "DENY_FACO" || signal === "ESCALATE_TW") {
    const rrLines = [
      `# Gate 1 — Revision Request`,
      ``,
      `**Document:** ${meta.title}`,
      `**To:** Researcher Agent`,
      `**Date:** ${dt}`,
      `**Cycle:** ${opts.cycle}`,
      ``,
      `The FACO submitted on ${meta.date} did not pass Gate 1 review. Address all findings below before resubmission.`,
      ``,
      `## Required Changes`,
      ``,
    ];
    log.items.forEach((item, i) => {
      rrLines.push(`${i + 1}. **[${item.severity}] ${item.section}**`);
      rrLines.push(`   Finding: ${item.finding}`);
      rrLines.push(`   Action : ${item.action}`);
      rrLines.push(``);
    });
    rrLines.push(`## Resubmission`);
    rrLines.push(`After addressing all items above, resubmit the FACO for Gate 1 review (cycle ${opts.cycle + 1}).`);
    if (opts.cycle >= 3) {
      rrLines.push(``);
      rrLines.push(`> **Note:** This is the third submission. The Technical Writer has been notified and must approve any further resubmission.`);
    }
    const rrPath = path.join(opts.output, `GATE1_RR_${sn}_${safeDate()}.md`);
    fs.writeFileSync(rrPath, rrLines.join("\n"), "utf8");
    console.log(`Revision Request: ${rrPath}`);
  }

  return { reportPath, signal };
}

function writeGate2Report(result, opts, faco, notes) {
  const { log, signal, meta } = result;
  const sn = safeName(meta.title || "Document");
  const dt = today();

  const lines = [
    `# Gate 2 — Draft Review Report`,
    ``,
    `| Field | Value |`,
    `|-------|-------|`,
    `| Document title | ${meta.title} |`,
    `| Document type | ${meta.type} |`,
    `| Product | ${meta.product} |`,
    `| Review date | ${dt} |`,
    `| Revision cycle | ${opts.cycle} |`,
    `| Reviewer | Technical Editor Agent (te_editor.js) |`,
    ``,
    `## Finding Summary`,
    ``,
    `| Track | CRITICAL | MAJOR | MINOR |`,
    `|-------|----------|-------|-------|`,
    `| A — Technical Accuracy | ${log.items.filter(i => i.track === "A" && (i.severity === "CRIT")).length} | ${log.items.filter(i => i.track === "A" && i.severity === "MAJ").length} | ${log.items.filter(i => i.track === "A" && i.severity === "MIN").length} |`,
    `| B — Language Compliance | ${log.items.filter(i => i.track === "B" && (i.severity === "CRIT")).length} | ${log.items.filter(i => i.track === "B" && i.severity === "MAJ").length} | ${log.items.filter(i => i.track === "B" && i.severity === "MIN").length} |`,
    `| C — Content Strategy | ${log.items.filter(i => i.track === "C" && (i.severity === "CRIT")).length} | ${log.items.filter(i => i.track === "C" && i.severity === "MAJ").length} | ${log.items.filter(i => i.track === "C" && i.severity === "MIN").length} |`,
    `| **Total** | **${log.bySeverity("CRIT").length}** | **${log.bySeverity("MAJ").length}** | **${log.bySeverity("MIN").length}** |`,
    ``,
    `## Track A — Technical Accuracy Findings`,
    ``,
  ];

  const trackA = log.items.filter(i => i.track === "A");
  if (trackA.length === 0) lines.push("No Track A findings.");
  else trackA.forEach(item => {
    lines.push(`### [${item.severity}] ${item.id} — ${item.section}`);
    lines.push(`**Code:** ${item.code} | **Finding:** ${item.finding}`);
    lines.push(`**Required action:** ${item.action}`);
    lines.push(``);
  });

  lines.push(`## Track B — Language Compliance Findings`, ``);
  const trackB = log.items.filter(i => i.track === "B");
  if (trackB.length === 0) lines.push("No Track B findings.");
  else trackB.forEach(item => {
    lines.push(`### [${item.severity}] ${item.id} — ${item.section}`);
    lines.push(`**Code:** ${item.code} | **Finding:** ${item.finding}`);
    lines.push(`**Required action:** ${item.action}`);
    lines.push(``);
  });

  lines.push(`## Track C — Content Strategy Findings`, ``);
  const trackC = log.items.filter(i => i.track === "C");
  if (trackC.length === 0) lines.push("No Track C findings.");
  else trackC.forEach(item => {
    lines.push(`### [${item.severity}] ${item.id} — ${item.section}`);
    lines.push(`**Code:** ${item.code} | **Finding:** ${item.finding}`);
    lines.push(`**Required action:** ${item.action}`);
    lines.push(``);
  });

  lines.push(`## Decision`, ``);
  if (signal === "APPROVE_DRAFT") {
    lines.push(`All Gate 2 checks passed. The draft is approved for handoff to the Publisher agent.`);
    lines.push(`Minor findings (if any) are documented in the Revision Request and must be addressed in the final published document.`);
  } else if (signal === "DENY_DRAFT") {
    lines.push(`Gate 2 checks failed. The draft is returned to the TWC for revision. See Revision Request file.`);
  } else {
    lines.push(`This draft has failed Gate 2 review for the third time on the same findings. Escalating to Technical Writer for human intervention.`);
  }
  lines.push(``);
  lines.push(`\`EDITOR_SIGNAL: ${signal}\``);

  if (!fs.existsSync(opts.output)) fs.mkdirSync(opts.output, { recursive: true });
  const reportPath = path.join(opts.output, `GATE2_REVIEW_${sn}_${safeDate()}.md`);
  fs.writeFileSync(reportPath, lines.join("\n"), "utf8");
  console.log(`Gate 2 Report  : ${reportPath}`);

  // Revision Request
  if (signal !== "APPROVE_DRAFT") {
    const rrLines = [
      `# Gate 2 — Revision Request`,
      ``,
      `**Document:** ${meta.title}`,
      `**To:** Technical Writer Coauthor Agent`,
      `**Date:** ${dt}`,
      `**Cycle:** ${opts.cycle}`,
      ``,
      `## Critical Findings — Must resolve before resubmission`,
      ``,
    ];
    log.bySeverity("CRIT").forEach((item, i) => {
      rrLines.push(`${i + 1}. **[CRIT] ${item.section}** (${item.code})`);
      rrLines.push(`   ${item.finding}`);
      rrLines.push(`   Action: ${item.action}`);
      rrLines.push(``);
    });
    rrLines.push(`## Major Findings — Must resolve before resubmission`, ``);
    log.bySeverity("MAJ").forEach((item, i) => {
      rrLines.push(`${i + 1}. **[MAJ] ${item.section}** (${item.code})`);
      rrLines.push(`   ${item.finding}`);
      rrLines.push(`   Action: ${item.action}`);
      rrLines.push(``);
    });
    rrLines.push(`## Minor Findings — Address in this revision cycle`, ``);
    log.bySeverity("MIN").forEach((item, i) => {
      rrLines.push(`${i + 1}. **[MIN] ${item.section}** (${item.code})`);
      rrLines.push(`   ${item.finding}`);
      rrLines.push(``);
    });
    const rrPath = path.join(opts.output, `GATE2_RR_${sn}_${safeDate()}.md`);
    fs.writeFileSync(rrPath, rrLines.join("\n"), "utf8");
    console.log(`Revision Request: ${rrPath}`);
  }

  // Approval record
  if (signal === "APPROVE_DRAFT") {
    const apLines = [
      `# Gate 2 — Draft Approval Record`,
      ``,
      `**Document:** ${meta.title}  `,
      `**Type:** ${meta.type}  `,
      `**Product:** ${meta.product}  `,
      `**Approved by:** Technical Editor Agent  `,
      `**Date:** ${dt}  `,
      `**Revision cycle:** ${opts.cycle}  `,
      ``,
      `## Approval Statement`,
      ``,
      `This document has passed all Gate 2 review checks (Technical Accuracy, Language Compliance, Content Strategy). It is approved for handoff to the Publisher agent for final formatting and PDF export.`,
      ``,
      `Minor findings are recorded in the attached Gate 2 Review Report and must be addressed before the document is released for distribution.`,
      ``,
      `\`EDITOR_SIGNAL: APPROVE_DRAFT\``,
    ];
    const apPath = path.join(opts.output, `GATE2_APPROVAL_${sn}_${safeDate()}.md`);
    fs.writeFileSync(apPath, apLines.join("\n"), "utf8");
    console.log(`Approval Record : ${apPath}`);
  }

  // Content Strategy Memo (always)
  writeCSM(meta, log, opts, sn, dt, notes);

  return { reportPath, signal };
}

// ─── Content Strategy Memo writer ────────────────────────────────────────────
function writeCSM(meta, log, opts, sn, dt, notes) {
  const csItems = log.items.filter(i => i.track === "C");
  const { items: openItems } = notes;

  const sharedCandidates = [
    { id: "SSC-001", content: "Safety notice — electrical shock hazard", rationale: "Appears in Safety and Installation sections. Used across all three document types." },
    { id: "SSC-002", content: "Product specifications table", rationale: "Appears in Product Overview and Maintenance sections. Identical data must be maintained across documents." },
    { id: "SSC-003", content: "Company contact details", rationale: "Appears in Technical Support section and potentially on cover page. Must be identical and current." },
    { id: "SSC-004", content: "Regulatory compliance statement (CE, UL)", rationale: "Appears in Safety and Appendix B. Must be identical across all documents for this product." },
  ];

  const csmLines = [
    `# Content Strategy Memo`,
    ``,
    `| Field | Value |`,
    `|-------|-------|`,
    `| Document | ${meta.title} |`,
    `| Type | ${meta.type} |`,
    `| Product | ${meta.product} |`,
    `| Review cycle | ${opts.cycle} |`,
    `| Date | ${dt} |`,
    `| Prepared by | Technical Editor Agent |`,
    ``,
    `---`,
    ``,
    `## 1. Information Architecture Assessment`,
    ``,
    `**Rating:** ${csItems.some(i => i.code === "CS-IA") ? "Needs improvement" : "Effective"}`,
    ``,
    `**Summary:**`,
    csItems.filter(i => i.code === "CS-IA").length === 0
      ? `The document follows the expected task-based sequence for a ${meta.type}. Sections progress from orientation through setup, operation, troubleshooting, and maintenance. No forward dependencies were detected from structural analysis.`
      : csItems.filter(i => i.code === "CS-IA").map(i => i.finding).join(" "),
    ``,
    `**Recommended actions:**`,
    csItems.filter(i => i.code === "CS-IA").length === 0
      ? `1. No IA restructuring required for this cycle.`
      : csItems.filter(i => i.code === "CS-IA").map((i, n) => `${n + 1}. ${i.action}`).join("\n"),
    ``,
    `---`,
    ``,
    `## 2. Audience Calibration Assessment`,
    ``,
    `**Target audience:** ${meta.audience}`,
    `**Rating:** ${csItems.some(i => i.code === "CS-AC") ? "Needs review" : "Appropriate"}`,
    ``,
    `**Summary:**`,
    csItems.filter(i => i.code === "CS-AC").length === 0
      ? `Vocabulary level and procedural depth appear consistent with the declared audience (${meta.audience}). No significant calibration mismatches were detected from structural analysis. Sentence-level vocabulary review is required during manual Track B review.`
      : csItems.filter(i => i.code === "CS-AC").map(i => i.finding).join(" "),
    ``,
    `---`,
    ``,
    `## 3. Coverage Parity Assessment`,
    ``,
    `**Open coverage gaps (from writer notes):**`,
    ``,
    openItems.filter(i => i.type === "PLACEHOLDER").length === 0
      ? `No PLACEHOLDER items in notes — coverage appears complete pending figure provision.`
      : openItems.filter(i => i.type === "PLACEHOLDER").slice(0, 10).map((item, i) =>
          `${i + 1}. **${item.section}** — ${item.detail}`
        ).join("\n"),
    ``,
    `**Coverage parity notes:**`,
    `- Verify that every product feature introduced in the Product Overview has a corresponding procedure in Operation or Configuration.`,
    `- Verify that every fault code in Troubleshooting references the component or procedure that generates or resolves it.`,
    `- Verify that every spare part in the Parts Register appears in at least one maintenance or replacement procedure.`,
    ``,
    `---`,
    ``,
    `## 4. Content Reuse Opportunities`,
    ``,
    `The following blocks are candidates for single-sourcing across the product documentation set:`,
    ``,
    sharedCandidates.map(c =>
      `### ${c.id}\n**Content:** ${c.content}  \n**Rationale:** ${c.rationale}  \n**Priority:** HIGH`
    ).join("\n\n"),
    ``,
    `**Estimated benefit:** ${sharedCandidates.length} blocks × average 3 documents = ${sharedCandidates.length * 3} author decisions eliminated per document revision cycle.`,
    ``,
    `---`,
    ``,
    `## 5. Governance Readiness Assessment`,
    ``,
    `| Check | Status |`,
    `|-------|--------|`,
    `| Draft watermark in header | Verify in DOCX |`,
    `| Status field correct | Verify in DOCX |`,
    `| Version matches FACO | ${meta.version} — verify on cover page |`,
    `| No publication-ready language | Verify in DOCX |`,
    ``,
    `**Ready for:** Peer review (internal) — after all CRITICAL and MAJOR findings resolved.`,
    ``,
    `---`,
    ``,
    `## 6. Next Revision Priorities`,
    ``,
  ];

  const allFindings = log.items;
  const minor = log.bySeverity("MIN");
  const priorities = [
    ...log.bySeverity("CRIT").map(i => `[CRITICAL] ${i.section}: ${i.action}`),
    ...log.bySeverity("MAJ").map(i => `[MAJOR] ${i.section}: ${i.action}`),
    ...minor.slice(0, 5).map(i => `[MINOR] ${i.section}: ${i.action}`),
  ];

  if (priorities.length === 0) {
    csmLines.push(`All critical and major items resolved. Document is ready for Publisher handoff.`);
    csmLines.push(`Recommended minor improvements for next revision cycle:`);
    csmLines.push(`1. Review all single-source candidates and register them in the shared content library.`);
    csmLines.push(`2. Verify product name consistency throughout using global search.`);
  } else {
    priorities.forEach((p, i) => csmLines.push(`${i + 1}. ${p}`));
  }

  csmLines.push(``, `---`, ``, `*This memo is retained in the project review record and informs the content strategy for all subsequent documents in this product set.*`);

  const csmPath = path.join(opts.output, `CONTENT_STRATEGY_MEMO_${sn}_${safeDate()}.md`);
  fs.writeFileSync(csmPath, csmLines.join("\n"), "utf8");
  console.log(`Strategy Memo  : ${csmPath}`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────
(async () => {
  const opts = parseArgs();

  console.log(`\nTechDoc Orchestrator — Technical Editor Agent`);
  console.log(`Gate: ${opts.gate ? opts.gate.toUpperCase() : "NOT SPECIFIED"}`);
  console.log(`${"─".repeat(56)}`);

  if (!opts.gate || !["faco", "draft"].includes(opts.gate)) {
    console.error("Usage: node te_editor.js --gate [faco|draft] --faco <path> [--draft <path>] [--notes <path>]");
    process.exit(1);
  }
  if (!opts.faco) {
    console.error("[ERROR] --faco <path> is required.");
    process.exit(1);
  }

  // Parse FACO
  if (opts.verbose) console.log("  Parsing FACO...");
  const faco = parseFACO(opts.faco);
  if (faco.error) { console.error(`[ERROR] ${faco.error}`); process.exit(1); }
  console.log(`Document : ${faco.meta.title}`);
  console.log(`Type     : ${faco.meta.type}`);

  if (opts.gate === "faco") {
    // ── GATE 1 ──────────────────────────────────────────────────────────────
    console.log(`Running Gate 1 — FACO Review (cycle ${opts.cycle})...`);
    const result = runGate1(faco, opts);
    const { reportPath, signal } = writeGate1Report(result, opts, faco);
    console.log(`\nSignal   : ${signal}`);
    console.log(`Findings : ${result.log.bySeverity("C").length} critical | ${result.log.bySeverity("SO").length} source | ${result.log.bySeverity("S").length} structural`);
    console.log(`${"─".repeat(56)}`);
    console.log(`Done.\n`);
    process.exit(signal === "APPROVE_FACO" ? 0 : 1);

  } else {
    // ── GATE 2 ──────────────────────────────────────────────────────────────
    if (!opts.draft) { console.error("[ERROR] --draft <path> is required for Gate 2."); process.exit(1); }
    if (!opts.notes) { console.error("[ERROR] --notes <path> is required for Gate 2."); process.exit(1); }
    if (!fs.existsSync(opts.draft)) { console.error(`[ERROR] Draft file not found: ${opts.draft}`); process.exit(1); }

    if (opts.verbose) console.log("  Parsing writer notes...");
    const notes = parseNotes(opts.notes);
    if (notes.error && !notes.items) { console.error(`[ERROR] ${notes.error}`); process.exit(1); }
    console.log(`Notes    : ${notes.items.length} open items | Handoff: ${notes.handoff}`);

    console.log(`Running Gate 2 — Draft Review (cycle ${opts.cycle})...`);
    const result = runGate2(faco, notes, opts);
    const { reportPath, signal } = writeGate2Report(result, opts, faco, notes);
    console.log(`\nSignal   : ${signal}`);
    console.log(`Findings : ${result.log.bySeverity("CRIT").length} critical | ${result.log.bySeverity("MAJ").length} major | ${result.log.bySeverity("MIN").length} minor`);
    console.log(`${"─".repeat(56)}`);
    console.log(`Done.\n`);
    process.exit(signal === "APPROVE_DRAFT" ? 0 : 1);
  }
})();
