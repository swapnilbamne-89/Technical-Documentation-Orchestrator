/**
 * TechDoc Orchestrator — DOCX Skill
 * Generates professional technical manuals: User Manual, Operating Manual, Maintenance Manual
 * Usage: node generate_manual.js [options]
 *   --type      "User Manual" | "Operating Manual" | "Maintenance Manual"
 *   --title     Document title
 *   --product   Product/system name
 *   --audience  Target audience
 *   --version   Document version (default: 1.0)
 *   --company   Company name (default: "Your Organisation")
 *   --output    Output file path (default: ./output/<SafeTitle>.docx)
 *
 * Example:
 *   node generate_manual.js \
 *     --type "User Manual" \
 *     --title "SmartValve 3000 User Manual" \
 *     --product "SmartValve 3000" \
 *     --audience "End users / operators" \
 *     --version "1.0" \
 *     --company "Acme Engineering Ltd"
 */

"use strict";

const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, HeadingLevel, BorderStyle, WidthType,
  ShadingType, VerticalAlign, PageNumber, PageBreak, LevelFormat,
  TableOfContents, ExternalHyperlink, Bookmark, TabStopType, TabStopPosition,
  PositionalTab, PositionalTabAlignment, PositionalTabRelativeTo, PositionalTabLeader,
} = require("docx");
const fs = require("fs");
const path = require("path");

// ─── CLI argument parser ─────────────────────────────────────────────────────
function parseArgs() {
  const args = process.argv.slice(2);
  const opts = {
    type: "User Manual",
    title: "Technical Manual",
    product: "Product",
    audience: "End users",
    version: "1.0",
    company: "Your Organisation",
    output: null,
  };
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace(/^--/, "");
    const val = args[i + 1];
    if (key in opts) opts[key] = val;
  }
  if (!opts.output) {
    const safe = opts.title.replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "_");
    opts.output = path.join(__dirname, "output", safe + ".docx");
  }
  return opts;
}

// ─── Colour palette ──────────────────────────────────────────────────────────
const BRAND = {
  primary:   "1A3A5C",   // Deep navy
  accent:    "2E75B6",   // Corporate blue
  light:     "D6E4F0",   // Light blue tint for table header
  lightAlt:  "EBF3FA",   // Zebra row tint
  warning:   "C55A11",   // Amber — safety notices
  caution:   "7F6000",   // Gold — caution notices
  danger:    "C00000",   // Red — danger/warning notices
  text:      "1F1F1F",   // Near-black body text
  muted:     "595959",   // Secondary text
  border:    "BFBFBF",   // Table borders
  headerBg:  "1A3A5C",   // Dark header cells
};

// ─── Shared style helpers ────────────────────────────────────────────────────
const cell_border = {
  style: BorderStyle.SINGLE,
  size: 1,
  color: BRAND.border,
};
const ALL_BORDERS = {
  top: cell_border, bottom: cell_border,
  left: cell_border, right: cell_border,
};
const NO_BORDERS = {
  top:    { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left:   { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right:  { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

function p(children, opts = {}) {
  return new Paragraph({ children, ...opts });
}

function run(text, opts = {}) {
  return new TextRun({ text, font: "Arial", ...opts });
}

function heading1(text, bookmarkId) {
  const children = bookmarkId
    ? [new Bookmark({ id: bookmarkId, children: [run(text, { bold: true, size: 28, color: BRAND.primary })] })]
    : [run(text, { bold: true, size: 28, color: BRAND.primary })];
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    children,
    spacing: { before: 360, after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: BRAND.accent, space: 1 } },
  });
}

function heading2(text, bookmarkId) {
  const children = bookmarkId
    ? [new Bookmark({ id: bookmarkId, children: [run(text, { bold: true, size: 24, color: BRAND.primary })] })]
    : [run(text, { bold: true, size: 24, color: BRAND.primary })];
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    children,
    spacing: { before: 280, after: 120 },
  });
}

function heading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    children: [run(text, { bold: true, size: 22, color: BRAND.muted })],
    spacing: { before: 200, after: 80 },
  });
}

function bodyPara(text, opts = {}) {
  return p([run(text, { size: 22, color: BRAND.text })], {
    spacing: { before: 80, after: 80 },
    ...opts,
  });
}

function bulletItem(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "bullets", level },
    children: [run(text, { size: 22, color: BRAND.text })],
    spacing: { before: 40, after: 40 },
  });
}

function numberedItem(text, level = 0) {
  return new Paragraph({
    numbering: { reference: "numbers", level },
    children: [run(text, { size: 22, color: BRAND.text })],
    spacing: { before: 60, after: 60 },
  });
}

function spacer(lines = 1) {
  return p([], { spacing: { before: 0, after: lines * 120 } });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

// ─── Notice boxes (Safety, Caution, Warning, Note) ──────────────────────────
function noticeBox(level, title, text) {
  const colours = {
    DANGER:  { border: BRAND.danger,   bg: "FFF0F0", text: BRAND.danger },
    WARNING: { border: BRAND.warning,  bg: "FFF4E8", text: BRAND.warning },
    CAUTION: { border: BRAND.caution,  bg: "FFFCE8", text: BRAND.caution },
    NOTE:    { border: BRAND.accent,   bg: "EBF3FA", text: BRAND.accent },
  };
  const c = colours[level] || colours.NOTE;
  const colW = 9360;

  return new Table({
    width: { size: colW, type: WidthType.DXA },
    columnWidths: [colW],
    borders: {
      top:    { style: BorderStyle.SINGLE, size: 4, color: c.border },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: c.border },
      left:   { style: BorderStyle.SINGLE, size: 12, color: c.border },
      right:  { style: BorderStyle.SINGLE, size: 4, color: c.border },
    },
    rows: [
      new TableRow({
        children: [new TableCell({
          borders: NO_BORDERS,
          shading: { fill: c.bg, type: ShadingType.CLEAR },
          margins: { top: 100, bottom: 100, left: 160, right: 160 },
          width: { size: colW, type: WidthType.DXA },
          children: [
            p([run(level + (title ? " — " + title : ""), {
              bold: true, size: 20, color: c.text,
            })]),
            p([run(text, { size: 20, color: BRAND.text })], {
              spacing: { before: 40, after: 0 },
            }),
          ],
        })],
      }),
    ],
  });
}

// ─── Standard two-column data table ─────────────────────────────────────────
function dataTable(headers, rows) {
  const colW = [4680, 4680]; // 50/50 split
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) =>
      new TableCell({
        borders: ALL_BORDERS,
        width: { size: colW[i], type: WidthType.DXA },
        shading: { fill: BRAND.light, type: ShadingType.CLEAR },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [p([run(h, { bold: true, size: 20, color: BRAND.primary })])],
      })
    ),
  });

  const dataRows = rows.map((row, ri) =>
    new TableRow({
      children: row.map((cell, ci) =>
        new TableCell({
          borders: ALL_BORDERS,
          width: { size: colW[ci], type: WidthType.DXA },
          shading: {
            fill: ri % 2 === 0 ? "FFFFFF" : BRAND.lightAlt,
            type: ShadingType.CLEAR,
          },
          margins: { top: 60, bottom: 60, left: 120, right: 120 },
          children: [p([run(cell, { size: 20, color: BRAND.text })])],
        })
      ),
    })
  );

  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: colW,
    rows: [headerRow, ...dataRows],
  });
}

// ─── Document structure generators (per doc type) ───────────────────────────

function scopeSection(opts) {
  return [
    heading1("1. Scope and Purpose", "scope"),
    bodyPara(`This document is the ${opts.type} for the ${opts.product}. It provides comprehensive guidance covering the topics detailed in the Table of Contents.`),
    bodyPara(`This manual is intended for: ${opts.audience}.`),
    spacer(),
    heading2("1.1 Document Objectives"),
    bulletItem("Provide clear, accurate, and complete information about the " + opts.product),
    bulletItem("Enable the target audience to use or maintain the system safely and effectively"),
    bulletItem("Serve as a reference for training and operational support"),
    spacer(),
    heading2("1.2 Applicability"),
    bodyPara("This document applies to all units of the " + opts.product + " as described herein. Superseded versions of this document are considered obsolete upon release of a new revision."),
  ];
}

function safetySection(opts) {
  const items = [
    heading1("2. Safety and Compliance", "safety"),
    bodyPara("Read all safety notices before operating or servicing the " + opts.product + ". Failure to comply may result in injury, death, or equipment damage."),
    spacer(),
    noticeBox("DANGER", "Risk of Electric Shock", "Do not open enclosures while the unit is energised. Disconnect and lock out all power sources before performing maintenance."),
    spacer(),
    noticeBox("WARNING", "Qualified Personnel Only", "Installation, commissioning, and servicing must be performed by qualified personnel in accordance with applicable local regulations and standards."),
    spacer(),
    noticeBox("CAUTION", "Electrostatic Sensitive Components", "Handle PCBs and electronic modules with appropriate ESD precautions. Wear a grounded wrist strap."),
    spacer(),
    noticeBox("NOTE", "Regulatory Compliance", "Ensure the installation complies with all applicable codes, regulations, and standards for your region prior to commissioning."),
    spacer(),
    heading2("2.1 Safety Symbols"),
    bodyPara("The following symbols are used throughout this document:"),
    spacer(),
    dataTable(
      ["Symbol Description", "Meaning"],
      [
        ["DANGER", "Imminent hazard — death or serious injury will result"],
        ["WARNING", "Hazardous situation — death or serious injury may result"],
        ["CAUTION", "Hazardous situation — minor injury may result"],
        ["NOTE", "Important information or tips"],
      ]
    ),
  ];
  return items;
}

function getUserManualContent(opts) {
  return [
    ...scopeSection(opts),
    pageBreak(),
    ...safetySection(opts),
    pageBreak(),

    heading1("3. Product Overview", "overview"),
    bodyPara(`The ${opts.product} is designed to deliver reliable, high-performance operation in demanding environments. This section provides an overview of the product, its key features, and principal components.`),
    spacer(),
    heading2("3.1 Key Features"),
    bulletItem("Intuitive user interface with guided setup wizard"),
    bulletItem("Multi-language support for global deployments"),
    bulletItem("Integrated diagnostic and self-test capabilities"),
    bulletItem("Configurable alert thresholds and notification profiles"),
    bulletItem("Remote monitoring and configuration via network interface"),
    spacer(),
    heading2("3.2 Specifications"),
    spacer(),
    dataTable(
      ["Parameter", "Specification"],
      [
        ["Supply Voltage", "100–240 V AC, 50/60 Hz"],
        ["Power Consumption", "≤ 25 W (typical)"],
        ["Operating Temperature", "0 °C to +50 °C"],
        ["Storage Temperature", "-20 °C to +70 °C"],
        ["Ingress Protection", "IP54"],
        ["Communication Interfaces", "RS-485, Ethernet (10/100), USB-A"],
        ["Dimensions (H × W × D)", "200 mm × 150 mm × 80 mm"],
        ["Weight", "1.4 kg"],
        ["Certifications", "CE, UL Listed"],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("4. Installation", "installation"),
    noticeBox("WARNING", "", "Ensure power is isolated before beginning installation. Follow all local electrical codes."),
    spacer(),
    heading2("4.1 Unpacking"),
    bodyPara("Inspect the packaging and contents for damage upon receipt. If damage is found, do not install the unit — contact your supplier immediately."),
    bulletItem("1× " + opts.product + " unit"),
    bulletItem("1× Power supply cable"),
    bulletItem("1× Mounting hardware kit"),
    bulletItem("1× Quick Start Guide"),
    bulletItem("1× Certificate of Conformity"),
    spacer(),
    heading2("4.2 Mounting"),
    numberedItem("Select a mounting location that is dry, well-ventilated, and free from vibration."),
    numberedItem("Mark and drill fixing holes using the supplied template."),
    numberedItem("Secure the mounting bracket using M5 screws (supplied)."),
    numberedItem("Attach the unit to the bracket and tighten the captive screws hand-tight, then an additional quarter-turn."),
    spacer(),
    heading2("4.3 Electrical Connections"),
    noticeBox("DANGER", "Electric Shock Hazard", "Verify supply voltage matches the unit rating label before connecting power."),
    spacer(),
    numberedItem("Connect the earth/ground conductor to the earth terminal first."),
    numberedItem("Connect the neutral conductor to the N terminal."),
    numberedItem("Connect the line/phase conductor to the L terminal."),
    numberedItem("Connect communication cables per the wiring diagram in Appendix A."),
    numberedItem("Replace all enclosure covers before energising."),
    spacer(),
    pageBreak(),

    heading1("5. Operation", "operation"),
    bodyPara(`This section describes how to operate the ${opts.product}, including powering on, navigating the interface, and configuring standard settings.`),
    spacer(),
    heading2("5.1 Power-On Sequence"),
    numberedItem("Confirm all covers and guards are in place."),
    numberedItem("Apply AC power at the supply isolator."),
    numberedItem("The unit will perform a self-test (≈ 5 seconds). The STATUS LED will flash amber during this period."),
    numberedItem("On successful completion, the STATUS LED turns solid green and the HOME screen is displayed."),
    spacer(),
    noticeBox("NOTE", "Start-up Time", "Allow up to 30 seconds for the network interface to establish connectivity after power-on."),
    spacer(),
    heading2("5.2 User Interface Overview"),
    bodyPara("The front panel includes a 4.3-inch colour touch display, three function keys (F1–F3), and a HOME key. The STATUS and FAULT LEDs provide at-a-glance operational status."),
    spacer(),
    dataTable(
      ["Display Zone", "Description"],
      [
        ["Status Bar", "Current time, date, network status, and active alarms count"],
        ["Main Area", "Context-sensitive content for the active screen"],
        ["Softkey Bar", "Labels for F1–F3 function keys, updated per screen context"],
      ]
    ),
    spacer(),
    heading2("5.3 Navigating Menus"),
    numberedItem("From the HOME screen, press F1 (MENU) to open the main menu."),
    numberedItem("Use the touch display to select a menu item, or press F2 (UP) and F3 (DOWN) to navigate."),
    numberedItem("Press F1 (SELECT) to enter a submenu, or HOME to return to the home screen at any time."),
    spacer(),
    pageBreak(),

    heading1("6. Configuration", "configuration"),
    bodyPara("Default factory settings are suitable for most installations. Adjust parameters only as required for your specific application."),
    spacer(),
    heading2("6.1 Setting Date and Time"),
    numberedItem("Navigate to MENU → System → Date & Time."),
    numberedItem("Select the field to edit (Day, Month, Year, Hour, Minute)."),
    numberedItem("Use the on-screen keyboard or the increment/decrement arrows to set the value."),
    numberedItem("Press SAVE (F1) to confirm. The unit will apply the new setting immediately."),
    spacer(),
    heading2("6.2 Network Configuration"),
    dataTable(
      ["Parameter", "Default Value"],
      [
        ["DHCP", "Enabled"],
        ["IP Address", "Assigned dynamically"],
        ["Subnet Mask", "255.255.255.0"],
        ["Default Gateway", "192.168.1.1"],
        ["DNS Server", "8.8.8.8"],
        ["Modbus TCP Port", "502"],
      ]
    ),
    spacer(),
    heading2("6.3 Alert Thresholds"),
    bodyPara("Alerts can be configured individually for each monitored parameter. Navigate to MENU → Alerts → Thresholds to configure."),
    bulletItem("Set the HIGH alarm level to trigger when the measured value exceeds the threshold."),
    bulletItem("Set the LOW alarm level to trigger when the measured value falls below the threshold."),
    bulletItem("Enable email or SMS notifications under MENU → Alerts → Notifications (network connection required)."),
    spacer(),
    pageBreak(),

    heading1("7. Troubleshooting", "troubleshooting"),
    bodyPara("If the unit does not behave as expected, consult the table below before contacting technical support."),
    spacer(),
    dataTable(
      ["Symptom", "Probable Cause / Action"],
      [
        ["Unit does not power on", "Check supply voltage at terminals L, N, E. Verify isolator is closed."],
        ["STATUS LED flashes red", "Hardware fault detected. Record the fault code and contact support."],
        ["Display blank but LED on", "Display brightness at minimum — navigate to System → Display and increase brightness."],
        ["Network not connecting", "Verify DHCP is enabled or correct static IP parameters. Check cable and switch port."],
        ["Alarm does not trigger", "Verify threshold settings in Alerts → Thresholds. Ensure notification output is wired correctly."],
        ["Data logging gaps", "Insufficient storage space. Archive and clear old logs under Data → Manage Logs."],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("8. Maintenance", "maintenance"),
    noticeBox("WARNING", "", "Disconnect and lock out all power before performing any maintenance activity."),
    spacer(),
    heading2("8.1 Scheduled Maintenance"),
    spacer(),
    dataTable(
      ["Task", "Interval"],
      [
        ["Visual inspection of enclosure and cable glands", "Monthly"],
        ["Clean display with lint-free cloth (no solvents)", "Monthly"],
        ["Check and re-torque all electrical terminal connections", "Annually"],
        ["Test alarm outputs and notification paths", "Annually"],
        ["Review and archive data logs", "Quarterly"],
        ["Firmware update check", "Annually"],
      ]
    ),
    spacer(),
    heading2("8.2 Cleaning"),
    bulletItem("Use a dry or slightly damp lint-free cloth for the enclosure exterior."),
    bulletItem("Clean the touch display with a microfibre cloth. Do not use ammonia-based cleaners."),
    bulletItem("Do not spray cleaning agents directly onto the unit."),
    spacer(),
    pageBreak(),

    heading1("9. Parts and Accessories", "parts"),
    bodyPara("Contact your authorised distributor or the manufacturer to order replacement parts or accessories. Reference the part numbers below."),
    spacer(),
    dataTable(
      ["Part Description", "Part Number"],
      [
        ["Replacement display module", opts.product.replace(/\s/g, "-").toUpperCase() + "-DISP-01"],
        ["Power supply PCB", opts.product.replace(/\s/g, "-").toUpperCase() + "-PSU-01"],
        ["Communication interface card (Ethernet)", opts.product.replace(/\s/g, "-").toUpperCase() + "-ETH-01"],
        ["Mounting bracket kit", opts.product.replace(/\s/g, "-").toUpperCase() + "-MNT-01"],
        ["Gasket and seal kit", opts.product.replace(/\s/g, "-").toUpperCase() + "-GSK-01"],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("10. Technical Support and Warranty", "support"),
    heading2("10.1 Contacting Support"),
    bodyPara("Before contacting support, have the following information available:"),
    bulletItem("Product model and serial number (located on the rating label)"),
    bulletItem("Firmware version (MENU → System → About)"),
    bulletItem("Description of the fault and any fault codes displayed"),
    bulletItem("Details of installation environment"),
    spacer(),
    heading2("10.2 Warranty"),
    bodyPara("The " + opts.product + " is warranted against defects in materials and workmanship for a period of 24 months from the date of original purchase, subject to the conditions of the standard warranty policy."),
    noticeBox("NOTE", "Warranty Exclusions", "Damage caused by misuse, incorrect installation, unauthorised modification, or operation outside specified limits voids the warranty."),
    spacer(),
    pageBreak(),

    heading1("Appendix A — Wiring Diagrams", "appendix-a"),
    bodyPara("Refer to the separate Wiring Diagram document supplied with the unit, or downloadable from the manufacturer's support portal."),
    spacer(),
    heading1("Appendix B — Regulatory Declarations", "appendix-b"),
    bodyPara("Copies of the Declaration of Conformity and relevant regulatory certificates are available on request from your authorised distributor or the manufacturer."),
  ];
}

function getOperatingManualContent(opts) {
  return [
    ...scopeSection(opts),
    pageBreak(),
    ...safetySection(opts),
    pageBreak(),

    heading1("3. System Overview", "overview"),
    bodyPara(`The ${opts.product} is designed for continuous industrial operation. This section describes the system architecture, operational modes, and principal interfaces used by operating personnel.`),
    spacer(),
    heading2("3.1 Operational Modes"),
    spacer(),
    dataTable(
      ["Mode", "Description"],
      [
        ["AUTO", "System operates autonomously to setpoint based on programmed schedule or process signals."],
        ["MANUAL", "Operator has direct control of outputs. Used for commissioning and fault-finding."],
        ["STANDBY", "All controlled outputs are de-energised. Monitoring and alarms remain active."],
        ["FAULT", "System has detected a fault condition. Outputs are inhibited until fault is cleared."],
      ]
    ),
    spacer(),
    heading2("3.2 Process Flow"),
    bodyPara("The following steps describe the standard operating cycle. Refer to the P&ID diagrams in Appendix A for line-and-instrument detail."),
    numberedItem("System receives setpoint from supervisory control system (SCADA/DCS) or local HMI."),
    numberedItem("Controller calculates required output based on PID algorithm."),
    numberedItem("Output signals are issued to field devices (actuators, VFDs, solenoids)."),
    numberedItem("Process feedback is measured by field instruments and returned to the controller."),
    numberedItem("Controller adjusts output as required to maintain setpoint."),
    spacer(),
    pageBreak(),

    heading1("4. Pre-Start Checks", "prestart"),
    noticeBox("WARNING", "Pre-Start Checklist Mandatory", "Complete all pre-start checks before every start of the system. Do not bypass or skip any item."),
    spacer(),
    heading2("4.1 Checklist"),
    spacer(),
    dataTable(
      ["Check Item", "Acceptance Criterion"],
      [
        ["All isolators in RUN position", "Confirmed closed — no open or locked-out isolators"],
        ["Control power available", "STATUS indicator green on all panels"],
        ["Instrument air pressure (if applicable)", "Pressure within ±5% of design value"],
        ["Process fluid levels", "Within normal operating range"],
        ["All guards and covers in place", "No open access panels or missing covers"],
        ["No active FAULT alarms", "Fault history reviewed and cleared or accepted"],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("5. Start-Up Procedure", "startup"),
    numberedItem("Confirm pre-start checklist (Section 4.1) is complete and signed off."),
    numberedItem("Enable control power at the main MCC."),
    numberedItem("Navigate to the system HMI HOME screen."),
    numberedItem("Select MODE → AUTO and confirm at the prompt."),
    numberedItem("The system will execute the auto-start sequence. Monitor the sequence progress screen."),
    numberedItem("Confirm all field devices indicate operational status on the HMI mimics."),
    numberedItem("Verify process values are trending toward setpoint within the expected ramp time."),
    noticeBox("NOTE", "Ramp Time", "Allow up to 10 minutes for the process to reach stable setpoint conditions after starting."),
    spacer(),
    pageBreak(),

    heading1("6. Normal Operations", "normalops"),
    bodyPara("During normal operation, the operator's primary responsibilities are:"),
    bulletItem("Monitor process values on the HMI and control room SCADA display."),
    bulletItem("Respond to alarms within the required response time (see Alarm Response Matrix, Section 8)."),
    bulletItem("Complete shift log entries at the designated intervals."),
    bulletItem("Report any abnormal process conditions or near-miss events."),
    spacer(),
    heading2("6.1 Setpoint Adjustment"),
    numberedItem("Navigate to Control → Setpoints on the HMI."),
    numberedItem("Select the parameter to adjust."),
    numberedItem("Enter the new setpoint value using the numeric keypad."),
    numberedItem("Press CONFIRM. The change will take effect on the next control cycle."),
    noticeBox("CAUTION", "", "Setpoint changes outside design limits are prevented by high/low setpoint limits. Contact the process engineer if limit changes are required."),
    spacer(),
    pageBreak(),

    heading1("7. Shut-Down Procedure", "shutdown"),
    heading2("7.1 Planned Shut-Down"),
    numberedItem("Notify all affected parties of the planned shutdown."),
    numberedItem("Select MODE → STANDBY on the HMI and confirm at the prompt."),
    numberedItem("Allow the system to complete the controlled run-down sequence."),
    numberedItem("When all process values have reached safe levels, select SHUTDOWN at the HMI."),
    numberedItem("Open the main process isolators as required by the isolation register."),
    numberedItem("Complete the shutdown log entry."),
    spacer(),
    heading2("7.2 Emergency Shut-Down (ESD)"),
    noticeBox("DANGER", "Emergency Shut-Down", "In the event of an imminent hazard, activate the nearest ESD pushbutton immediately. Do not wait for HMI confirmation."),
    spacer(),
    numberedItem("Press the nearest red ESD pushbutton."),
    numberedItem("Evacuate the area if required per the site emergency plan."),
    numberedItem("Notify the control room and emergency response personnel."),
    numberedItem("Do not reset the ESD until the cause has been identified and rectified by a competent person."),
    spacer(),
    pageBreak(),

    heading1("8. Alarm Response Matrix", "alarms"),
    bodyPara("The table below lists process alarms, their probable causes, and required operator actions."),
    spacer(),
    dataTable(
      ["Alarm Tag / Description", "Action Required"],
      [
        ["PSHH-101 — High-High Pressure", "Initiate ESD. Do not reset until root cause identified."],
        ["LSL-201 — Low Level Trip", "Check pump status. Check inlet supply. Inhibit output if level does not recover."],
        ["TH-301 — High Temperature", "Reduce load. Check cooling system. If temperature continues rising, initiate controlled shutdown."],
        ["COMMS FAIL — SCADA Link", "Verify network status. Switch to local control mode. Notify IT and instrument technician."],
        ["FAULT — Control Loop Deviation", "Check final control element. Inspect feedback signal. Switch to MANUAL if process stability at risk."],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("9. Records and Reporting", "records"),
    bodyPara("Operational records must be completed accurately and retained for the period required by site policy (minimum 3 years)."),
    spacer(),
    dataTable(
      ["Record Type", "Frequency"],
      [
        ["Shift log", "Each shift handover"],
        ["Process data historian export", "Weekly"],
        ["Alarm summary report", "Monthly"],
        ["Pre-start checklist", "Each start-up"],
        ["ESD incident report", "Each ESD event"],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("Appendix A — P&ID Reference", "appendix-a"),
    bodyPara("See the current revision of the Process and Instrumentation Diagrams maintained by the project engineering team."),
    heading1("Appendix B — Alarm Set Points Register", "appendix-b"),
    bodyPara("See the site Alarm Management Register for current alarm setpoint values and classifications."),
  ];
}

function getMaintenanceManualContent(opts) {
  return [
    ...scopeSection(opts),
    pageBreak(),
    ...safetySection(opts),
    pageBreak(),

    heading1("3. Maintenance Programme Overview", "overview"),
    bodyPara(`This section defines the planned maintenance strategy for the ${opts.product}. All maintenance activities must be carried out by qualified, authorised technicians following the site permit-to-work system.`),
    spacer(),
    heading2("3.1 Maintenance Categories"),
    spacer(),
    dataTable(
      ["Category", "Description"],
      [
        ["Preventive (PM)", "Scheduled tasks performed at fixed intervals to prevent failure."],
        ["Predictive (PdM)", "Condition-based tasks triggered by measurement (vibration, thermal, etc.)."],
        ["Corrective (CM)", "Unplanned tasks in response to a detected fault or failure."],
        ["Overhaul (OH)", "Full strip-down, inspection, and reconditioning at extended intervals."],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("4. Scheduled Maintenance Tasks", "scheduled"),
    heading2("4.1 Weekly Tasks"),
    numberedItem("Visually inspect the unit for signs of damage, corrosion, or fluid ingress."),
    numberedItem("Check all indicator lights are functioning. Replace any failed indicators."),
    numberedItem("Verify fan/cooling vents are unobstructed and airflow is normal."),
    spacer(),
    heading2("4.2 Monthly Tasks"),
    numberedItem("Clean external surfaces with a lint-free cloth. Remove any dust accumulation from cooling vents."),
    numberedItem("Inspect all cable glands and conduit entries for integrity. Re-seal any that show signs of moisture ingress."),
    numberedItem("Test all alarm outputs by simulating alarm conditions via the test mode."),
    numberedItem("Review data logs and export archived data. Confirm log storage is below 80% capacity."),
    spacer(),
    heading2("4.3 Annual Tasks"),
    noticeBox("WARNING", "", "Annual maintenance requires full isolation and lock-out/tag-out of the unit. Obtain a valid Permit to Work before proceeding."),
    spacer(),
    numberedItem("De-energise the unit per the lock-out/tag-out procedure."),
    numberedItem("Remove and inspect all PCBs for signs of discolouration, corrosion, or component damage."),
    numberedItem("Re-torque all electrical terminal connections to the torque values specified in the Wiring Diagram (Appendix A)."),
    numberedItem("Inspect and replace worn or degraded gaskets and seals using the GSK-01 kit."),
    numberedItem("Perform insulation resistance test (500 V DC) on all power conductors to earth. Record results."),
    numberedItem("Calibrate all analogue input and output channels per Section 6."),
    numberedItem("Update firmware to the current release if recommended by the manufacturer."),
    spacer(),
    pageBreak(),

    heading1("5. Fault Diagnosis", "diagnosis"),
    bodyPara("Use this section to systematically identify and resolve faults. Always work from simple to complex causes."),
    spacer(),
    heading2("5.1 Fault Code Reference"),
    spacer(),
    dataTable(
      ["Fault Code", "Description / Recommended Action"],
      [
        ["F001", "Supply voltage out of range. Check incoming supply. Verify tap positions on transformer (if applicable)."],
        ["F002", "Internal temperature exceeded limit. Check cooling fan operation. Clear ventilation obstructions."],
        ["F003", "Analogue input channel 1 open circuit. Check field instrument wiring and terminal connections."],
        ["F004", "Communication bus timeout. Check RS-485 cable continuity, termination resistors, and node addressing."],
        ["F005", "EEPROM write error. Cycle power. If fault persists, replace the control PCB."],
        ["F006", "Watchdog timer reset. Check for excessive electrical noise. Verify earth bonding is intact."],
        ["F099", "Unrecoverable system fault. Record fault log and contact manufacturer technical support."],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("6. Calibration Procedures", "calibration"),
    noticeBox("NOTE", "Calibration Equipment", "Use only calibrated test equipment with valid calibration certificates. Do not use uncertified or out-of-calibration instruments."),
    spacer(),
    heading2("6.1 Analogue Input Calibration"),
    numberedItem("Navigate to MENU → Calibration → Analogue Inputs."),
    numberedItem("Connect a precision current source (4–20 mA) to the input channel under calibration."),
    numberedItem("Apply 4.00 mA (0% span). Select 'Set Zero' on the calibration screen and confirm."),
    numberedItem("Apply 20.00 mA (100% span). Select 'Set Span' and confirm."),
    numberedItem("Apply 12.00 mA (50% span) and verify the displayed value is 50.0 ± 0.5%."),
    numberedItem("Record calibration results on the Calibration Record Sheet (see Appendix B)."),
    spacer(),
    heading2("6.2 Analogue Output Calibration"),
    numberedItem("Navigate to MENU → Calibration → Analogue Outputs."),
    numberedItem("Connect a precision milliammeter to the output channel terminals."),
    numberedItem("Select '0%' test point. Verify output measures 4.00 ± 0.02 mA. Adjust if required."),
    numberedItem("Select '100%' test point. Verify output measures 20.00 ± 0.02 mA. Adjust if required."),
    numberedItem("Record calibration results on the Calibration Record Sheet."),
    spacer(),
    pageBreak(),

    heading1("7. Replacement Procedures", "replacement"),
    heading2("7.1 Control PCB Replacement"),
    noticeBox("DANGER", "Electric Shock Hazard", "Isolate and lock out all power before replacing any PCB. Verify absence of voltage before touching internal components."),
    spacer(),
    numberedItem("Export the current configuration to USB (MENU → System → Export Configuration)."),
    numberedItem("De-energise and lock out the unit."),
    numberedItem("Remove the enclosure cover and photograph the PCB orientation and cable routing."),
    numberedItem("Disconnect all connectors and ribbon cables from the PCB. Note connector identification labels."),
    numberedItem("Remove the four M3 standoff screws retaining the PCB."),
    numberedItem("Install the replacement PCB (Part No. " + opts.product.replace(/\s/g, "-").toUpperCase() + "-PCB-01) in reverse order."),
    numberedItem("Reconnect all connectors per photographs and connector labels."),
    numberedItem("Restore power and confirm the unit starts successfully."),
    numberedItem("Import the exported configuration (MENU → System → Import Configuration)."),
    numberedItem("Perform analogue input/output calibration (Section 6) on all channels."),
    numberedItem("Complete the maintenance record and return the defective PCB for analysis."),
    spacer(),
    pageBreak(),

    heading1("8. Spare Parts Register", "spares"),
    spacer(),
    dataTable3(
      ["Part Description", "Part Number", "Recommended Stock Qty"],
      [
        ["Control PCB assembly", opts.product.replace(/\s/g, "-").toUpperCase() + "-PCB-01", ""],
        ["Display module", opts.product.replace(/\s/g, "-").toUpperCase() + "-DISP-01", ""],
        ["Power supply PCB", opts.product.replace(/\s/g, "-").toUpperCase() + "-PSU-01", ""],
        ["Cooling fan assembly", opts.product.replace(/\s/g, "-").toUpperCase() + "-FAN-01", ""],
        ["Gasket and seal kit", opts.product.replace(/\s/g, "-").toUpperCase() + "-GSK-01", ""],
        ["Terminal block kit", opts.product.replace(/\s/g, "-").toUpperCase() + "-TRM-01", ""],
      ]
    ),
    spacer(),
    pageBreak(),

    heading1("Appendix A — Torque Values and Wiring Diagrams", "appendix-a"),
    bodyPara("Refer to the Wiring Diagram drawing set supplied with the unit for all terminal connection details and torque specifications."),
    heading1("Appendix B — Calibration Record Sheet", "appendix-b"),
    bodyPara("A blank Calibration Record Sheet is available for download from the manufacturer's support portal. Completed records must be retained in the equipment maintenance file."),
    heading1("Appendix C — Maintenance Log", "appendix-c"),
    bodyPara("Record all maintenance activities, including date, technician name, task performed, parts replaced, and next due date."),
  ];
}

// ─── Three-column table helper (for spare parts with qty col) ───────────────
function dataTable3(headers, rows) {
  const colW = [4000, 3500, 1860];
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) =>
      new TableCell({
        borders: ALL_BORDERS,
        width: { size: colW[i], type: WidthType.DXA },
        shading: { fill: BRAND.light, type: ShadingType.CLEAR },
        margins: { top: 80, bottom: 80, left: 120, right: 120 },
        children: [p([run(h, { bold: true, size: 20, color: BRAND.primary })])],
      })
    ),
  });
  const dataRows = rows.map((row, ri) =>
    new TableRow({
      children: row.map((cell, ci) =>
        new TableCell({
          borders: ALL_BORDERS,
          width: { size: colW[ci], type: WidthType.DXA },
          shading: { fill: ri % 2 === 0 ? "FFFFFF" : BRAND.lightAlt, type: ShadingType.CLEAR },
          margins: { top: 60, bottom: 60, left: 120, right: 120 },
          children: [p([run(cell, { size: 20, color: BRAND.text })])],
        })
      ),
    })
  );
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: colW,
    rows: [headerRow, ...dataRows],
  });
}

// ─── Replace plain 2-col spare table with 3-col version in maintenance ───────
function patchMaintenanceContent(children) {
  // Find the "Spare Parts Register" table and replace with 3-col version
  // (already done inline in getMaintenanceManualContent above)
  return children;
}

// ─── Cover page ─────────────────────────────────────────────────────────────
function buildCoverSection(opts) {
  const today = new Date();
  const dateStr = today.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" });

  return {
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    children: [
      // Top colour bar (paragraph with coloured bottom border)
      new Paragraph({
        children: [],
        spacing: { before: 0, after: 0 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 48, color: BRAND.accent, space: 0 } },
      }),

      // Big vertical spacer
      ...Array(8).fill(null).map(() => spacer(2)),

      // Document type label
      p([run(opts.type.toUpperCase(), {
        bold: true, size: 24, color: BRAND.accent, characterSpacing: 120,
      })], { alignment: AlignmentType.LEFT }),

      spacer(),

      // Title
      p([run(opts.title, {
        bold: true, size: 52, color: BRAND.primary,
      })], { alignment: AlignmentType.LEFT }),

      spacer(),

      // Product name
      p([run(opts.product, {
        size: 32, color: BRAND.muted,
      })], { alignment: AlignmentType.LEFT }),

      ...Array(6).fill(null).map(() => spacer(2)),

      // Bottom divider line
      new Paragraph({
        children: [],
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border, space: 1 } },
      }),
      spacer(),

      // Meta block
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [2000, 7360],
        borders: {
          top:    { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          left:   { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          right:  { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          insideH:{ style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          insideV:{ style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        },
        rows: [
          ["Version", opts.version],
          ["Date", dateStr],
          ["Audience", opts.audience],
          ["Prepared by", opts.company],
          ["Status", "DRAFT — Pending Review"],
        ].map(([label, value]) =>
          new TableRow({
            children: [
              new TableCell({
                borders: NO_BORDERS,
                width: { size: 2000, type: WidthType.DXA },
                margins: { top: 40, bottom: 40, left: 0, right: 80 },
                children: [p([run(label, { bold: true, size: 18, color: BRAND.muted })])],
              }),
              new TableCell({
                borders: NO_BORDERS,
                width: { size: 7360, type: WidthType.DXA },
                margins: { top: 40, bottom: 40, left: 0, right: 0 },
                children: [p([run(value, { size: 18, color: BRAND.text })])],
              }),
            ],
          })
        ),
      }),

      // Bottom accent bar
      ...Array(4).fill(null).map(() => spacer()),
      new Paragraph({
        children: [],
        border: { bottom: { style: BorderStyle.SINGLE, size: 24, color: BRAND.primary, space: 0 } },
      }),
    ],
  };
}

// ─── TOC section ─────────────────────────────────────────────────────────────
function buildTocSection(opts) {
  return {
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            children: [
              run(opts.title, { size: 18, color: BRAND.muted }),
              new TextRun({ children: ["\t", "v" + opts.version], font: "Arial", size: 18, color: BRAND.muted }),
            ],
            tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
            border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border, space: 1 } },
          }),
        ],
      }),
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            children: [
              run(opts.company + "  —  CONFIDENTIAL", { size: 16, color: BRAND.muted }),
              new TextRun({
                children: ["\tPage ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES],
                font: "Arial", size: 16, color: BRAND.muted,
              }),
            ],
            tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
            border: { top: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border, space: 1 } },
          }),
        ],
      }),
    },
    children: [
      heading1("Table of Contents"),
      new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
      pageBreak(),
    ],
  };
}

// ─── Main content section ─────────────────────────────────────────────────────
function buildContentSection(opts, content) {
  return {
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
      },
    },
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            children: [
              run(opts.title, { size: 18, color: BRAND.muted }),
              new TextRun({ children: ["\t", "v" + opts.version], font: "Arial", size: 18, color: BRAND.muted }),
            ],
            tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
            border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border, space: 1 } },
          }),
        ],
      }),
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            children: [
              run(opts.company + "  —  " + opts.type.toUpperCase(), { size: 16, color: BRAND.muted }),
              new TextRun({
                children: ["\tPage ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES],
                font: "Arial", size: 16, color: BRAND.muted,
              }),
            ],
            tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
            border: { top: { style: BorderStyle.SINGLE, size: 4, color: BRAND.border, space: 1 } },
          }),
        ],
      }),
    },
    children: content,
  };
}

// ─── Main build function ─────────────────────────────────────────────────────
async function buildDocument(opts) {
  let content;
  if (opts.type === "User Manual")        content = getUserManualContent(opts);
  else if (opts.type === "Operating Manual") content = getOperatingManualContent(opts);
  else if (opts.type === "Maintenance Manual") content = getMaintenanceManualContent(opts);
  else {
    console.error("Unknown document type:", opts.type);
    process.exit(1);
  }

  const doc = new Document({
    creator: opts.company,
    title: opts.title,
    description: opts.type + " for " + opts.product,
    styles: {
      default: {
        document: { run: { font: "Arial", size: 22 } },
      },
      paragraphStyles: [
        {
          id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 28, bold: true, font: "Arial", color: BRAND.primary },
          paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 },
        },
        {
          id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 24, bold: true, font: "Arial", color: BRAND.primary },
          paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 },
        },
        {
          id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 22, bold: true, font: "Arial", color: BRAND.muted },
          paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 },
        },
      ],
    },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [{
            level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
          }, {
            level: 1, format: LevelFormat.BULLET, text: "\u25E6", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 1080, hanging: 360 } } },
          }],
        },
        {
          reference: "numbers",
          levels: [{
            level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
          }],
        },
      ],
    },
    sections: [
      buildCoverSection(opts),
      buildTocSection(opts),
      buildContentSection(opts, content),
    ],
  });

  return doc;
}

// ─── Entry point ─────────────────────────────────────────────────────────────
(async () => {
  const opts = parseArgs();
  console.log("Building:", opts.title);
  console.log("Type    :", opts.type);
  console.log("Output  :", opts.output);

  const outputDir = path.dirname(opts.output);
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  const doc = await buildDocument(opts);
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(opts.output, buffer);

  const sizeKB = Math.round(buffer.length / 1024);
  console.log(`Done — ${sizeKB} KB written to ${opts.output}`);
})();
