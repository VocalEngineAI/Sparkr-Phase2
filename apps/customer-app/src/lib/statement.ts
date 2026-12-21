import type { MemberMovement, Membership, Place } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { money } from "@sparkr/ui/components/kit";
import { isoDay, longDate } from "./format";
import { savePdf, type ReceiptSave } from "./receipt";

// A membership's account statement as a PDF (the card page's Statement sheet): the business, the
// period, a summary of the coins and money that moved, then every movement in the window.
// Rendered from HTML on the device and saved the same way as a ticket receipt.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * A movement's display date ("Dec 3") as "YYYY-MM-DD". The mocks carry no year, so a month
 * later than this one is read as last year's (the history is the past twelve months).
 */
export function movementIso(date: string, today = new Date()) {
  const [mon, day] = date.split(" ");
  const m = MONTHS.indexOf(mon);
  if (m < 0 || !day) return isoDay(today);
  const year = m > today.getMonth() ? today.getFullYear() - 1 : today.getFullYear();
  return isoDay(new Date(year, m, Number(day), 12));
}

export const inRange = (h: MemberMovement, from: string, to: string) => {
  const d = movementIso(h.date);
  return d >= from && d <= to;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const LABEL: Record<MemberMovement["kind"], string> = {
  earn: "Earned",
  bonus: "Bonus coins",
  topup: "Top-up",
  redeem: "Paid with coins",
  wallet_spend: "Paid with coins",
  expire: "Expired",
};
const INWARD = new Set<MemberMovement["kind"]>(["earn", "bonus", "topup"]);

export type StatementSummary = { earned: number; spent: number; expired: number; toppedUp: number; count: number };

/** Totals for the movements in the window (coins, except `toppedUp` in dollars). */
export function summarise(m: Membership, from: string, to: string): StatementSummary {
  const rows = m.history.filter((h) => inRange(h, from, to));
  const sum = (kinds: MemberMovement["kind"][], key: "coins" | "amount") =>
    rows.filter((h) => kinds.includes(h.kind)).reduce((n, h) => n + (h[key] ?? 0), 0);
  return {
    earned: sum(["earn", "bonus"], "coins") + sum(["topup"], "coins"),
    spent: sum(["redeem", "wallet_spend"], "coins"),
    expired: sum(["expire"], "coins"),
    toppedUp: sum(["topup"], "amount"),
    count: rows.length,
  };
}

function html(place: Place, m: Membership, from: string, to: string, issued: string) {
  const items = m.history.filter((h) => inRange(h, from, to));
  const t = summarise(m, from, to);
  const rows = items
    .map((h) => {
      const coins = h.coins ?? h.amount ?? 0;
      const detail = h.bill ? `On a ${money(h.bill)} bill` : h.note ?? "";
      const sign = INWARD.has(h.kind) ? "+" : "\u2212";
      const cls = INWARD.has(h.kind) ? "in" : h.kind === "expire" ? "dim" : "";
      return `<tr><td>${esc(longDate(movementIso(h.date)))}</td><td>${esc(LABEL[h.kind])}${detail ? `<div class="d">${esc(detail)}</div>` : ""}</td><td class="v ${cls}">${sign}${coins}</td></tr>`;
    })
    .join("");
  const summary: [string, string][] = [
    ["Coins earned", `+${t.earned}`],
    ["Coins spent", `\u2212${t.spent}`],
    ["Coins expired", `\u2212${t.expired}`],
    ...(t.toppedUp ? [["Topped up", money(t.toppedUp)] as [string, string]] : []),
    ["Balance today", `${m.coins} coins`],
  ];
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: ${colors.ink}; padding: 40px; }
    .slip { max-width: 520px; margin: 0 auto; }
    .brand { font-size: 11px; letter-spacing: .2em; color: ${colors.slate}; font-weight: 700; }
    h1 { font-size: 22px; margin: 10px 0 2px; }
    .sub { font-size: 13px; color: ${colors.slate}; margin: 0; }
    .meta { display: flex; gap: 28px; margin: 22px 0; }
    .meta div { font-size: 12px; color: ${colors.slate}; }
    .meta b { display: block; font-size: 15px; color: ${colors.ink}; margin-top: 2px; }
    h2 { font-size: 11px; letter-spacing: .15em; color: ${colors.slate}; font-weight: 700; margin: 26px 0 8px; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 11px; letter-spacing: .12em; color: ${colors.slate}; font-weight: 700; padding: 0 0 8px; border-bottom: 1px solid ${colors.line}; }
    th.v { text-align: right; }
    td { padding: 9px 0; font-size: 13px; border-bottom: 1px solid ${colors.line}; vertical-align: top; }
    td:first-child { color: ${colors.slate}; white-space: nowrap; padding-right: 16px; }
    td.v { text-align: right; font-weight: 700; white-space: nowrap; padding-left: 16px; }
    td.v.in { color: ${colors.green}; }
    td.v.dim { color: ${colors.slate}; font-weight: 600; }
    .d { font-size: 12px; color: ${colors.slate}; margin-top: 2px; }
    .foot { font-size: 11px; color: ${colors.slate}; margin-top: 18px; }
  </style></head><body><div class="slip">
    <div class="brand">SPARKR \u00b7 ACCOUNT STATEMENT</div>
    <h1>${esc(place.name)}</h1>
    <p class="sub">${esc(longDate(from))} \u2013 ${esc(longDate(to))} \u00b7 Issued ${esc(issued)}</p>
    <div class="meta">
      <div>Member no.<b>${esc(m.memberNo)}</b></div>
      <div>Member since<b>${esc(m.since)}</b></div>
    </div>
    <h2>SUMMARY</h2>
    <table>${summary.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="v">${esc(v)}</td></tr>`).join("")}</table>
    <h2>${items.length ? "MOVEMENTS" : "NO MOVEMENTS IN THIS PERIOD"}</h2>
    ${items.length ? `<table><tr><th>Date</th><th>Movement</th><th class="v">Coins</th></tr>${rows}</table>` : ""}
    <div class="foot">Coins are worth $1 each at ${esc(place.name)}.</div>
  </div></body></html>`;
}

/** Saves the statement for the window as a PDF; see `savePdf` for how each platform saves. */
export function downloadStatementPdf(place: Place, m: Membership, from: string, to: string): Promise<ReceiptSave> {
  const issued = longDate(isoDay(new Date()));
  return savePdf(html(place, m, from, to, issued), `Sparkr statement ${place.name} ${from} to ${to}.pdf`);
}
