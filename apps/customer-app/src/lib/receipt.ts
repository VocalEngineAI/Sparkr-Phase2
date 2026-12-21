import { Platform, Share } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Directory, File } from "expo-file-system";
import QR from "qrcode";
import type { OwnedTicket, PlaceEvent } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { money } from "@sparkr/ui/components/kit";
import { whenLabel } from "../components/EventCards";

// A ticket purchase's receipt as a PDF, rendered on the device from HTML (expo-print), then
// saved: into a picked folder on Android, through the share sheet on iOS (see below). Every
// ticket's door QR is on it (drawn as SVG, so it prints sharp), each with its code under it.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function html(t: OwnedTicket, e?: PlaceEvent, host?: string) {
  const subtotal = t.paid + (t.discount ?? 0);
  const rows: [string, string][] = [
    [`${t.qty} × ${money(subtotal / t.qty, true)}`, money(subtotal, true)],
    ...(t.discount ? [[`Code ${t.promoCode}`, `−${money(t.discount, true)}`] as [string, string]] : []),
  ];
  const meta: [string, string][] = [
    ["Bought", t.bought],
    ["Order", t.id.toUpperCase()],
    ["Sent to", t.email],
  ];
  const table = (r: [string, string][]) => r.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="v">${esc(v)}</td></tr>`).join("");
  // One QR per ticket, as inline SVG.
  const many = t.codes.length > 1;
  const tickets = (
    await Promise.all(
      t.codes.map(async (code, i) => {
        const svg = await QR.toString(code, { type: "svg", margin: 0, color: { dark: colors.ink, light: "#FFFFFF" } });
        return `<div class="ticket">${many ? `<div class="n">TICKET ${i + 1} OF ${t.codes.length}</div>` : ""}<div class="qr">${svg}</div><div class="code">${esc(code)}</div><div class="hint">Show this at the door</div></div>`;
      })
    )
  ).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: ${colors.ink}; padding: 40px; }
    .slip { max-width: 420px; margin: 0 auto; border: 1px solid ${colors.line}; border-radius: 16px; padding: 28px 28px 24px; }
    .brand { text-align: center; font-size: 11px; letter-spacing: .2em; color: ${colors.slate}; font-weight: 700; }
    h1 { text-align: center; font-size: 20px; margin: 14px 0 4px; }
    .sub { text-align: center; font-size: 13px; color: ${colors.slate}; margin: 0; }
    hr { border: 0; border-top: 1px dashed ${colors.line}; margin: 18px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 6px 0; font-size: 13px; color: ${colors.slate}; vertical-align: top; }
    td.v { text-align: right; color: ${colors.ink}; font-weight: 600; padding-left: 12px; }
    .total td { font-size: 15px; color: ${colors.ink}; font-weight: 800; padding-top: 10px; }
    .ticket { text-align: center; padding: 14px 0 6px; page-break-inside: avoid; }
    .ticket + .ticket { border-top: 1px dashed ${colors.line}; }
    .n { font-size: 11px; letter-spacing: .15em; color: ${colors.slate}; font-weight: 700; margin-bottom: 10px; }
    .qr svg { width: 160px; height: 160px; }
    .code { font-size: 15px; letter-spacing: .15em; font-weight: 800; margin-top: 10px; }
    .hint { font-size: 12px; color: ${colors.slate}; margin-top: 2px; }
  </style></head><body><div class="slip">
    <div class="brand">SPARKR · RECEIPT</div>
    <h1>${esc(e?.title ?? "Event tickets")}</h1>
    ${e ? `<p class="sub">${esc(whenLabel(e))} · ${esc(e.venue)}</p>` : ""}
    ${host ? `<p class="sub">Hosted by ${esc(host)}</p>` : ""}
    <hr><table>${table(rows)}<tr class="total"><td>Paid</td><td class="v">${esc(money(t.paid, true))}</td></tr></table>
    <hr><table>${table(meta)}</table>
    <hr>${tickets}
  </div></body></html>`;
}

export type ReceiptSave = { kind: "saved"; name: string } | { kind: "shared" } | { kind: "cancelled" };

// The folder picked on Android, remembered for the session so the next download goes straight there.
let androidFolder: Directory | undefined;
// Opens the picker on the Downloads folder (Android's document picker accepts this initial URI).
const DOWNLOADS = "content://com.android.externalstorage.documents/document/primary%3ADownload";

/**
 * Renders the receipt to a PDF and saves it. Android: written into a folder the customer picks
 * (Downloads by default), remembered after the first time. iOS: the share sheet, whose "Save to
 * Files" is how a file is saved there. Web: the print dialog ("Save as PDF").
 */
export async function downloadReceiptPdf(t: OwnedTicket, e?: PlaceEvent, host?: string): Promise<ReceiptSave> {
  return savePdf(await html(t, e, host), `Sparkr receipt ${t.id.toUpperCase()}.pdf`);
}

/** Renders any HTML document to a PDF and saves it the way `downloadReceiptPdf` describes (also used for account statements). */
export async function savePdf(doc: string, name: string): Promise<ReceiptSave> {
  if (Platform.OS === "web") {
    await Print.printAsync({ html: doc });
    return { kind: "shared" };
  }
  const { uri } = await Print.printToFileAsync({ html: doc, base64: false });

  if (Platform.OS === "android") {
    const bytes = await new File(uri).bytes();
    for (let attempt = 0; attempt < 2; attempt++) {
      if (!androidFolder) {
        try {
          androidFolder = await Directory.pickDirectoryAsync(DOWNLOADS);
        } catch {
          return { kind: "cancelled" };
        }
      }
      try {
        const out = androidFolder.createFile(name, "application/pdf");
        await out.write(bytes);
        return { kind: "saved", name };
      } catch (err) {
        // The remembered folder's permission can lapse; forget it and ask once more.
        console.warn("PDF save failed", err);
        androidFolder = undefined;
      }
    }
    throw new Error("Couldn't write the PDF");
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle: name });
  } else {
    await Share.share({ url: uri, title: name });
  }
  return { kind: "shared" };
}
