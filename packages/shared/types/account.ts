// More tab: business wallet, One-Tab add-on, settings, help.

export type WalletTransaction = {
  id: string;
  kind: "topup" | "campaign" | "sms" | "ai" | "addon" | "sponsored";
  title: string;
  /** Positive for top-ups, negative for spend. */
  amount: number;
  /** "YYYY-MM-DD", so a statement can be cut to a date range. */
  date: string;
  /** Clock time within that date, e.g. "2:14 PM". */
  time: string;
  /** Every movement is invoiced automatically (slide 47). */
  invoice: string;
  /** Card the money moved on, for top-ups. */
  method?: string;
  /** Where the money went, e.g. an influencer's share and Sparkr's fee. */
  breakdown?: { label: string; amount: number }[];
};

/**
 * A paid campaign the business owes from its wallet. Payment is due within 72 hours of
 * approving the post; Sparkr takes its cut and the influencer gets the rest (docs/08).
 */
export type WalletDue = {
  id: string;
  campaign: string;
  handle: string;
  /** Total to come out of the wallet. */
  amount: number;
  /** Hours left of the 72, so the screen can show how urgent it is. */
  hoursLeft: number;
  approvedOn: string;
};

export type PaymentMethod = {
  id: string;
  brand: "visa" | "mastercard" | "amex";
  last4: string;
  /** "MM/YY" */
  expiry: string;
  isDefault: boolean;
};

export type Invoice = {
  id: string;
  number: string;
  date: string;
  description: string;
  amount: number;
};

export type OneTabStep = {
  label: string;
  detail: string;
  date?: string;
  done: boolean;
};

export type NfcTag = {
  id: string;
  location: string;
  status: "active" | "inactive";
  tapsThisMonth: number;
};

export type OneTabPage = {
  status: "not_started" | "in_review" | "approved" | "live";
  url: string;
  steps: OneTabStep[];
  nfcTags: NfcTag[];
};

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

/** A Help & Support guide article: a short intro, then headed steps. */
export type GuideArticle = {
  id: string;
  title: string;
  intro: string;
  sections: { heading: string; body: string }[];
};
