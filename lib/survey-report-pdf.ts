import type { UsabilitySurvey } from "@/types";
import {
  createReportDoc,
  standardFooter,
  pdfTextWidth,
  PDF_PALETTE,
  PDF_MARGIN,
  PDF_CONTENT_W,
} from "./pdf";

type ScoreKey = Exclude<keyof UsabilitySurvey, "id" | "comment" | "submittedAt">;

const QUESTIONS: { key: ScoreKey; label: string; short: string }[] = [
  { key: "easeOfUse", label: "Ease of use", short: "EoU" },
  { key: "navigation", label: "Navigation", short: "Nav" },
  { key: "clarityOfResults", label: "Clarity of results", short: "Clar" },
  { key: "speed", label: "Speed", short: "Spd" },
  { key: "confidence", label: "Confidence", short: "Conf" },
  { key: "overallSatisfaction", label: "Overall satisfaction", short: "Sat" },
];

function wrap(s: string, maxW: number, size: number): string[] {
  const words = s.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const probe = line ? `${line} ${word}` : word;
    if (!line || pdfTextWidth(probe, size) <= maxW) line = probe;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return `${fmtDate(iso)} ${d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export function buildSurveyReportPdf(surveys: UsabilitySurvey[]): string {
  const dateStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const doc = createReportDoc({
    kicker: "DEMO USABILITY SURVEY REPORT",
    title: "PHC DSS",
    accent: "Demo Usability Survey",
    subtitle: "Post-task questionnaire - 5-point Likert scale across six criteria",
    tagRight: "ADMINISTRATOR ONLY",
    chipLeft: "DEMO DATASET",
    chipRight: `Generated ${dateStr}`,
  });

  const sorted = [...surveys].sort((a, b) =>
    a.submittedAt < b.submittedAt ? 1 : a.submittedAt > b.submittedAt ? -1 : 0,
  );
  const n = sorted.length;
  const avg = (key: ScoreKey) =>
    n > 0 ? sorted.reduce((sum, s) => sum + (s[key] as number), 0) / n : 0;
  const overall =
    n > 0
      ? sorted.reduce(
          (sum, s) => sum + QUESTIONS.reduce((q, item) => q + (s[item.key] as number), 0) / QUESTIONS.length,
          0,
        ) / n
      : 0;
  const positiveShare =
    n > 0 ? (sorted.filter((s) => s.overallSatisfaction >= 4).length / n) * 100 : 0;

  const cards = [
    {
      label: "TOTAL RESPONSES",
      value: `${n}`,
      sub: n === 1 ? "submitted response" : "submitted responses",
      val: PDF_PALETTE.ink,
    },
    {
      label: "OVERALL AVERAGE",
      value: n > 0 ? overall.toFixed(2) : "-",
      sub: n > 0 ? `out of 5 (${Math.round((overall / 5) * 100)}%)` : "no data yet",
      val: PDF_PALETTE.brand,
    },
    {
      label: "AVG SATISFACTION",
      value: n > 0 ? avg("overallSatisfaction").toFixed(2) : "-",
      sub: "out of 5",
      val: PDF_PALETTE.brand,
    },
    {
      label: "POSITIVE SHARE",
      value: n > 0 ? `${Math.round(positiveShare)}%` : "-",
      sub: "rated satisfaction 4 or 5",
      val: PDF_PALETTE.good,
    },
  ];
  const kpiGap = 12;
  const kpiW = (PDF_CONTENT_W - kpiGap * 3) / 4;
  cards.forEach((c, i) => {
    const x = PDF_MARGIN + i * (kpiW + kpiGap);
    doc.rect(x, doc.y, kpiW, 64, PDF_PALETTE.card, 6);
    doc.stroke(x, doc.y, kpiW, 64, PDF_PALETTE.line, 6);
    doc.rect(x + 12, doc.y + 10, 26, 3, PDF_PALETTE.primary, 1.5);
    doc.textAt(c.label, doc.y + 18, {
      size: 7,
      bold: true,
      color: PDF_PALETTE.faint,
      x: x + 12,
    });
    doc.textAt(c.value, doc.y + 35, { size: 16, bold: true, color: c.val, x: x + 12 });
    doc.textAt(c.sub, doc.y + 52, { size: 6.8, color: PDF_PALETTE.muted, x: x + 12 });
  });
  doc.y += 64 + 18;

  const sectionTitle = (title: string, caption: string) => {
    doc.fit(30);
    doc.rect(PDF_MARGIN, doc.y, 4, 15, PDF_PALETTE.primary, 1.5);
    doc.textAt(title, doc.y + 5, {
      size: 12.5,
      bold: true,
      color: PDF_PALETTE.ink,
      x: PDF_MARGIN + 13,
    });
    doc.textAt(caption, doc.y + 5, {
      size: 8,
      color: PDF_PALETTE.faint,
      align: "right",
      x: PDF_MARGIN,
      w: PDF_CONTENT_W,
    });
    doc.y += 22;
  };

  sectionTitle(
    "Average per question",
    n > 0 ? `${n} response${n === 1 ? "" : "s"} - response counts by score` : "no responses yet",
  );

  const qCols = [176, 44, 110, 38, 38, 38, 38, 38];
  const qColX = (i: number) => PDF_MARGIN + qCols.slice(0, i).reduce((s, v) => s + v, 0);
  const qHeaderY = doc.y;
  doc.rect(PDF_MARGIN, qHeaderY, PDF_CONTENT_W, 22, PDF_PALETTE.brand, 4);
  ["Question", "Avg", "Mean score", "1", "2", "3", "4", "5"].forEach((h, i) => {
    doc.textAt(h, qHeaderY + 7, {
      size: 8,
      bold: true,
      color: PDF_PALETTE.onBrand,
      align: i >= 3 ? "center" : "left",
      x: qColX(i),
      w: qCols[i],
    });
  });
  doc.y += 22;

  const qRowH = 26;
  QUESTIONS.forEach((q, qi) => {
    doc.fit(qRowH + 2);
    if (qi % 2 === 1) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, qRowH, PDF_PALETTE.cardAlt, 0);
    if (qi > 0) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 0.6, PDF_PALETTE.line, 0);
    const midY = doc.y + (qRowH - 8.5) / 2 + 1;
    doc.textAt(q.label, midY, { size: 8.5, bold: true, color: PDF_PALETTE.ink, x: PDF_MARGIN + 12 });
    const mean = avg(q.key);
    doc.textAt(n > 0 ? mean.toFixed(2) : "-", midY, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: qColX(1),
      w: qCols[1],
      align: "center",
    });
    const trackX = qColX(2) + 6;
    doc.rect(trackX, doc.y + 9, qCols[2] - 12, 6, PDF_PALETTE.container, 3);
    if (n > 0) {
      doc.rect(trackX, doc.y + 9, Math.max(6, (mean / 5) * (qCols[2] - 12)), 6, PDF_PALETTE.brand, 3);
    }
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const s of sorted) counts[s[q.key] as number] = (counts[s[q.key] as number] ?? 0) + 1;
    for (let v = 1; v <= 5; v += 1) {
      doc.textAt(n > 0 ? String(counts[v]) : "-", midY, {
        size: 8.5,
        color: PDF_PALETTE.muted,
        align: "center",
        x: qColX(2 + v),
        w: qCols[2 + v],
      });
    }
    doc.y += qRowH;
  });
  doc.stroke(PDF_MARGIN, qHeaderY, PDF_CONTENT_W, doc.y - qHeaderY, PDF_PALETTE.line, 0);
  doc.y += 14;

  sectionTitle("Individual responses", "Most recent first - scores out of 5");

  const rCols = [26, 116, 40, 40, 40, 40, 40, 40, 44, 96];
  const rColX = (i: number) => PDF_MARGIN + rCols.slice(0, i).reduce((s, v) => s + v, 0);
  const rHeaderY = doc.y;
  doc.rect(PDF_MARGIN, rHeaderY, PDF_CONTENT_W, 22, PDF_PALETTE.brandDark, 4);
  ["#", "Submitted", ...QUESTIONS.map((q) => q.short), "Mean", "Comment"].forEach((h, i) => {
    doc.textAt(h, rHeaderY + 7, {
      size: 8,
      bold: true,
      color: PDF_PALETTE.onBrand,
      align: i === 0 || i === 1 || i === 9 ? "left" : "center",
      x: rColX(i) + (i === 0 || i === 1 || i === 9 ? 8 : 0),
      w: rCols[i] - (i === 0 || i === 1 || i === 9 ? 8 : 0),
    });
  });
  doc.y += 22;

  const rRowH = 24;
  sorted.forEach((s, ri) => {
    doc.fit(rRowH + 2);
    if (ri % 2 === 1) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, rRowH, PDF_PALETTE.cardAlt, 0);
    if (ri > 0) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 0.6, PDF_PALETTE.line, 0);
    const midY = doc.y + (rRowH - 8.5) / 2 + 1;
    doc.textAt(String(ri + 1), midY, { size: 8.5, color: PDF_PALETTE.faint, x: PDF_MARGIN + 8 });
    doc.textAt(fmtDateTime(s.submittedAt), midY, {
      size: 8.5,
      color: PDF_PALETTE.muted,
      x: rColX(1) + 8,
    });
    QUESTIONS.forEach((q, qi) => {
      doc.textAt(String(s[q.key]), midY, {
        size: 8.5,
        bold: true,
        color: PDF_PALETTE.ink,
        align: "center",
        x: rColX(2 + qi),
        w: rCols[2 + qi],
      });
    });
    const mean =
      QUESTIONS.reduce((sum, q) => sum + (s[q.key] as number), 0) / QUESTIONS.length;
    doc.textAt(mean.toFixed(2), midY, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.brandDark,
      align: "center",
      x: rColX(8),
      w: rCols[8],
    });
    doc.textAt(s.comment ? "Yes" : "-", midY, {
      size: 8.5,
      color: s.comment ? PDF_PALETTE.good : PDF_PALETTE.faint,
      x: rColX(9) + 8,
    });
    doc.y += rRowH;
  });
  doc.stroke(PDF_MARGIN, rHeaderY, PDF_CONTENT_W, doc.y - rHeaderY, PDF_PALETTE.line, 0);
  doc.y += 14;

  const withComments = sorted.filter((s) => s.comment);
  if (withComments.length > 0) {
    sectionTitle("Respondent comments", `${withComments.length} written comment${withComments.length === 1 ? "" : "s"}`);
    withComments.forEach((s) => {
      const text = (s.comment ?? "").replace(/\s+/g, " ").trim();
      const lines = wrap(text, PDF_CONTENT_W - 36, 8);
      const boxH = 26 + lines.length * 10;
      doc.fit(boxH + 10);
      const boxY = doc.y;
      doc.rect(PDF_MARGIN, boxY, PDF_CONTENT_W, boxH, PDF_PALETTE.brandSoft, 6);
      doc.stroke(PDF_MARGIN, boxY, PDF_CONTENT_W, boxH, PDF_PALETTE.line, 6);
      doc.rect(PDF_MARGIN, boxY + 8, 3, boxH - 16, PDF_PALETTE.brand, 1);
      doc.textAt(
        `${fmtDateTime(s.submittedAt)}  -  overall satisfaction ${s.overallSatisfaction}/5`,
        boxY + 10,
        { size: 7.5, bold: true, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
      );
      lines.forEach((line, li) => {
        doc.textAt(line, boxY + 24 + li * 10, { size: 8, color: PDF_PALETTE.ink, x: PDF_MARGIN + 18 });
      });
      doc.y += boxH + 8;
    });
    doc.y += 6;
  }

  doc.fit(92);
  const noteY = doc.y;
  doc.rect(PDF_MARGIN, noteY, PDF_CONTENT_W, 84, PDF_PALETTE.brandSoft, 6);
  doc.stroke(PDF_MARGIN, noteY, PDF_CONTENT_W, 84, PDF_PALETTE.line, 6);
  doc.rect(PDF_MARGIN, noteY + 10, 3, 64, PDF_PALETTE.brand, 1);
  doc.textAt("Notes & Methodology", noteY + 10, {
    size: 10.5,
    bold: true,
    color: PDF_PALETTE.onContainer,
    x: PDF_MARGIN + 18,
  });
  doc.textAt(
    "Responses are captured on a 5-point Likert scale (1 = strongly disagree, 5 = strongly agree) across six usability criteria.",
    noteY + 28,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );
  doc.textAt(
    "Averages and distributions are computed live from the stored response dataset at export time.",
    noteY + 42,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );
  doc.textAt(
    "Demo responses: restricted to system administrators in the PHC DSS demo.",
    noteY + 56,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );
  doc.textAt(
    "PHC DSS demo side project · Sample responses · Not for clinical use",
    noteY + 72,
    { size: 7.5, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );

  return doc.render(standardFooter("PHC DSS - Demo Usability Survey Report"));
}
