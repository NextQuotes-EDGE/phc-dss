import {
  createReportDoc,
  standardFooter,
  PDF_PALETTE,
  PDF_MARGIN,
  PDF_CONTENT_W,
  pdfTextWidth,
} from "./pdf";
import type { PdfDoc } from "./pdf";

const X0 = PDF_MARGIN;
const W = PDF_CONTENT_W;

function isoDate(iso: string | Date = new Date()): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
}

function countLines(s: string, maxW: number, size: number): number {
  const words = s.split(" ");
  let line = "";
  let n = 1;
  for (const word of words) {
    const probe = line ? `${line} ${word}` : word;
    if (pdfTextWidth(probe, size) <= maxW) line = probe;
    else {
      n += 1;
      line = word;
    }
  }
  return n;
}

function wrap(
  doc: PdfDoc,
  s: string,
  ty: number,
  maxW: number,
  size: number,
  color: string,
  x: number,
): number {
  const words = s.split(" ");
  let line = "";
  let y = ty;
  for (const word of words) {
    const probe = line ? `${line} ${word}` : word;
    if (pdfTextWidth(probe, size) <= maxW) {
      line = probe;
    } else {
      doc.textAt(line, y, { size, color, x });
      y += size + 3;
      line = word;
    }
  }
  if (line) doc.textAt(line, y, { size, color, x });
  return y - ty;
}

function paragraph(doc: PdfDoc, s: string, size = 9, color = PDF_PALETTE.ink) {
  doc.fit(22);
  const used = wrap(doc, s, doc.y, W, size, color, X0);
  doc.y += used + 5;
}

function bullet(doc: PdfDoc, label: string, caption = "") {
  doc.fit(17);
  doc.rect(X0 + 2, doc.y + 5, 3, 3, PDF_PALETTE.primary, 1.5);
  doc.textAt(label, doc.y, { size: 8.5, bold: true, color: PDF_PALETTE.ink, x: X0 + 12 });
  if (caption) {
    doc.textAt(caption, doc.y, { size: 8, color: PDF_PALETTE.muted, x: X0 + 12 + pdfTextWidth(label, 8.5, true) + 6 });
  }
  doc.y += 11;
}

function section(doc: PdfDoc, num: string, title: string, caption = "") {
  doc.fit(36);
  doc.rect(X0, doc.y, 16, 15, PDF_PALETTE.brandDark, 4);
  doc.textAt(num, doc.y + 4, {
    size: 8,
    bold: true,
    color: PDF_PALETTE.onBrand,
    align: "center",
    x: X0,
    w: 16,
  });
  doc.textAt(title, doc.y + 3.5, { size: 12, bold: true, color: PDF_PALETTE.ink, x: X0 + 24 });
  if (caption) {
    doc.textAt(caption, doc.y + 5, { size: 8, color: PDF_PALETTE.faint, align: "right", x: X0, w: W });
  }
  doc.y += 20;
}

function sub(doc: PdfDoc, label: string) {
  doc.fit(18);
  doc.rect(X0, doc.y, 3, 11, PDF_PALETTE.primary, 1);
  doc.textAt(label, doc.y + 1.5, { size: 10, bold: true, color: PDF_PALETTE.brandDark, x: X0 + 10 });
  doc.y += 14;
}

function tip(doc: PdfDoc, label: string, body: string) {
  doc.fit(46);
  const lines = countLines(body, W - 42, 8);
  const h = 22 + lines * 11 + 12;
  doc.rect(X0, doc.y, W, h, PDF_PALETTE.brandSoft, 6);
  doc.stroke(X0, doc.y, W, h, PDF_PALETTE.container, 6);
  doc.rect(X0, doc.y + 8, 3, h - 16, PDF_PALETTE.primary, 1);
  doc.textAt(label, doc.y + 8, { size: 8, bold: true, color: PDF_PALETTE.brandDark, x: X0 + 14 });
  wrap(doc, body, doc.y + 20, W - 42, 8, PDF_PALETTE.muted, X0 + 14);
  doc.y += h + 6;
}

function stepCard(doc: PdfDoc, i: number, title: string, body: string) {
  const lines = countLines(body, W - 60, 8);
  const h = 20 + lines * 11 + 14;
  doc.fit(h + 8);
  doc.rect(X0, doc.y, W, h, PDF_PALETTE.card, 6);
  doc.stroke(X0, doc.y, W, h, PDF_PALETTE.line, 6);
  const c = 18;
  const cX = X0 + 15;
  const cY = doc.y + 12;
  doc.rect(cX, cY, c, c, PDF_PALETTE.brandDark, c / 2);
  doc.textAt(String(i), cY + (c - 8) / 2 + 1, {
    size: 8,
    bold: true,
    color: PDF_PALETTE.onBrand,
    align: "center",
    x: cX,
    w: c,
  });
  doc.textAt(title, doc.y + 9, { size: 9.5, bold: true, color: PDF_PALETTE.ink, x: cX + c + 12 });
  wrap(doc, body, doc.y + 22, W - 60, 8, PDF_PALETTE.muted, cX + c + 12);
  doc.y += h + 6;
}

function trunc(s: string, size: number, maxW: number, bold = false): string {
  while (s && pdfTextWidth(s, size, bold) > maxW) s = s.slice(0, -1);
  return s;
}

function table(doc: PdfDoc, cols: number[], headers: string[], rows: string[][]) {
  const colX = cols.map((_, idx) => X0 + cols.slice(0, idx).reduce((a, b) => a + b, 0));
  const rowH = 17;
  doc.fit(rowH * (rows.length + 1) + 10);
  doc.rect(X0, doc.y, W, rowH, PDF_PALETTE.brandDark, 0);
  headers.forEach((h, i) => {
    doc.textAt(trunc(h, 7.5, cols[i] - 10, true), doc.y + 5.5, {
      size: 7.5,
      bold: true,
      color: PDF_PALETTE.onBrand,
      x: colX[i] + 8,
    });
  });
  doc.y += rowH;
  rows.forEach((row, ri) => {
    const bg = ri % 2 === 0 ? PDF_PALETTE.cardAlt : PDF_PALETTE.card;
    doc.rect(X0, doc.y, W, rowH, bg, 0);
    row.forEach((cell, i) => {
      doc.textAt(trunc(cell, 8, cols[i] - 12), doc.y + 5, {
        size: 8,
        color: i === 0 ? PDF_PALETTE.ink : PDF_PALETTE.muted,
        x: colX[i] + 8,
      });
    });
    doc.y += rowH;
  });
  doc.stroke(X0, doc.y - rowH * rows.length, W, rowH * rows.length, PDF_PALETTE.line, 0);
  doc.y += 10;
}

export function buildUserManualPdf(): string {
  const dateStr = isoDate();
  const doc = createReportDoc({
    kicker: "SYSTEM USER MANUAL",
    title: "PHC DSS User Manual",
    accent: " v1.0",
    subtitle: "Clinical workflow, diagnosis, records & administration guide",
    tagRight: "END-USER GUIDE",
    chipLeft: "SYSTEM REFERENCE · v1.0",
    chipRight: `Edition ${dateStr}`,
  });

  section(doc, "1", "Getting Started", "What the platform does and how to sign in");
  paragraph(
    doc,
    "PHC DSS is a Primary Healthcare Decision Support System built for community clinics. It turns a structured patient encounter into a transparent, rule-ranked diagnostic shortlist so clinicians can validate working diagnoses faster, document clinical decisions, and export professional reports for the patient record.",
  );
  tip(
    doc,
    "DEMO ACCESS",
    "Sign in with any seeded account using the shared demo password demo-pass. For example: admin@phc.local (Administrator) or dr.ekpenyong@phc.local (Doctor).",
  );
  table(doc, [90, 130, W - 90 - 130], ["Role", "Best for", "Typical access"], [
    ["ADMIN", "System oversight", "All modules, administration, evaluation"],
    ["DOCTOR", "Clinical diagnosis", "Diagnosis, patients, history, evaluation"],
    ["NURSE", "Triage & vitals", "Diagnosis intake, patients, history"],
    ["HEALTH_WORKER", "Community visits", "Own consultations, patients"],
  ]);

  section(doc, "2", "Navigating the Platform", "Move between the main workspaces");
  paragraph(
    doc,
    "Use the pill navigation at the top of every screen. The set of destinations adapts to your role: administrators see Admin, Survey Report and Evaluation, while clinical staff focus on Consultations, Diagnosis, Patients, History and Survey.",
  );
  bullet(doc, "Dashboard", " - facility overview, key metrics and wait times");
  bullet(doc, "Consultations", " - start a new encounter or resume a session");
  bullet(doc, "Diagnosis", " - open a consultation detail, review and confirm");
  bullet(doc, "Patients", " - search records and register new patients");
  bullet(doc, "History", " - recent consultations and the full audit trail");
  bullet(doc, "Evaluation", " - DSS versus manual benchmark on sample cases (clinical roles)");
  bullet(doc, "Survey", " - demo usability questionnaire (clinical roles)");
  bullet(doc, "Admin", " - administrative overview (administrators only)");
  bullet(doc, "Survey Report", " - aggregated usability results and PDF export (administrators only)");

  section(doc, "3", "Dashboard", "The operational overview");
  paragraph(
    doc,
    "The dashboard summarises clinic activity: active patients, open consultations, average wait time and recent encounters. Cards update live from the facility database, giving a quick read on operational pressure before you start a session.",
  );

  section(doc, "4", "Running a Diagnosis", "The core clinical workflow");
  stepCard(
    doc,
    1,
    "Open Consultations",
    "Select Consultations in the header and start a new session for the presenting patient, or resume a consultation already in progress.",
  );
  stepCard(
    doc,
    2,
    "Record symptoms",
    "Add the presenting symptoms and set severity (mild, moderate, severe) with duration. The engine uses the full symptom set as evidence.",
  );
  stepCard(
    doc,
    3,
    "Capture vitals",
    "Enter temperature, blood pressure, pulse, respiratory rate and weight. These clinical markers are included in the reasoning.",
  );
  stepCard(
    doc,
    4,
    "Review the ranking",
    "The Knowledge Engine v1.0 scores candidate conditions from transparent rule weights and presents a ranked differential with supporting evidence.",
  );
  stepCard(
    doc,
    5,
    "Inspect ML re-rank",
    "An embedded local TF-IDF similarity model independently re-ranks candidates, surfaced beside the rule-based result for a second opinion.",
  );
  stepCard(
    doc,
    6,
    "Act on red flags",
    "Alert cards flag critical conditions triggered by the symptom set so urgent cases are escalated before the final decision is committed.",
  );
  stepCard(
    doc,
    7,
    "Confirm & document",
    "Select the confirmed working diagnosis and write the clinical justification. This completes the encounter record.",
  );
  stepCard(
    doc,
    8,
    "Export the report",
    "Use Export Report (.PDF) in the encounter header to generate a patient diagnosis report for the health record or the patient.",
  );

  section(doc, "5", "The DSS Model", "How decisions are computed");
  paragraph(
    doc,
    "PHC DSS combines two independent scoring methods with a clinical-safety layer. The Knowledge Engine v1.0 computes a deterministic rule-based ranking, a local ML model produces an independent similarity re-rank as a second opinion, and red-flag checks escalate critical findings. The whole pipeline runs from the installed knowledge base - nothing is sent to an external model.",
  );
  sub(doc, "Rule engine (Knowledge Engine v1.0)");
  paragraph(
    doc,
    "Each condition carries a configured clinical rule set: every associated symptom has a fixed weight and is marked CORE or SUPPORTING. For the recorded encounter the engine sums the weights of the matched signs, expresses the result as a percentage of the condition's full rule weight (the match score) and ranks conditions from highest to lowest. Only matches of 30% or more are shown, with the top three presented. The engine is deterministic: identical symptoms and identical rules always produce the identical ranking.",
  );
  sub(doc, "ML re-rank (TF-IDF + cosine similarity)");
  paragraph(
    doc,
    "An offline model is built from the same knowledge base. Each disease is treated as a document whose terms are its weighted symptoms; symptoms shared by many diseases are discounted by inverse document frequency, so discriminative signs carry more influence. The recorded symptom set becomes the query vector and cosine similarity measures how close each disease profile is to the encounter. The independent order is shown beside the rule-based rank purely as a second opinion. It is an experimental text-retrieval similarity score, not a calibrated medical probability.",
  );
  sub(doc, "Red-flag checks");
  paragraph(
    doc,
    "Alert rules run in parallel with the ranking. Symptom rules fire when a required combination of signs is present, or when a required sign is missing; vitals rules fire when a measured value passes its threshold, such as high temperature. Alerts are sorted by severity (LOW, MODERATE, HIGH, CRITICAL) and always surface before the final decision is committed.",
  );
  table(doc, [150, 190, W - 150 - 190], ["Layer", "How it scores", "What you see"], [
    ["Rule engine", "Sums configured symptom weights, normalised to a match %", "Ranked differential with supporting and missing signs"],
    ["ML re-rank", "Cosine similarity of the encounter vs each disease profile", "Independent similarity order beside the rule rank"],
    ["Red flags", "Symptom-combination and vitals-threshold alert rules", "Severity-sorted alerts that force escalation"],
  ]);

  section(doc, "6", "Patient Records", "Managing the register");
  paragraph(
    doc,
    "Patients lists every registered individual with search and filtering. New Patient opens the intake form (demographics, blood group, allergies, existing conditions). Open any record to see history and encounter details. Patient data flows into the diagnosis workflow automatically.",
  );

  section(doc, "7", "History & Audit", "Transparency for every decision");
  paragraph(
    doc,
    "History lists recent consultations with status, plus the complete audit log of account and record activity. Every export and diagnosis action is traceable, supporting the clinical accountability model of the platform.",
  );

  section(doc, "8", "Evaluation Module", "Validation against manual practice");
  paragraph(
    doc,
    "The Evaluation module reports the benchmark of DSS-supported accuracy against manual diagnosis on the sample reference case set, including delta in accuracy, top-3 coverage, and time saved per case. Use the export menu to download the Demo Evaluation Report (PDF), raw case data (CSV) or the demo reference (BIB).",
  );

  section(doc, "9", "Survey", "Share demo feedback");
  paragraph(
    doc,
    "The Survey module hosts the demo usability questionnaire and is available to clinical roles. Administrators review the aggregated Survey Report from the Admin area and can export it as a PDF. Responses stay anonymous and inform the sample evaluation dataset.",
  );

  section(doc, "10", "Reports & Exports", "Quick reference");
  table(doc, [126, 200, W - 126 - 200], ["Export", "Contents", "File suffix"], [
    ["Patient diagnosis report", "Patient, encounter, ranking, guidance", "diagnosis-report-{id}.pdf"],
    ["Demo evaluation report", "Evaluation benchmark and methodology", "demo-evaluation.pdf"],
    ["Survey report", "Usability survey results (admin only)", "usability-survey-report.pdf"],
    ["Raw case data", "Evaluation case dataset", "case-data.csv"],
    ["Demo reference", "BIB note describing the demo", "demo.bib"],
    ["User manual", "This operating guide", "user-manual.pdf"],
  ]);

  section(doc, "11", "Support & Conventions", "Notes on safe use");
  paragraph(
    doc,
    "Rankings are transparent rule-derived confidence scores, not calibrated medical probabilities. The licensed healthcare provider retains full diagnostic responsibility and must verify physical indicators and ordering of confirmatory tests before committing a definitive intervention.",
  );
  tip(
    doc,
    "TIP",
    "All reports are generated server-side from the live database, so an exported PDF always matches the stored consultation record at the moment of export. Re-export any time to capture updated notes.",
  );

  return doc.render(standardFooter("PHC DSS · User Manual"));
}