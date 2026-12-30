import type { EvaluationStats } from "@/lib/api";
import {
  createReportDoc,
  standardFooter,
  PDF_PALETTE,
  PDF_MARGIN,
  PDF_CONTENT_W,
} from "./pdf";

function fmtLatency(sec: number): string {
  if (sec >= 60) return `${(sec / 60).toFixed(1)} min`;
  return `${sec.toFixed(1)}s`;
}

export function buildEvaluationPdf(stats: EvaluationStats): string {
  const dateStr = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const doc = createReportDoc({
    kicker: "DEMO SIDE PROJECT · BENCHMARK REPORT",
    title: "DSS Demo Evaluation",
    accent: " & Benchmark",
    subtitle:
      "Demo dataset · deterministic rule engine v1.0",
    tagRight: "SYSTEM GENERATED",
    chipLeft: "DEMO · DETERMINISTIC RULE ENGINE v1.0",
    chipRight: `Generated ${dateStr}`,
  });

  const deltaPP = `${stats.deltaPp >= 0 ? "+" : ""}${stats.deltaPp.toFixed(1)} pp`;
  const latencyDelta =
    stats.manualAvgLatencySec > 0 && stats.dssAvgLatencySec > 0
      ? `${(stats.manualAvgLatencySec / stats.dssAvgLatencySec).toFixed(1)}x faster`
      : "-";
  const cards = [
    {
      label: "BENCHMARK SET",
      value: `${stats.total}`,
      sub: "seeded cases",
      accent: PDF_PALETTE.brand,
      val: PDF_PALETTE.ink,
    },
    {
      label: "DSS ACCURACY",
      value: `${stats.dssAccuracy.toFixed(1)}%`,
      sub: `${stats.dssCorrect}/${stats.total} top-1`,
      accent: PDF_PALETTE.brand,
      val: PDF_PALETTE.brand,
    },
    {
      label: "MANUAL ACCURACY",
      value: `${stats.manualAccuracy.toFixed(1)}%`,
      sub: `${stats.manualCorrect}/${stats.total}`,
      accent: PDF_PALETTE.faint,
      val: PDF_PALETTE.muted,
    },
    {
      label: "ACCURACY DELTA",
      value: deltaPP,
      sub: "DSS vs manual",
      accent: PDF_PALETTE.good,
      val: PDF_PALETTE.good,
    },
  ];

  const kpiGap = 12;
  const kpiW = (PDF_CONTENT_W - kpiGap * 3) / 4;
  cards.forEach((c, i) => {
    const x = PDF_MARGIN + i * (kpiW + kpiGap);
    doc.rect(x, doc.y, kpiW, 64, PDF_PALETTE.card, 6);
    doc.stroke(x, doc.y, kpiW, 64, PDF_PALETTE.line, 6);
    doc.rect(x + 12, doc.y + 10, 26, 3, c.accent, 1.5);
    doc.textAt(c.label, doc.y + 18, { size: 7, bold: true, color: PDF_PALETTE.faint, x: x + 12 });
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

  sectionTitle("Benchmark Results", `Dataset seeded ${dateStr} · computed live by the rule engine`);

  const cols = [196, 96, 96, 132];
  const colX = (i: number) => PDF_MARGIN + cols.slice(0, i).reduce((s, v) => s + v, 0);
  const headerY = doc.y;
  doc.rect(PDF_MARGIN, headerY, PDF_CONTENT_W, 22, PDF_PALETTE.brand, 4);
  ["Metric", "Manual", "PHC DSS", "Delta"].forEach((h, i) => {
    doc.textAt(h, headerY + 7, {
      size: 8,
      bold: true,
      color: PDF_PALETTE.onBrand,
      x: colX(i) + (i === 0 ? 12 : 10),
    });
  });
  doc.y += 22;

  const tableRows: {
    metric: string;
    manual: string;
    dss: string;
    delta: string;
    color?: string;
  }[] = [
    {
      metric: "Diagnostic accuracy",
      manual: `${stats.manualAccuracy.toFixed(1)}%`,
      dss: `${stats.dssAccuracy.toFixed(1)}%`,
      delta: deltaPP,
      color: PDF_PALETTE.good,
    },
    {
      metric: "Top-3 inclusion",
      manual: "-",
      dss: `${stats.top3Ratio.toFixed(1)}%`,
      delta: `${stats.top3Inclusions}/${stats.total} covered`,
    },
    {
      metric: "Average time per case",
      manual: fmtLatency(stats.manualAvgLatencySec),
      dss: fmtLatency(stats.dssAvgLatencySec),
      delta: latencyDelta,
      color: PDF_PALETTE.good,
    },
  ];
  const rowH = 26;
  tableRows.forEach((r, ri) => {
    doc.fit(rowH + 2);
    if (ri % 2 === 1) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, rowH, PDF_PALETTE.cardAlt, 0);
    if (ri > 0) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 0.6, PDF_PALETTE.line, 0);
    doc.textAt(r.metric, doc.y + (rowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.ink,
      x: PDF_MARGIN + 12,
    });
    doc.textAt(r.manual, doc.y + (rowH - 8.5) / 2 + 1, {
      size: 8.5,
      color: PDF_PALETTE.muted,
      x: colX(1) + 10,
    });
    doc.textAt(r.dss, doc.y + (rowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: colX(2) + 10,
    });
    doc.textAt(r.delta, doc.y + (rowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: r.color ?? PDF_PALETTE.faint,
      x: colX(3) + 10,
    });
    doc.y += rowH;
  });
  doc.stroke(PDF_MARGIN, headerY, PDF_CONTENT_W, doc.y - headerY, PDF_PALETTE.line, 0);
  doc.y += 14;

  sectionTitle("Per-Condition DSS Sensitivity", "Correct top-1 identifications per condition");

  const condHeaderY = doc.y;
  doc.rect(PDF_MARGIN, condHeaderY, PDF_CONTENT_W, 20, PDF_PALETTE.brandDark, 4);
  ["Condition", "Cases", "Share", "Sensitivity"].forEach((h, i) => {
    doc.textAt(h, condHeaderY + 6, {
      size: 8,
      bold: true,
      color: PDF_PALETTE.onBrand,
      x: i === 0 ? PDF_MARGIN + 12 : colX(i) + 10,
    });
  });
  doc.y += 20;

  const condRowH = 24;
  stats.byCondition.forEach((c, ri) => {
    doc.fit(condRowH + 2);
    if (ri % 2 === 1) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, condRowH, PDF_PALETTE.cardAlt, 0);
    if (ri > 0) doc.rect(PDF_MARGIN, doc.y, PDF_CONTENT_W, 0.6, PDF_PALETTE.line, 0);
    doc.textAt(c.name, doc.y + (condRowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.ink,
      x: PDF_MARGIN + 12,
    });
    doc.textAt(String(c.count), doc.y + (condRowH - 8.5) / 2 + 1, {
      size: 8.5,
      color: PDF_PALETTE.muted,
      x: colX(1) + 10,
    });
    const shareX = colX(2);
    const barW = 54;
    doc.textAt(`${c.share.toFixed(0)}%`, doc.y + (condRowH - 8.5) / 2 + 1, {
      size: 8.5,
      color: PDF_PALETTE.muted,
      x: shareX + barW + 6,
    });
    const trackX = colX(3) + 10;
    doc.rect(trackX, doc.y + 9, 76, 6, PDF_PALETTE.container, 3);
    doc.rect(trackX, doc.y + 9, Math.max(8, (c.sensitivity / 100) * 76), 6, PDF_PALETTE.brand, 3);
    doc.textAt(`${c.sensitivity.toFixed(0)}%`, doc.y + (condRowH - 8.5) / 2 + 1, {
      size: 8.5,
      bold: true,
      color: PDF_PALETTE.brandDark,
      x: trackX + 84,
    });
    doc.y += condRowH;
  });
  doc.y += 14;

  doc.fit(96);
  const noteY = doc.y;
  doc.rect(PDF_MARGIN, noteY, PDF_CONTENT_W, 88, PDF_PALETTE.brandSoft, 6);
  doc.stroke(PDF_MARGIN, noteY, PDF_CONTENT_W, 88, PDF_PALETTE.line, 6);
  doc.rect(PDF_MARGIN, noteY + 10, 3, 68, PDF_PALETTE.brand, 1);
  doc.textAt("Notes & Methodology", noteY + 10, {
    size: 10.5,
    bold: true,
    color: PDF_PALETTE.onContainer,
    x: PDF_MARGIN + 18,
  });
  doc.textAt(
    "Rule-based confidence scores are indicators, not calibrated medical probabilities.",
    noteY + 28,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );
  doc.textAt(
    "Figures are computed live by the deterministic rule engine over the seeded benchmark set.",
    noteY + 42,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );
  doc.textAt(
    "Demo side project with sample data — not for clinical use; licensed providers retain full diagnostic responsibility.",
    noteY + 56,
    { size: 8, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );
  doc.textAt(
    "PHC DSS demo side project · Sample data · Not for clinical use",
    noteY + 74,
    { size: 7.5, color: PDF_PALETTE.muted, x: PDF_MARGIN + 18 },
  );

  return doc.render(
    standardFooter("PHC DSS · Demo Evaluation Report"),
  );
}