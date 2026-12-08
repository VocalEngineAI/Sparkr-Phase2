import { Platform, Share } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

// Spreadsheet exports (customer activity, the import template). The CSV is built on the
// device, so it works without a backend: the web build downloads it, native writes it to
// the cache and opens the share sheet (save to Files / Drive, AirDrop, email…).

/** One CSV cell: quoted when it holds a comma, quote or line break. */
const cell = (v: string | number) => {
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Header row + rows → CSV text (CRLF, as Excel expects). */
export function toCsv(header: string[], rows: (string | number)[][]) {
  return [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}

/** Saves `text` as `fileName` (a .csv): a download on web, the share sheet on a phone. */
export async function downloadCsv(fileName: string, text: string, title = fileName) {
  if (Platform.OS === "web") {
    const doc = (globalThis as { document?: any }).document;
    // BOM so Excel reads the file as UTF-8 (names with accents, emoji in details).
    const url = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
    const a = doc?.createElement("a");
    if (a) {
      a.href = url;
      a.download = fileName;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write("﻿" + text);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: "text/csv", UTI: "public.comma-separated-values-text", dialogTitle: title });
  } else {
    await Share.share({ url: file.uri, title });
  }
}
