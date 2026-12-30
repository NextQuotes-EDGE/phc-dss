export const PDF_PAGE_W = 612;
export const PDF_PAGE_H = 792;
export const PDF_MARGIN = 46;
export const PDF_CONTENT_W = PDF_PAGE_W - PDF_MARGIN * 2;
export const PDF_FOOTER_ZONE = 56;

export const PDF_PALETTE = {
  brand: "#b91c1c",
  brandDark: "#7f1d1d",
  primary: "#dc2626",
  container: "#fee2e2",
  ink: "#111827",
  muted: "#4b5563",
  faint: "#9ca3af",
  card: "#ffffff",
  cardAlt: "#fafafa",
  line: "#e5e7eb",
  good: "#15803d",
  onBrand: "#ffffff",
  onContainer: "#7f1d1d",
  brandSoft: "#fef2f2",
  brandGhost: "#921a1a",
  onBrandMuted: "#fca5a5",
  onBrandSoft: "#fecaca",
} as const;

export function hexToRgb(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
}

const HELV_REG = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const HELV_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

export function pdfTextWidth(s: string, size: number, bold = false): number {
  const table = bold ? HELV_BOLD : HELV_REG;
  let w = 0;
  for (const raw of s) {
    const ch = raw
      .replace(/[–—·]/g, "-")
      .replace(/×/g, "x")
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"');
    const code = ch.charCodeAt(0);
    if (code >= 32 && code <= 126) w += table[code - 32];
    else w += 556;
  }
  return (w / 1000) * size;
}

export function pdfEsc(s: string): string {
  const ascii = s
    .replace(/[–—]/g, "-")
    .replace(/[·×]/g, (m) => (m === "×" ? "x" : "-"))
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"');
  return ascii.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

export function roundRectPath(x: number, y: number, w: number, h: number, r: number): string {
  const k = r * 0.5523;
  return [
    `${x + r} ${y} m`,
    `${x + w - r} ${y} l`,
    `${x + w - r + k} ${y} ${x + w} ${y + r - k} ${x + w} ${y + r} c`,
    `${x + w} ${y + h - r} l`,
    `${x + w} ${y + h - r + k} ${x + w - r + k} ${y + h} ${x + w - r} ${y + h} c`,
    `${x + r} ${y + h} l`,
    `${x + r - k} ${y + h} ${x} ${y + h - r + k} ${x} ${y + h - r} c`,
    `${x} ${y + r} l`,
    `${x} ${y + r - k} ${x + r - k} ${y} ${x + r} ${y} c`,
    "h",
  ].join(" ");
}

export type PdfAlign = "left" | "center" | "right";

export interface PdfTextOpts {
  size?: number;
  bold?: boolean;
  color?: string;
  align?: PdfAlign;
  x?: number;
  w?: number;
}

export class PdfDoc {
  y: number;
  private pages: string[][] = [[]];

  constructor(
    public contentStartY: number,
    private onPageStart?: (doc: PdfDoc) => void,
  ) {
    this.y = contentStartY;
    onPageStart?.(this);
  }

  get current(): string[] {
    return this.pages[this.pages.length - 1];
  }

  get pageCount(): number {
    return this.pages.length;
  }

  rect(x: number, topY: number, w: number, h: number, color: string, r = 0) {
    const yb = PDF_PAGE_H - topY - h;
    const p = r > 0 ? roundRectPath(x, yb, w, h, r) : `${x} ${yb} ${w} ${h} re`;
    this.current.push(`${hexToRgb(color)} rg ${p} f`);
  }

  stroke(x: number, topY: number, w: number, h: number, color: string, r = 0) {
    const yb = PDF_PAGE_H - topY - h;
    const p = r > 0 ? roundRectPath(x, yb, w, h, r) : `${x} ${yb} ${w} ${h} re`;
    this.current.push(`${hexToRgb(color)} RG ${p} S`);
  }

  textAt(s: string, ty: number, opts: PdfTextOpts = {}) {
    const size = opts.size ?? 10;
    const font = opts.bold ? "F2" : "F1";
    const tw = pdfTextWidth(s, size, opts.bold);
    const x =
      opts.align === "center"
        ? opts.x! + (opts.w! - tw) / 2
        : opts.align === "right"
          ? opts.x! + opts.w! - tw
          : (opts.x ?? PDF_MARGIN);
    const pdfY = PDF_PAGE_H - ty - size * 0.82;
    this.current.push(
      `BT /${font} ${size} Tf ${hexToRgb(opts.color ?? PDF_PALETTE.ink)} rg ${x} ${pdfY} Td (${pdfEsc(s)}) Tj ET`,
    );
  }

  fit(h: number) {
    if (this.y + h > PDF_PAGE_H - PDF_FOOTER_ZONE) {
      this.newPage();
      return true;
    }
    return false;
  }

  newPage(drawStart = true) {
    this.pages.push([]);
    if (drawStart) this.onPageStart?.(this);
    this.y = this.contentStartY;
  }

  render(footer?: (doc: PdfDoc, page: number, total: number) => string[]): string {
    const N = this.pages.length;
    if (footer) {
      this.pages.forEach((p, i) => {
        p.push(...footer(this, i + 1, N));
      });
    }

    const pageIds = Array.from({ length: N }, (_, i) => 5 + i);
    const streamIds = pageIds.map((id) => id + N);
    const streams = this.pages.map((p) => p.join("\n"));

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];
    const push = (body: string) => {
      offsets.push(pdf.length);
      pdf += body;
    };
    push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    push(
      `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${N} >>\nendobj\n`,
    );
    push("3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
    push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
    pageIds.forEach((id, i) => {
      push(
        `${id} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PAGE_W} ${PDF_PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${streamIds[i]} 0 R >>\nendobj\n`,
      );
    });
    streams.forEach((s, i) => {
      push(`${streamIds[i]} 0 obj\n<< /Length ${s.length} >>\nstream\n${s}\nendstream\nendobj\n`);
    });
    const total = offsets.length;
    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${total + 1}\n0000000000 65535 f \n`;
    for (const off of offsets) {
      pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${total + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
    return pdf;
  }
}

export function downloadBlob(filename: string, blob: Blob) {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadText(filename: string, content: string, mime: string) {
  if (typeof document === "undefined") return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export interface BandOpts {
  kicker: string;
  title: string;
  accent?: string;
  subtitle: string;
  tagRight: string;
  chipLeft: string;
  chipRight: string;
}

export const BAND_H = 128;

export function createReportDoc(opts: BandOpts): PdfDoc {
  const contentStartY = BAND_H + 14;
  return new PdfDoc(contentStartY, (doc) => drawBand(doc, opts));
}

export function drawBand(doc: PdfDoc, o: BandOpts) {
  doc.rect(0, 0, PDF_PAGE_W, BAND_H, PDF_PALETTE.brand);
  doc.textAt("PHC DSS", 62, {
    size: 42,
    bold: true,
    color: PDF_PALETTE.brandGhost,
    x: 410,
  });
  const x0 = PDF_MARGIN;
  doc.rect(x0, 18, 40, 40, PDF_PALETTE.brandDark, 9);
  doc.rect(x0 + 30, 18 + 32, 8, 8, PDF_PALETTE.onBrandSoft, 4);
  const phcW = pdfTextWidth("PHC", 12, true);
  doc.textAt("PHC", 18 + 13, { size: 12, bold: true, color: PDF_PALETTE.onBrand, x: x0 + (40 - phcW) / 2 });
  doc.textAt(o.tagRight, 17, {
    size: 7,
    bold: true,
    color: PDF_PALETTE.onBrandSoft,
    align: "right",
    x: PDF_MARGIN,
    w: PDF_CONTENT_W,
  });
  doc.rect(x0 + 52, 26, 30, 2.5, PDF_PALETTE.onBrandMuted, 1);
  doc.textAt(o.kicker, 22.5, { size: 8.5, bold: true, color: PDF_PALETTE.onBrandMuted, x: x0 + 92 });
  doc.textAt(o.title, 46, { size: 22, bold: true, color: PDF_PALETTE.onBrand, x: x0 + 52 });
  if (o.accent) {
    doc.textAt(o.accent, 46, {
      size: 22,
      bold: true,
      color: PDF_PALETTE.onBrandMuted,
      x: x0 + 52 + pdfTextWidth(o.title, 22, true) + 10,
    });
  }
  doc.rect(x0 + 52, 72, 64, 3, PDF_PALETTE.primary, 1.5);
  doc.textAt(o.subtitle, 78, { size: 9.5, color: PDF_PALETTE.onBrandSoft, x: x0 + 52 });

  const chip = (label: string, x: number, align: "left" | "right") => {
    const w = pdfTextWidth(label, 7, true) + 26;
    const px = align === "right" ? x - w : x;
    doc.rect(px, 102, w, 16, PDF_PALETTE.brandDark, 8);
    doc.textAt(label, 106.5, { size: 7, bold: true, color: PDF_PALETTE.onBrandSoft, align: "center", x: px, w });
  };
  chip(o.chipLeft, PDF_MARGIN, "left");
  chip(o.chipRight, PDF_PAGE_W - PDF_MARGIN, "right");

  doc.rect(0, BAND_H, PDF_PAGE_W, 4, PDF_PALETTE.brandDark);
  doc.rect(0, BAND_H + 4, PDF_PAGE_W, 2, PDF_PALETTE.primary);
}

export function standardFooter(reportName: string) {
  return (_doc: PdfDoc, page: number, total: number): string[] => {
    const lineY = 42;
    const left = `BT /F1 7.5 Tf ${hexToRgb(PDF_PALETTE.muted)} rg ${PDF_MARGIN} 30 Td (${pdfEsc(`${reportName} · Made by NextQuotesEdge (nextquotesedge.vercel.app)`)}) Tj ET`;
    const right = `BT /F2 7.5 Tf ${hexToRgb(PDF_PALETTE.muted)} rg ${PDF_PAGE_W - PDF_MARGIN - pdfTextWidth(`Page ${page} of ${total}`, 7.5, true)} 30 Td (${pdfEsc(`Page ${page} of ${total}`)}) Tj ET`;
    return [
      `${hexToRgb(PDF_PALETTE.line)} RG ${PDF_MARGIN} ${lineY} ${PDF_CONTENT_W} 0.6 re S`,
      left,
      right,
    ];
  };
}