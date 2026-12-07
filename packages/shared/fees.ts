// Sparkr's cut of a paid influencer campaign, by campaign size (docs/08-business-model.md).
// Barter campaigns are free. The business pays the whole amount from its wallet; Sparkr
// keeps the fee and the influencer gets the rest.

export function sparkrFeePct(amount: number) {
  if (amount < 100) return 10;
  if (amount <= 300) return 15;
  return 20;
}

/** Splits a wallet payment into Sparkr's fee and the influencer's share. */
export function splitPayout(amount: number) {
  const pct = sparkrFeePct(amount);
  const fee = Math.round(amount * pct) / 100;
  return { pct, fee, influencer: Math.round((amount - fee) * 100) / 100 };
}
