import {
  createReportDoc,
  standardFooter,
  PDF_PALETTE,
  PDF_MARGIN,
  PDF_CONTENT_W,
  pdfTextWidth,
} from "./pdf";
import type { PdfDoc } from "./pdf";

export interface DiagnosisReportInput {
  patient: {
    patientNumber: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    age: number;
    gender: string;
    bloodGroup?: string;
    allergies?: string;
  };
  consultation: {
    id: string;
    status: string;
    startedAt: string;
    providerName: string;
    symptoms: { name: string; severity: string; duration?: string }[];
    vitals: { label: string; value: string }[];
    redFlags: string[];
  };
  finalDiagnosis: string;
  notes: string;
  ranking: {
    rank: number;
    diseaseName: string;
    category: string;
    matchScore: number;
    supporting: { name: string; weight: number; contribution: number }[];
    missing: { name: string }[];
  }[];
  ml?: { rank: number; diseaseName: string; cosine: number }[];
  guidance?: { diseaseName: string; description: string; warning: string } | null;
}

function wrapText(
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

function isoDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short", year: "numeric" }): string {
  return new Date(iso).toLocaleDateString("en-GB", opts);
}

export function buildDiagnosisReportPdf(input: DiagnosisReportInput): string {
  const { patient, consultation, finalDiagnosis, notes, ranking, ml, guidance } = input;

  const dateStr = isoDate(consultation.startedAt);
  const timeStr = new Date(consultation.startedAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  const name = `${patient.firstName} ${patient.lastName}`;

  const doc = createReportDoc({
    kicker: "PATIENT DIAGNOSIS REPORT",
    title: name,
    accent: "",
    subtitle: "Differential diagnostic report & clinical advisory record",
    tagRight: "ENCOUNTER REPORT",
    chipLeft: `${consultation.providerName} · attending clinician`,
    chipRight: `${dateStr}, ${timeStr}`,
  });

  const sectionTitle = (title: string, caption = "") => {
    doc.fit(30);
    doc.rect(PDF_MARGIN, doc.y, 4, 15, PDF_PALETTE.primary, 1.5);
    doc.textAt(title, doc.y + 5, {
      size: 12.5,
      bold: true,
      color: PDF_PALETTE.ink,
      x: PDF_MARGIN + 13,
    });
    if (caption) {
      doc.textAt(caption, doc.y + 5, {
        size: 8,
        color: PDF_PALETTE.faint,
        align: "right",
        x: PDF_MARGIN,
        w: PDF_CONTENT_W,
      });
    }
    doc.y += 22;
  };

  doc.fit(58);
  doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 56, PDF_PALETTE.card, 6);
  doc.stroke(PDF_MARGIN, doc.y, PDF_CONTENT_W, 56, PDF_PALETTE.line, 6);
  doc.rect(PDF_MARGIN, doc.y, 3, 56, PDF_PALETTE.brand, 0);
  const meta: [string, string][] = [
    ["PATIENT NUMBER", patient.patientNumber.toUpperCase()],
    ["DATE OF BIRTH", `${isoDate(patient.dateOfBirth)} · ${patient.age} yrs`],
    ["GENDER", patient.gender],
    ["BLOOD GROUP", patient.bloodGroup ?? "-"],
    ["ALLERGIES", patient.allergies || "None on record"],
    ["CONSULTATION REF", `#${consultation.id.toUpperCase()}`],
  ];
  const metaCols = 3;
  const metaGap = 8;
  const metaW = (PDF_CONTENT_W - 8 - metaGap * (metaCols - 1)) / metaCols;
  meta.forEach(([label, value], i) => {
    const col = i % metaCols;
    const rowIdx = Math.floor(i / metaCols);
    const cx = PDF_MARGIN + 10 + col * (metaW + metaGap);
    const ty = doc.y + 12 + rowIdx * 22;
    doc.textAt(label, ty, { size: 6.5, bold: true, color: PDF_PALETTE.faint, x: cx });
    doc.textAt(value, ty + 10, { size: 9, bold: true, color: PDF_PALETTE.ink, x: cx });
  });
  doc.y += 56 + 14;

  sectionTitle("Presenting Symptoms & Vitals", consultation.status);

  const vitals = consultation.vitals;
  if (vitals.length > 0) {
    const chipGap = 10;
    const chipW = (PDF_CONTENT_W - chipGap * (vitals.length - 1)) / vitals.length;
    vitals.forEach((v, i) => {
      const cx = PDF_MARGIN + i * (chipW + chipGap);
      doc.rect(cx, doc.y, chipW, 46, PDF_PALETTE.card, 6);
      doc.stroke(cx, doc.y, chipW, 46, PDF_PALETTE.line, 6);
      doc.textAt(v.label, doc.y + 9, { size: 6.5, bold: true, color: PDF_PALETTE.faint, x: cx + 10 });
      doc.textAt(v.value, doc.y + 25, { size: 12, bold: true, color: PDF_PALETTE.brandDark, x: cx + 10 });
    });
    doc.y += 46 + 12;
  }

  const symHeaderY = doc.y;
  doc.rect(PDF_MARGIN, symHeaderY, PDF_CONTENT_W, 20, PDF_PALETTE.brand, 4);
  ["Symptom", "Severity", "Duration"].forEach((h, i) => {
    doc.textAt(h, symHeaderY + 6, {
      size: 8,
      bold: true,
      color: PDF_PALETTE.onBrand,
      x: PDF_MARGIN + 12 + i * 150,
    });
  });
  doc.y += 20;
  const symRowH = 22;
  consultation.symptoms.forEach((s, ri) => {
    doc.fit(symRowH + 2);
    if (ri % 2 === 1) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, symRowH, PDF_PALETTE.cardAlt, 0);
    if (ri > 0) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 0.6, PDF_PALETTE.line, 0);
    doc.textAt(s.name, doc.y + (symRowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.ink,
      x: PDF_MARGIN + 12,
    });
    doc.textAt(s.severity, doc.y + (symRowH - 8.5) / 2 + 1, {
      size: 8.5,
      color: PDF_PALETTE.brandDark,
      x: PDF_MARGIN + 162,
    });
    doc.textAt(s.duration ?? "-", doc.y + (symRowH - 8.5) / 2 + 1, {
      size: 8.5,
      color: PDF_PALETTE.muted,
      x: PDF_MARGIN + 312,
    });
    doc.y += symRowH;
  });
  doc.stroke(PDF_MARGIN, symHeaderY, PDF_CONTENT_W, doc.y - symHeaderY, PDF_PALETTE.line, 0);
  doc.y += 12;

  sectionTitle("Differential Ranking", "Ranked by transparent rule-engine weight");

  const cols = [70, 190, 160, 100];
  const colX = (i: number) => PDF_MARGIN + cols.slice(0, i).reduce((s, v) => s + v, 0);
  const rankHeaderY = doc.y;
  doc.rect(PDF_MARGIN, rankHeaderY, PDF_CONTENT_W, 20, PDF_PALETTE.brandDark, 4);
  ["Rank", "Condition", "Category", "Confidence"].forEach((h, i) => {
    doc.textAt(h, rankHeaderY + 6, {
      size: 8,
      bold: true,
      color: PDF_PALETTE.onBrand,
      x: colX(i) + (i === 0 ? 12 : 10),
    });
  });
  doc.y += 20;

  const rankRowH = 30;
  const barX = colX(3) + 88;
  ranking.forEach((r, ri) => {
    doc.fit(rankRowH);
    if (ri % 2 === 1) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, rankRowH, PDF_PALETTE.cardAlt, 0);
    if (ri > 0) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 0.6, PDF_PALETTE.line, 0);
    doc.textAt(`#${r.rank}`, doc.y + (rankRowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.primary,
      x: PDF_MARGIN + 12,
    });
    doc.textAt(r.diseaseName, doc.y + (rankRowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.ink,
      x: colX(1) + 10,
    });
    doc.textAt(r.category, doc.y + (rankRowH - 8.5) / 2 + 1, {
      size: 8.5,
      color: PDF_PALETTE.muted,
      x: colX(2) + 10,
    });
    doc.rect(barX, doc.y + (rankRowH - 4) / 2, 52, 4, PDF_PALETTE.container, 2);
    doc.rect(barX, doc.y + (rankRowH - 4) / 2, Math.max(6, (r.matchScore / 100) * 52), 4, PDF_PALETTE.brand, 2);
    doc.textAt(`${r.matchScore}/100`, doc.y + (rankRowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: colX(3) + 10,
    });
    doc.y += rankRowH;
  });
  doc.stroke(PDF_MARGIN, rankHeaderY, PDF_CONTENT_W, doc.y - rankHeaderY, PDF_PALETTE.line, 0);
  doc.y += 12;

  const top = ranking[0];
  if (top && top.supporting.length > 0) {
    const evidence = top.supporting.map((s) => s.name).join("; ");
    doc.fit(42);
    doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 40, PDF_PALETTE.brandSoft, 6);
    doc.stroke(PDF_MARGIN, doc.y, PDF_CONTENT_W, 40, PDF_PALETTE.line, 6);
    doc.rect(PDF_MARGIN, doc.y + 10, 3, 20, PDF_PALETTE.primary, 1);
    doc.textAt(`MATCHED POSITIVE EVIDENCE - ${top.diseaseName.toUpperCase()}`, doc.y + 9, {
      size: 8,
      bold: true,
      color: PDF_PALETTE.onContainer,
      x: PDF_MARGIN + 16,
    });
    const used = wrapText(doc, evidence, doc.y + 22, PDF_CONTENT_W - 32, 8, PDF_PALETTE.muted, PDF_MARGIN + 16);
    void used;
    doc.y += 44;
  }

  if (ml && ml.length > 0) {
    doc.fit(30 + ml.length * 20);
    doc.textAt(`ML SIMILARITY RE-RANK (TF-IDF) - ADVISORY`, doc.y, {
      size: 9.5,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: PDF_MARGIN + 14,
    });
    ml.forEach((m) => {
      doc.y += 20;
      doc.textAt(`ML #${m.rank}`, doc.y, { size: 8.5, bold: true, color: PDF_PALETTE.primary, x: PDF_MARGIN + 14 });
      doc.textAt(m.diseaseName, doc.y, { size: 8.5, bold: true, color: PDF_PALETTE.ink, x: PDF_MARGIN + 64 });
      doc.textAt(`${(m.cosine * 100).toFixed(1)}% sim`, doc.y, {
        size: 8.5,
        bold: true,
        color: PDF_PALETTE.brandDark,
        align: "right",
        x: PDF_MARGIN,
        w: PDF_CONTENT_W - 14,
      });
    });
    doc.y += 6;
  }

  if (consultation.redFlags.length > 0) {
    doc.fit(40);
    doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 34, "#fef2f2", 6);
    doc.stroke(PDF_MARGIN, doc.y, PDF_CONTENT_W, 34, "#fecaca", 6);
    doc.rect(PDF_MARGIN, doc.y + 8, 3, 18, PDF_PALETTE.primary, 1);
    doc.textAt("FLAGGED RED FLAGS", doc.y + 8, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: PDF_MARGIN + 14,
    });
    const rf = consultation.redFlags.join("  ·  ");
    const rfUsed = wrapText(doc, rf, doc.y + 20, PDF_CONTENT_W - 28, 8, PDF_PALETTE.onContainer, PDF_MARGIN + 14);
    doc.y += Math.max(38, rfUsed + 24);
  }

  sectionTitle("Provider Final Assessment", finalDiagnosis ? "Confirmed working diagnosis" : "Pending confirmation");

  doc.fit(40);
  doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 36, PDF_PALETTE.card, 6);
  doc.stroke(PDF_MARGIN, doc.y, PDF_CONTENT_W, 36, PDF_PALETTE.line, 6);
  doc.textAt("CONFIRMED DIAGNOSIS", doc.y + 7, { size: 7, bold: true, color: PDF_PALETTE.faint, x: PDF_MARGIN + 14 });
  doc.textAt(finalDiagnosis || "Pending provider confirmation", doc.y + 19, {
    size: 10,
    bold: true,
    color: finalDiagnosis ? PDF_PALETTE.brandDark : PDF_PALETTE.muted,
    x: PDF_MARGIN + 14,
  });
  doc.y += 40;
  if (notes) {
    doc.textAt("CLINICAL NOTES", doc.y, { size: 7, bold: true, color: PDF_PALETTE.faint, x: PDF_MARGIN + 14 });
    const used = wrapText(doc, notes, doc.y + 12, PDF_CONTENT_W - 28, 8.5, PDF_PALETTE.ink, PDF_MARGIN + 14);
    doc.y += used + 8;
  }

  if (guidance) {
    sectionTitle("Management Guidance", guidance.diseaseName);
    doc.fit(28);
    doc.textAt("Recommended immediate assessment", doc.y + 3, {
      size: 9,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: PDF_MARGIN + 14,
    });
    const u1 = wrapText(doc, guidance.description, doc.y + 15, PDF_CONTENT_W - 28, 8.5, PDF_PALETTE.ink, PDF_MARGIN + 14);
    doc.y += 15 + u1 + 6;
    doc.textAt("First-line therapeutics & referral criteria", doc.y + 3, {
      size: 9,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: PDF_MARGIN + 14,
    });
    const u2 = wrapText(doc, guidance.warning, doc.y + 15, PDF_CONTENT_W - 28, 8.5, PDF_PALETTE.ink, PDF_MARGIN + 14);
    doc.y += 15 + u2 + 6;
  }

  doc.fit(60);
  const discY = doc.y;
  doc.rect(PDF_MARGIN, discY, PDF_CONTENT_W, 54, PDF_PALETTE.brandSoft, 6);
  doc.rect(PDF_MARGIN, discY + 8, 3, 38, PDF_PALETTE.brand, 1);
  doc.textAt("Clinical Advisory Notice", discY + 10, {
    size: 9.5,
    bold: true,
    color: PDF_PALETTE.onContainer,
    x: PDF_MARGIN + 16,
  });
  doc.textAt(
    "Rankings are transparent rule-derived confidence scores, not calibrated medical probabilities.",
    discY + 24,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 16 },
  );
  doc.textAt(
    "The licensed healthcare provider retains full diagnostic responsibility.",
    discY + 36,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 16 },
  );
  doc.y += 60;

  return doc.render(standardFooter("PHC DSS · Patient Diagnosis Report"));
}