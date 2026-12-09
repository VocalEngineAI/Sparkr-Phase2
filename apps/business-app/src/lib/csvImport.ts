// Customer import (Feature 11): read a CSV exported from any rewards tool, work out which of
// its columns hold what, and check every row before anything is imported. Pure functions, no
// UI; ImportCustomersScreen drives them. Matching against existing members uses the mock
// member list until the backend does it.

export type ImportField = "name" | "firstName" | "lastName" | "phone" | "email" | "birthday" | "coins";

/** Which CSV column (by index) feeds each field; null = not in the file. */
export type ColumnMap = Record<ImportField, number | null>;

export const FIELD_LABEL: Record<ImportField, string> = {
  name: "Full name",
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  email: "Email",
  birthday: "Birthday",
  coins: "Coin balance",
};

// Header names other tools use, compared lowercase with spaces and punctuation removed.
const SYNONYMS: Record<ImportField, string[]> = {
  name: ["name", "fullname", "customername", "membername", "customer", "member", "clientname"],
  firstName: ["firstname", "first", "givenname", "fname", "forename"],
  lastName: ["lastname", "last", "surname", "familyname", "lname"],
  phone: ["phone", "phonenumber", "mobile", "mobilenumber", "mobilephone", "cell", "cellphone", "tel", "telephone", "contactnumber", "sms"],
  email: ["email", "emailaddress", "mail", "emailid"],
  birthday: ["birthday", "birthdate", "dateofbirth", "dob", "bday", "birthdaydate"],
  coins: ["coins", "coinbalance", "points", "pointsbalance", "balance", "rewards", "rewardpoints", "rewardsbalance", "loyaltypoints", "credit", "stars"],
};

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Parse CSV text (comma, semicolon or tab separated; quoted fields; CRLF) into rows. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = [",", ";", "\t"].reduce((best, d) => (firstLine.split(d).length > firstLine.split(best).length ? d : best), ",");

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ""));
}

/** Guess which column holds which field from the header row. */
export function detectColumns(headers: string[]): ColumnMap {
  const map: ColumnMap = { name: null, firstName: null, lastName: null, phone: null, email: null, birthday: null, coins: null };
  const taken = new Set<number>();
  const fields = Object.keys(SYNONYMS) as ImportField[];
  // Exact synonym matches first, then headers that merely contain one ("Customer Phone #").
  for (const loose of [false, true]) {
    for (const f of fields) {
      if (map[f] !== null) continue;
      const i = headers.findIndex((h, idx) => {
        if (taken.has(idx)) return false;
        const k = key(h);
        return SYNONYMS[f].some((s) => (loose ? s.length > 3 && k.includes(s) : k === s));
      });
      if (i >= 0) {
        map[f] = i;
        taken.add(i);
      }
    }
  }
  return map;
}

/** A name comes from a full-name column, or from first + last. */
export function hasNameColumn(map: ColumnMap) {
  return map.name !== null || map.firstName !== null || map.lastName !== null;
}

export type RowStatus = "ready" | "member" | "duplicate" | "error";

export type CheckedRow = {
  /** Line in the file (the header is line 1). */
  line: number;
  name: string;
  phone?: string;
  email?: string;
  birthday?: string;
  coins: number;
  status: RowStatus;
  /** Why it was skipped (member / duplicate / error), or what was dropped from a ready row. */
  issues: string[];
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** "(212) 555-0101" for US numbers; other lengths are kept as +digits; nonsense is rejected. */
export function normalizePhone(raw: string): string | null {
  const d = raw.replace(/\D/g, "");
  const us = d.length === 11 && d.startsWith("1") ? d.slice(1) : d;
  if (us.length === 10) return `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}`;
  if (d.length >= 8 && d.length <= 15 && raw.trim().startsWith("+")) return `+${d}`;
  return null;
}

export function normalizeEmail(raw: string): string | null {
  const e = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e) ? e : null;
}

/** Birthdays are stored without the year, as on the card ("Mar 14"). */
export function normalizeBirthday(raw: string): string | null {
  const s = raw.trim();
  let m: number | undefined;
  let d: number | undefined;
  let r: RegExpMatchArray | null;
  if ((r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) [m, d] = [+r[2], +r[3]];
  else if ((r = s.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-]\d{2,4})?$/))) [m, d] = [+r[1], +r[2]]; // US: month first
  else if ((r = s.match(/^([A-Za-z]{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?(?:\s+\d{4})?$/))) {
    m = MONTHS.findIndex((x) => r![1].toLowerCase().startsWith(x.toLowerCase())) + 1;
    d = +r[2];
  } else if ((r = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\.?(?:,?\s+\d{4})?$/))) {
    m = MONTHS.findIndex((x) => r![2].toLowerCase().startsWith(x.toLowerCase())) + 1;
    d = +r[1];
  }
  if (!m || !d || m < 1 || m > 12 || d < 1 || d > DAYS_IN[m - 1]) return null;
  return `${MONTHS[m - 1]} ${d}`;
}

function parseCoins(raw: string): number | null {
  if (!raw.trim()) return 0;
  const n = Number(raw.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

/**
 * Check every data row: build the name, clean the contact details, then sort it into ready,
 * already a member (matched by phone or email; their coins aren't touched), a repeat of an
 * earlier row, or can't be imported.
 */
/** What the user typed over a row in the review step, keyed by file line, raw as typed. */
export type RowEdits = Record<number, Partial<Record<ImportField, string>>>;

export function checkRows(
  rows: string[][],
  map: ColumnMap,
  existing: { phone: string; email: string; name?: string }[],
  edits: RowEdits = {}
): CheckedRow[] {
  const memberPhones = new Map(existing.map((c) => [normalizePhone(c.phone), c.name] as const));
  const memberEmails = new Map(existing.map((c) => [c.email.toLowerCase(), c.name] as const));
  const seenPhones = new Set<string>();
  const seenEmails = new Set<string>();
  // An edit replaces the file's cell for that row, even when the field has no column.
  const cell = (r: string[], f: ImportField, line: number) => {
    const typed = edits[line]?.[f];
    if (typed !== undefined) return typed.trim();
    return map[f] === null ? "" : (r[map[f]!] ?? "").trim();
  };

  return rows.map((r, i) => {
    const line = i + 2;
    const issues: string[] = [];
    const name = (cell(r, "name", line) || [cell(r, "firstName", line), cell(r, "lastName", line)].filter(Boolean).join(" ")).replace(/\s+/g, " ");

    const rawPhone = cell(r, "phone", line);
    const phone = rawPhone ? normalizePhone(rawPhone) : null;
    if (rawPhone && !phone) issues.push(`Phone "${rawPhone}" isn't a valid number`);

    const rawEmail = cell(r, "email", line);
    const email = rawEmail ? normalizeEmail(rawEmail) : null;
    if (rawEmail && !email) issues.push(`Email "${rawEmail}" isn't valid`);

    const rawBirthday = cell(r, "birthday", line);
    const birthday = rawBirthday ? normalizeBirthday(rawBirthday) : null;
    if (rawBirthday && !birthday) issues.push(`Birthday "${rawBirthday}" not recognised, left blank`);

    const rawCoins = cell(r, "coins", line);
    const parsed = parseCoins(rawCoins);
    if (parsed === null) issues.push(`Coin balance "${rawCoins}" isn't a number, set to 0`);
    const coins = parsed ?? 0;

    const base = { line, name: name || "No name", phone: phone ?? undefined, email: email ?? undefined, birthday: birthday ?? undefined, coins };

    if (!name) return { ...base, status: "error", issues: ["No name"] };
    if (!phone && !email) {
      const why = issues.find((x) => x.startsWith("Phone") || x.startsWith("Email"));
      return { ...base, status: "error", issues: [why ? `${why}, and no other contact` : "No phone or email, so they can't be matched or contacted"] };
    }

    const matched = (phone && memberPhones.has(phone) ? memberPhones.get(phone) : undefined) ?? (email && memberEmails.has(email) ? memberEmails.get(email) : undefined);
    if ((phone && memberPhones.has(phone)) || (email && memberEmails.has(email)))
      return { ...base, status: "member", issues: [matched ? `Already a member as ${matched}, coins not changed` : "Already a member, coins not changed"] };

    const repeat = (phone && seenPhones.has(phone)) || (email && seenEmails.has(email));
    if (phone) seenPhones.add(phone);
    if (email) seenEmails.add(email);
    if (repeat) return { ...base, status: "duplicate", issues: ["Same phone or email as an earlier row"] };

    return { ...base, status: "ready", issues };
  });
}

/** SMS length: 160 characters per message, 153 per part once it's split. */
export function smsParts(text: string) {
  const n = text.length;
  return n <= 160 ? 1 : Math.ceil(n / 153);
}

/** A CSV a business can fill in when its old tool has no export. */
export const TEMPLATE_CSV = "Full Name,Phone,Email,Birthday,Coin Balance\nJane Smith,(212) 555-0100,jane@example.com,Mar 14,25\n";
