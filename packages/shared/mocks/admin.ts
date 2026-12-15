import type { Announcement, Coupon } from "../types";

export const mockCoupons: Coupon[] = [
  { id: "cp_1", code: "WELCOME50", kind: "fixed", value: 50, businesses: "all", maxUses: 100, uses: 24, expires: "2027-01-31", status: "active" },
  { id: "cp_2", code: "TANGFEATURE", kind: "percent", value: 100, businesses: ["Tang Sushie"], maxUses: 1, uses: 1, expires: "2026-12-01", status: "exhausted" },
  { id: "cp_3", code: "SPRING25", kind: "percent", value: 25, businesses: "all", uses: 61, expires: "2026-11-01", status: "expired" },
];

export const mockAnnouncements: Announcement[] = [
  {
    id: "an_1",
    title: "Happy Hours & Deals is live",
    body: "Businesses can now schedule flash deals and happy hour promotions — free to post.",
    audiences: ["business"],
    start: "2026-12-01",
    active: true,
  },
  {
    id: "an_2",
    title: "Holiday hours reminder",
    body: "Set your special hours for Christmas Eve and Christmas Day before the rush — customers see them on your profile.",
    audiences: ["business"],
    start: "2026-12-10",
    end: "2026-12-26",
    active: true,
  },
  {
    id: "an_3",
    title: "New: Events & Tickets",
    body: "Discover local events from Sparkr businesses and buy tickets right in the app.",
    audiences: ["customer"],
    start: "2026-11-15",
    end: "2026-12-01",
    active: false,
  },
];
