========================================================
FULL ANNOTATED CONTENT OUTLINE (FACO)
========================================================
Document Title  : SmartValve 3000 User Manual
Document Type   : User Manual
Product / System: SmartValve 3000
Target Audience : End users / operators
Prepared by     : Researcher Agent
Date            : 2024-06-15
Sources Used    : 4 files
Conflicts found : 1 — see CONFLICT entries
Tier 2 gaps     : 2 — see GAP:NON-CRITICAL entries
Handoff status  : APPROVED FOR WRITER

========================================================
SOURCE INVENTORY (final)
========================================================
| # | Filename | Format | Priority | Status |
|---|----------|--------|----------|--------|
| 1 | SmartValve_Spec_v2.pdf | PDF | Engineering spec | Readable |
| 2 | SmartValve_InstallGuide.docx | DOCX | Reference | Readable |
| 3 | BOM_Rev3.xlsx | XLSX | BOM | Readable |
| 4 | ChangeLog_2024.md | MD | Jira/change | Readable |

========================================================
CONTENT OUTLINE
========================================================

────────────────────────────────────────────────────────
H1: Scope and Purpose
────────────────────────────────────────────────────────
PURPOSE
  This section defines the scope, intended audience, and objectives of the SmartValve 3000 User Manual to orient the reader before use.

CONTENT NOTES
  • Manual covers installation, operation, configuration, troubleshooting, and maintenance of the SmartValve 3000.
    [SRC:SmartValve_Spec_v2.pdf | p.1 | spec]
  • Intended for end users and operators in industrial environments.
    [SRC:SmartValve_Spec_v2.pdf | p.1 | spec]
  • Supersedes all prior SmartValve 2000 series documentation.
    [SRC:ChangeLog_2024.md | sec.1 | change]

VERBATIM DATA (copy exactly — do not paraphrase)

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)

FLAGS

FIGURES REQUIRED

H2 SUBSECTIONs
  └─ H2: Document Objectives
  └─ H2: Applicability

────────────────────────────────────────────────────────
H1: Safety and Compliance
────────────────────────────────────────────────────────
PURPOSE
  This section presents all safety classifications, hazard notices, and safety symbols applicable to the SmartValve 3000, which must be read before installation or operation begins.

CONTENT NOTES
  • Unit must be installed by qualified personnel only.
    [SRC:SmartValve_Spec_v2.pdf | p.2 | spec]
  • Disconnect and lock out all power before opening the enclosure.
    [SRC:SmartValve_InstallGuide.docx | sec.2 | reference]
  • ESD precautions required when handling PCBs.
    [SRC:SmartValve_Spec_v2.pdf | p.2 | spec]
  • Complies with CE and UL standards.
    [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)
  ⛔ DANGER — Risk of electric shock. Contact with energised terminals causes death or serious injury. Disconnect and lock out all power before opening the enclosure.
  ⚠ WARNING — Qualified personnel only. Installation and servicing by unqualified persons may cause injury or death.
  • CAUTION — ESD sensitive components. Wear a grounded wrist strap when handling PCBs.
  ℹ NOTE — Ensure installation complies with all applicable local regulations before commissioning.

FLAGS

FIGURES REQUIRED
  • Table: Safety symbols and meanings (4 rows minimum)

H2 SUBSECTIONs
  └─ H2: Safety Symbols

────────────────────────────────────────────────────────
H1: Product Overview
────────────────────────────────────────────────────────
PURPOSE
  This section describes the SmartValve 3000, its key features, and its principal technical specifications to give the reader a clear understanding of the product before installation.

CONTENT NOTES
  • Designed for reliable high-performance operation in industrial environments.
    [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  • Intuitive touch interface with guided setup wizard.
    [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  • Integrated diagnostic and self-test on power-on.
    [SRC:SmartValve_Spec_v2.pdf | p.4 | spec]
  • Remote monitoring via Ethernet interface.
    [SRC:SmartValve_Spec_v2.pdf | p.4 | spec]
  • Configurable alert thresholds and notification profiles.
    [SRC:SmartValve_Spec_v2.pdf | p.4 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)
  Supply Voltage : 100–240 V AC, 50/60 Hz   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Power Consumption : ≤ 25 W (typical)   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Operating Temperature : 0 °C to +50 °C   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Storage Temperature : -20 °C to +70 °C   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Ingress Protection : IP54   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Communication Interfaces : RS-485, Ethernet (10/100), USB-A   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Dimensions (H × W × D) : 200 mm × 150 mm × 80 mm   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Weight : 1.4 kg   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]
  Certifications : CE, UL Listed   [SRC:SmartValve_Spec_v2.pdf | p.3 | spec]

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)

FLAGS

FIGURES REQUIRED

H2 SUBSECTIONs
  └─ H2: Key Features
  └─ H2: Specifications

────────────────────────────────────────────────────────
H1: Installation
────────────────────────────────────────────────────────
PURPOSE
  This section provides step-by-step instructions for unpacking, mounting, and making electrical connections for the SmartValve 3000.

CONTENT NOTES
  • Inspect packaging for damage on receipt.
    [SRC:SmartValve_InstallGuide.docx | sec.3 | reference]
  • Packing list: unit, power cable, mounting hardware kit, Quick Start Guide, Certificate of Conformity.
    [SRC:BOM_Rev3.xlsx | Sheet:Packing | bom]
  • Mount in dry, well-ventilated location free from vibration.
    [SRC:SmartValve_InstallGuide.docx | sec.4 | reference]
  • Fix with M5 screws using supplied template.
    [SRC:SmartValve_InstallGuide.docx | sec.4 | reference]
  • Connect earth first, then neutral, then line.
    [SRC:SmartValve_InstallGuide.docx | sec.5 | reference]

VERBATIM DATA (copy exactly — do not paraphrase)
  Earth terminal torque : 2.5 Nm   [SRC:SmartValve_InstallGuide.docx | sec.5 | reference]

PROCEDURE SKELETON (numbered steps for the Writer to expand)
  1. Inspect the packaging and contents for damage on receipt. [SRC:SmartValve_InstallGuide.docx | sec.3]
  2. Select a mounting location that is dry, well-ventilated, and free from vibration. [SRC:SmartValve_InstallGuide.docx | sec.4]
  3. Mark and drill fixing holes using the supplied template. [SRC:SmartValve_InstallGuide.docx | sec.4]
  4. Secure the mounting bracket using M5 screws. [SRC:SmartValve_InstallGuide.docx | sec.4]
  5. Attach the unit to the bracket and tighten captive screws. [SRC:SmartValve_InstallGuide.docx | sec.4]
  6. Connect the earth conductor to the earth terminal first. Torque to 2.5 Nm. [SRC:SmartValve_InstallGuide.docx | sec.5]
  7. Connect the neutral conductor to the N terminal. [SRC:SmartValve_InstallGuide.docx | sec.5]
  8. Connect the line conductor to the L terminal. [SRC:SmartValve_InstallGuide.docx | sec.5]
  9. Replace all enclosure covers before applying power. [SRC:SmartValve_InstallGuide.docx | sec.5]

NOTICE REQUIREMENTS (safety notices the Writer must include)
  ⛔ DANGER — Risk of electric shock. Verify supply voltage matches the unit rating label before connecting power.
  ⚠ WARNING — Isolate and lock out power before beginning electrical connections.

FLAGS
  [CONFLICT]
    Topic: Conductor cross-section — line and neutral terminals
    Source A: SmartValve_Spec_v2.pdf p.5 → 1.5 mm²
    Source B: SmartValve_InstallGuide.docx sec.5 → 2.5 mm²
    Resolution: ESCALATE — Technical Writer must confirm correct value with engineering team.

FIGURES REQUIRED
  • Diagram: Mounting dimensions and fixing hole pattern (from drawing in spec PDF p.6)
  • Diagram: Wiring terminal layout (L, N, E designations)

H2 SUBSECTIONs
  └─ H2: Unpacking
  └─ H2: Mounting
  └─ H2: Electrical Connections

────────────────────────────────────────────────────────
H1: Operation
────────────────────────────────────────────────────────
PURPOSE
  This section describes how to power on the SmartValve 3000, navigate the user interface, and use the main operating functions.

CONTENT NOTES
  • STATUS LED flashes amber during 5-second self-test on power-on.
    [SRC:SmartValve_Spec_v2.pdf | p.7 | spec]
  • STATUS LED turns solid green on successful start.
    [SRC:SmartValve_Spec_v2.pdf | p.7 | spec]
  • Front panel: 4.3-inch colour touch display, three function keys (F1–F3), HOME key.
    [SRC:SmartValve_Spec_v2.pdf | p.8 | spec]
  • Network interface requires up to 30 seconds after power-on to establish connectivity.
    [SRC:SmartValve_Spec_v2.pdf | p.7 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)
  Display size : 4.3-inch colour touch display   [SRC:SmartValve_Spec_v2.pdf | p.8 | spec]
  Function keys : F1, F2, F3 + HOME key   [SRC:SmartValve_Spec_v2.pdf | p.8 | spec]
  Self-test duration : approximately 5 seconds   [SRC:SmartValve_Spec_v2.pdf | p.7 | spec]
  Network connectivity time : up to 30 seconds after power-on   [SRC:SmartValve_Spec_v2.pdf | p.7 | spec]

PROCEDURE SKELETON (numbered steps for the Writer to expand)
  1. Confirm all covers and guards are in place. [SRC:SmartValve_InstallGuide.docx | sec.6]
  2. Apply AC power at the supply isolator. [SRC:SmartValve_InstallGuide.docx | sec.6]
  3. Wait for the self-test to complete (approximately 5 seconds). [SRC:SmartValve_Spec_v2.pdf | p.7]
  4. Verify the STATUS LED is solid green and the HOME screen is displayed. [SRC:SmartValve_Spec_v2.pdf | p.7]

NOTICE REQUIREMENTS (safety notices the Writer must include)
  ℹ NOTE — Allow up to 30 seconds for the network interface to establish connectivity after power-on.

FLAGS

FIGURES REQUIRED
  • Table: Display zone descriptions (Status Bar, Main Area, Softkey Bar)

H2 SUBSECTIONs
  └─ H2: Power-On Sequence
  └─ H2: User Interface Overview
  └─ H2: Navigating Menus

────────────────────────────────────────────────────────
H1: Configuration
────────────────────────────────────────────────────────
PURPOSE
  This section describes how to configure the SmartValve 3000 settings, including date and time, network parameters, and alert thresholds.

CONTENT NOTES
  • Default factory settings are suitable for most installations.
    [SRC:SmartValve_Spec_v2.pdf | p.9 | spec]
  • Network defaults to DHCP-enabled.
    [SRC:SmartValve_Spec_v2.pdf | p.9 | spec]
  • Alert thresholds are configurable per monitored parameter.
    [SRC:SmartValve_Spec_v2.pdf | p.10 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)
  DHCP : Enabled (default)   [SRC:SmartValve_Spec_v2.pdf | p.9 | spec]
  Default Gateway : 192.168.1.1   [SRC:SmartValve_Spec_v2.pdf | p.9 | spec]
  DNS Server : 8.8.8.8   [SRC:SmartValve_Spec_v2.pdf | p.9 | spec]
  Modbus TCP Port : 502   [SRC:SmartValve_Spec_v2.pdf | p.9 | spec]

PROCEDURE SKELETON (numbered steps for the Writer to expand)
  1. Navigate to MENU → System → Date & Time. [SRC:SmartValve_Spec_v2.pdf | p.9]
  2. Select the field to edit (Day, Month, Year, Hour, Minute). [SRC:SmartValve_Spec_v2.pdf | p.9]
  3. Use the on-screen keyboard or increment/decrement arrows to set the value. [SRC:SmartValve_Spec_v2.pdf | p.9]
  4. Press SAVE (F1) to confirm. [SRC:SmartValve_Spec_v2.pdf | p.9]

NOTICE REQUIREMENTS (safety notices the Writer must include)
  • CAUTION — Change setpoint limits only with approval from the process engineer.

FLAGS
  [GAP:NON-CRITICAL]
    Section: 6.2 Network Configuration
    Missing: Subnet mask default value
    Placeholder for Writer: [SUBNET MASK — CONFIRM WITH NETWORK TEAM]
    Suggested resolution: Network configuration sheet or IT department

FIGURES REQUIRED
  • Table: Network default parameters (6 rows)

H2 SUBSECTIONs
  └─ H2: Setting Date and Time
  └─ H2: Network Configuration
  └─ H2: Alert Thresholds

────────────────────────────────────────────────────────
H1: Troubleshooting
────────────────────────────────────────────────────────
PURPOSE
  This section provides a symptom-based troubleshooting table to help the operator identify and resolve common issues with the SmartValve 3000.

CONTENT NOTES
  • Check supply voltage and isolator status first.
    [SRC:SmartValve_InstallGuide.docx | sec.7 | reference]
  • Fault codes displayed on screen during FAULT mode.
    [SRC:SmartValve_Spec_v2.pdf | p.11 | spec]
  • Display brightness may cause blank-screen appearance.
    [SRC:SmartValve_Spec_v2.pdf | p.11 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)

FLAGS

FIGURES REQUIRED
  • Table: Troubleshooting — Symptom / Probable Cause & Action (6 rows minimum)

H2 SUBSECTIONs

────────────────────────────────────────────────────────
H1: Maintenance
────────────────────────────────────────────────────────
PURPOSE
  This section defines the scheduled maintenance tasks required to keep the SmartValve 3000 in reliable operating condition.

CONTENT NOTES
  • Monthly: visual inspection of enclosure and cable glands.
    [SRC:SmartValve_Spec_v2.pdf | p.12 | spec]
  • Monthly: clean display with lint-free cloth, no solvents.
    [SRC:SmartValve_Spec_v2.pdf | p.12 | spec]
  • Annually: re-torque all electrical terminal connections.
    [SRC:SmartValve_Spec_v2.pdf | p.12 | spec]
  • Annually: test alarm outputs and notification paths.
    [SRC:SmartValve_Spec_v2.pdf | p.12 | spec]
  • Quarterly: review and archive data logs.
    [SRC:SmartValve_Spec_v2.pdf | p.12 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)
  ⚠ WARNING — Disconnect and lock out all power before performing any maintenance activity.

FLAGS
  [GAP:NON-CRITICAL]
    Section: 8. Maintenance
    Missing: Firmware update check interval (annual or per release?)
    Placeholder for Writer: [FIRMWARE UPDATE INTERVAL — CONFIRM WITH ENGINEERING]
    Suggested resolution: Software release policy or engineering team

FIGURES REQUIRED
  • Table: Scheduled maintenance tasks — Task / Interval (6 rows)

H2 SUBSECTIONs
  └─ H2: Scheduled Maintenance
  └─ H2: Cleaning

────────────────────────────────────────────────────────
H1: Parts and Accessories
────────────────────────────────────────────────────────
PURPOSE
  This section lists the available replacement parts and accessories for the SmartValve 3000 with their part numbers for ordering purposes.

CONTENT NOTES
  • Contact authorised distributor or manufacturer to order parts.
    [SRC:SmartValve_Spec_v2.pdf | p.13 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)
  Display module part number : SMARTVALVE-3000-DISP-01   [SRC:BOM_Rev3.xlsx | Sheet:Parts | bom]
  Power supply PCB part number : SMARTVALVE-3000-PSU-01   [SRC:BOM_Rev3.xlsx | Sheet:Parts | bom]
  Ethernet interface card part number : SMARTVALVE-3000-ETH-01   [SRC:BOM_Rev3.xlsx | Sheet:Parts | bom]
  Mounting bracket kit part number : SMARTVALVE-3000-MNT-01   [SRC:BOM_Rev3.xlsx | Sheet:Parts | bom]
  Gasket and seal kit part number : SMARTVALVE-3000-GSK-01   [SRC:BOM_Rev3.xlsx | Sheet:Parts | bom]

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)

FLAGS

FIGURES REQUIRED
  • Table: Parts list — Part Description / Part Number (5 rows)

H2 SUBSECTIONs

────────────────────────────────────────────────────────
H1: Technical Support and Warranty
────────────────────────────────────────────────────────
PURPOSE
  This section provides contact information for technical support and describes the warranty terms applicable to the SmartValve 3000.

CONTENT NOTES
  • Have product model, serial number, and firmware version ready before contacting support.
    [SRC:SmartValve_Spec_v2.pdf | p.14 | spec]
  • Warranty: 24 months from date of original purchase.
    [SRC:SmartValve_Spec_v2.pdf | p.14 | spec]
  • Warranty void if damaged by misuse or unauthorised modification.
    [SRC:SmartValve_Spec_v2.pdf | p.14 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)
  Warranty period : 24 months from date of original purchase   [SRC:SmartValve_Spec_v2.pdf | p.14 | spec]

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)
  ℹ NOTE — Damage caused by misuse, incorrect installation, unauthorised modification, or operation outside specified limits voids the warranty.

FLAGS

FIGURES REQUIRED

H2 SUBSECTIONs
  └─ H2: Contacting Support
  └─ H2: Warranty

────────────────────────────────────────────────────────
H1: Appendix A — Wiring Diagrams
────────────────────────────────────────────────────────
PURPOSE
  This appendix directs the reader to the wiring diagram drawing set for full electrical connection detail.

CONTENT NOTES
  • Wiring diagrams supplied separately with the unit or downloadable from manufacturer support portal.
    [SRC:SmartValve_InstallGuide.docx | sec.8 | reference]

VERBATIM DATA (copy exactly — do not paraphrase)

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)

FLAGS

FIGURES REQUIRED

H2 SUBSECTIONs

────────────────────────────────────────────────────────
H1: Appendix B — Regulatory Declarations
────────────────────────────────────────────────────────
PURPOSE
  This appendix directs the reader to the Declaration of Conformity and regulatory certificates applicable to the SmartValve 3000.

CONTENT NOTES
  • Declaration of Conformity available on request from authorised distributor or manufacturer.
    [SRC:SmartValve_Spec_v2.pdf | p.15 | spec]

VERBATIM DATA (copy exactly — do not paraphrase)

PROCEDURE SKELETON (numbered steps for the Writer to expand)

NOTICE REQUIREMENTS (safety notices the Writer must include)

FLAGS

FIGURES REQUIRED

H2 SUBSECTIONs
