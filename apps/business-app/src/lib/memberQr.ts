// What a member card's QR code holds, and how the cashier scanner reads it back. One place,
// so the card and the scanner can't drift apart. The backend will later sign these; for now
// the code is just the member's id in a Sparkr link.

const PREFIX = "sparkr://member/";

/** The value encoded in a member's card QR, e.g. "sparkr://member/c_1". */
export function memberQrValue(memberId: string) {
  return `${PREFIX}${memberId}`;
}

/** The member id from a scanned card, or the code as typed in by hand ("c_1", an email). */
export function parseMemberCode(code: string) {
  const c = code.trim();
  return c.toLowerCase().startsWith(PREFIX) ? c.slice(PREFIX.length) : c;
}
