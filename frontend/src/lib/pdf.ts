import type { jsPDF as JsPDF } from "jspdf";
import { BriefDoc, BriefItem, SECTION_META, SectionKey } from "./brief";
import { slug } from "./export";
import type { AnalysisResult } from "./types";

/**
 * A real, text-based PDF of the brief, built from the structured brief data (including every edit),
 * not a screenshot. Noto Sans is embedded so ₹ and other symbols render correctly.
 * jsPDF and the fonts load only when someone downloads a PDF.
 */
const ORDER: SectionKey[] = ["confirmed", "unclear", "missing", "conflicts", "risks", "dependencies", "deliverables", "questions", "nextSteps"];
const INK: [number, number, number] = [41, 40, 61];
const SOFT: [number, number, number] = [92, 90, 120];
const FAINT: [number, number, number] = [138, 136, 166];
const ACCENT: [number, number, number] = [110, 102, 168];
const DOT: Record<SectionKey, [number, number, number]> = {
  confirmed: [79, 154, 127], unclear: [194, 138, 46], missing: [223, 114, 89], conflicts: [201, 86, 118], risks: [148, 104, 201],
  dependencies: [79, 140, 194], deliverables: [110, 102, 168], questions: [110, 102, 168], nextSteps: [110, 102, 168],
};

async function fetchBase64(url: string): Promise<string> {
  const buf = await (await fetch(url)).arrayBuffer();
  let bin = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const PROV: Record<string, string> = { user: "your words", ai: "AI suggestion", kb: "knowledge-base suggestion" };

export async function downloadBriefPdf(doc: BriefDoc, r: AnalysisResult): Promise<string> {
  const { jsPDF } = await import("jspdf");
  const pdf: JsPDF = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const [reg, bold, logo] = await Promise.all([
    fetchBase64("/fonts/NotoSans-Regular.ttf"), fetchBase64("/fonts/NotoSans-Bold.ttf"), fetchBase64("/brand/briefly-light.png"),
  ]);
  pdf.addFileToVFS("NotoSans-Regular.ttf", reg);
  pdf.addFont("NotoSans-Regular.ttf", "Noto", "normal");
  pdf.addFileToVFS("NotoSans-Bold.ttf", bold);
  pdf.addFont("NotoSans-Bold.ttf", "Noto", "bold");
  pdf.setProperties({ title: `${doc.title}: project brief`, creator: "BRIEFLY AI", subject: "Project brief" });

  const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight();
  const M = 18, CW = W - M * 2, BOTTOM = H - 18;
  let y = M;

  const space = (h: number) => { if (y + h > BOTTOM) { pdf.addPage(); y = M; } };
  const text = (t: string, size: number, opts: { bold?: boolean; color?: [number, number, number]; indent?: number; gap?: number; lh?: number } = {}) => {
    pdf.setFont("Noto", opts.bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...(opts.color ?? INK));
    const indent = opts.indent ?? 0;
    const lines: string[] = pdf.splitTextToSize(t, CW - indent);
    const lh = size * 0.3528 * (opts.lh ?? 1.38);
    for (const line of lines) { space(lh); pdf.text(line, M + indent, y + lh * 0.78); y += lh; }
    y += opts.gap ?? 0;
  };
  const heading = (t: string, color: [number, number, number] = ACCENT, count?: string) => {
    space(18);
    y += 4;
    pdf.setFillColor(...color);
    pdf.circle(M + 1.6, y + 3.4, 1.6, "F");
    pdf.setFont("Noto", "bold"); pdf.setFontSize(15); pdf.setTextColor(...INK);
    pdf.text(t, M + 6, y + 5);
    const titleW = pdf.getTextWidth(t); // measured at the heading size, before switching fonts
    if (count) { pdf.setFont("Noto", "normal"); pdf.setFontSize(11); pdf.setTextColor(...FAINT); pdf.text(count, M + 6 + titleW + 3, y + 5); }
    y += 8;
    pdf.setDrawColor(225, 222, 240); pdf.setLineWidth(0.3); pdf.line(M, y, W - M, y);
    y += 4;
  };

  // ---- cover band
  pdf.setFillColor(236, 230, 251);
  pdf.rect(0, 0, W, 64, "F");
  pdf.setFillColor(255, 220, 204);
  pdf.circle(W - 10, 6, 34, "F");
  pdf.addImage(`data:image/png;base64,${logo}`, "PNG", M, 12, 46, 12);
  pdf.setFont("Noto", "bold"); pdf.setFontSize(9); pdf.setTextColor(...ACCENT);
  pdf.text("PROJECT BRIEF", M, 34);
  y = 38;
  text(doc.title || r.project_title, 24, { bold: true, lh: 1.15 });
  pdf.setFont("Noto", "normal"); pdf.setFontSize(9.5); pdf.setTextColor(...SOFT);
  pdf.text(`Clarity score ${r.clarity.score} (indicative requirement coverage) · ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`, M, Math.max(y + 3, 58));
  y = Math.max(y + 10, 72);

  heading("Project overview");
  text(doc.overview, 11, { color: SOFT, gap: 2 });

  heading("Original request");
  text("Preserved exactly as written.", 9, { color: FAINT, gap: 1 });
  r.sentences.forEach((s) => text(`${s.id}  ${s.text}`, 10.5, { color: INK, gap: 0.8 }));

  heading("Clarification questions and answers", ACCENT, String(r.answers.length));
  if (!r.answers.length) text("No answers were given.", 10.5, { color: FAINT });
  r.answers.forEach((a) => {
    text(`${a.id}  ${a.question ?? ""}`, 10, { color: SOFT });
    text(a.text, 11, { bold: true, indent: 6, gap: 2 });
  });

  for (const k of ORDER) {
    const items = doc.sections[k].filter((i) => i.text.trim());
    const done = items.filter((i) => i.done).length;
    heading(SECTION_META[k].title, DOT[k], k === "deliverables" ? `${done}/${items.length}` : String(items.length));
    text(SECTION_META[k].blurb, 9, { color: FAINT, gap: 1.5 });
    if (!items.length) { text("None identified.", 10.5, { color: FAINT, gap: 1 }); continue; }
    items.forEach((it: BriefItem, i) => {
      const lead = k === "deliverables" ? (it.done ? "[x]" : "[ ]") : k === "questions" ? (it.priority ?? "•") : k === "nextSteps" ? `${i + 1}.` : "•";
      space(10);
      pdf.setFont("Noto", "bold"); pdf.setFontSize(10.5); pdf.setTextColor(...DOT[k]);
      pdf.text(lead, M, y + 3.9);
      const extra = [it.priority && k === "deliverables" ? it.priority : "", it.phase ?? ""].filter(Boolean).join(" · ");
      text(it.text + (extra ? `  (${extra})` : ""), 11, { bold: true, indent: 8 });
      if (it.note && k !== "deliverables") text(it.note, 9.5, { color: SOFT, indent: 8 });
      if (it.note && k === "deliverables") text(`Note: ${it.note}`, 9.5, { color: SOFT, indent: 8 });
      (it.evidence ?? []).filter((e) => e.verified).forEach((e) => text(`“${e.quote}”  (${e.unit_id})`, 9.5, { color: ACCENT, indent: 8 }));
      if (k !== "confirmed" && k !== "deliverables") text(it.provenance === "user" && !it.ref ? "added by you" : PROV[it.provenance], 8, { color: FAINT, indent: 8 });
      y += 2;
    });
  }

  space(20);
  y += 6;
  text("Only lines from your own words (the request or your answers) are confirmed. AI and knowledge-base suggestions are there to help you ask better questions, not to decide for you.", 9, { color: FAINT });

  // ---- footer on every page
  const pages = pdf.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    pdf.setPage(p);
    pdf.setDrawColor(225, 222, 240); pdf.setLineWidth(0.3); pdf.line(M, H - 12, W - M, H - 12);
    pdf.setFont("Noto", "bold"); pdf.setFontSize(8.5); pdf.setTextColor(...ACCENT);
    pdf.text("BRIEFLY AI", M, H - 7.5);
    pdf.setFont("Noto", "normal"); pdf.setTextColor(...FAINT);
    pdf.text("·  Clarity before code", M + pdf.getTextWidth("BRIEFLY AI") + 1.5, H - 7.5);
    pdf.text(`Page ${p} of ${pages}`, W - M, H - 7.5, { align: "right" });
  }

  const name = `${slug(doc.title || r.project_title)}-brief.pdf`;
  pdf.save(name);
  return name;
}
