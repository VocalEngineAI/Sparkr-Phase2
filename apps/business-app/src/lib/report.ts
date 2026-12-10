import { Platform, Share } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { colors } from "@sparkr/ui";

// Feature 2's downloadable / shareable report. The PDF is rendered on the device from HTML
// (expo-print) and handed to the system share sheet, so it works without a backend; the
// plain-text share is the same numbers as a message.

/**
 * A titled block. By default each row is `[label, value]`; give `columns` for a real table
 * (a header row, then one cell per column; the last column is right-aligned like a value).
 */
export type ReportSection = { title: string; columns?: string[]; rows: string[][] };

export type Report = {
  business: string;
  title: string;
  period: string;
  sections: ReportSection[];
  /** Small print at the end; defaults to the analytics note about members-only tracking. */
  footnote?: string;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function html(r: Report) {
  const date = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const sections = r.sections
    .map(
      (s) => `
      <h2>${esc(s.title)}</h2>
      <table>${s.columns ? `<tr>${s.columns.map((c, i) => `<th class="${i === s.columns!.length - 1 ? "v" : ""}">${esc(c)}</th>`).join("")}</tr>` : ""}${s.rows
        .map((r) => `<tr>${r.map((c, i) => `<td class="${i === r.length - 1 ? "v" : ""}">${esc(c)}</td>`).join("")}</tr>`)
        .join("")}${s.rows.length ? "" : `<tr><td>Nothing yet</td></tr>`}</table>`
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: ${colors.ink}; padding: 32px 36px; }
    .band { background: linear-gradient(135deg, ${colors.primary}, ${colors.deepBlue}); color: #fff; border-radius: 20px; padding: 24px 28px; }
    .band h1 { margin: 0; font-size: 24px; }
    .band p { margin: 6px 0 0; opacity: .85; font-size: 13px; }
    h2 { font-size: 15px; margin: 28px 0 8px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 9px 0; border-bottom: 1px solid ${colors.line}; font-size: 13px; }
    th { padding: 8px 8px 8px 0; border-bottom: 2px solid ${colors.line}; font-size: 11px; text-align: left; color: ${colors.slate}; text-transform: uppercase; letter-spacing: .04em; }
    td { padding-right: 8px; }
    th.v, td.v { text-align: right; padding-right: 0; }
    td.v { font-weight: 700; }
    .foot { margin-top: 32px; font-size: 11px; color: ${colors.slate}; }
  </style></head><body>
    <div class="band"><h1>${esc(r.business)} · ${esc(r.title)}</h1><p>${esc(r.period)} · generated ${date} with Sparkr</p></div>
    ${sections}
    <p class="foot">${esc(r.footnote ?? "Visits and redemptions are tracked for Sparkr members only. Sales outside Sparkr are not included.")}</p>
  </body></html>`;
}

/** Renders the report to a PDF and opens the share sheet (save to Files, AirDrop, email…). */
export async function downloadReportPdf(r: Report) {
  // The browser can't write a PDF file; its print dialog has "Save as PDF" instead.
  if (Platform.OS === "web") return Print.printAsync({ html: html(r) });
  const { uri } = await Print.printToFileAsync({ html: html(r), base64: false });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: `${r.title} · ${r.period}` });
  } else {
    await Share.share({ url: uri, title: r.title });
  }
}

/** Shares the report as text (Messages, WhatsApp, email…). */
export async function shareReportText(r: Report) {
  const lines = [`${r.business} · ${r.title}`, r.period, ""];
  for (const s of r.sections) {
    lines.push(s.title.toUpperCase());
    for (const row of s.rows) lines.push(s.columns ? row.join(" · ") : `${row[0]}: ${row.slice(1).join(" ")}`);
    lines.push("");
  }
  lines.push("Sent from Sparkr");
  await Share.share({ message: lines.join("\n"), title: r.title });
}
