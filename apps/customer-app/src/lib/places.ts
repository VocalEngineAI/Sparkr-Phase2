import { Linking, Platform, Share } from "react-native";
import { mockCustomerLocation, type BusinessCategory, type DealKind, type EventKind, type Place, type SocialPlatform } from "@sparkr/shared";
import type { IconName, Tone } from "@sparkr/ui/components/kit";

// Business helpers shared by every screen: category labels, distance from the customer, open
// hours, and the hand-offs to the phone (call, email, website, maps, socials, share).

export const CATEGORY: Record<BusinessCategory, { label: string; plural: string; icon: IconName; tone: Tone }> = {
  restaurant: { label: "Restaurant", plural: "Restaurants", icon: "restaurant-outline", tone: "accent" },
  nail_salon: { label: "Nail salon", plural: "Nail salons", icon: "color-palette-outline", tone: "warning" },
  spa: { label: "Spa", plural: "Spas", icon: "leaf-outline", tone: "success" },
};

export const DEAL_KIND: Record<DealKind, { label: string; icon: IconName; tone: Tone }> = {
  happy_hour: { label: "Happy hour", icon: "time-outline", tone: "primary" },
  flash: { label: "Flash deal", icon: "flash-outline", tone: "warning" },
  secret_menu: { label: "Secret menu", icon: "key-outline", tone: "neutral" },
  limited_time: { label: "Limited time", icon: "hourglass-outline", tone: "accent" },
};

export const EVENT_KIND: Record<EventKind, { label: string; icon: IconName }> = {
  food: { label: "Food & drink", icon: "restaurant-outline" },
  music: { label: "Music", icon: "musical-notes-outline" },
  wellness: { label: "Wellness", icon: "leaf-outline" },
  class: { label: "Classes", icon: "school-outline" },
  party: { label: "Parties", icon: "sparkles-outline" },
};

// --- Where the customer is ------------------------------------------------------
// GPS is mocked: "Current location" is SoHo, and the customer can browse from another
// neighbourhood instead (picked on Discover). The store (CustomerContext) owns the choice and
// calls `setArea`, so every distance below is measured from it.

export type Area = { key: string; label: string; lat: number; lng: number };

export const AREAS: Area[] = [
  { key: "current", ...mockCustomerLocation },
  { key: "lower_east_side", label: "Lower East Side, New York", lat: 40.7155, lng: -73.9874 },
  { key: "west_village", label: "West Village, New York", lat: 40.7336, lng: -74.0027 },
  { key: "midtown", label: "Midtown, New York", lat: 40.7549, lng: -73.984 },
  { key: "williamsburg", label: "Williamsburg, Brooklyn", lat: 40.7081, lng: -73.9571 },
  { key: "astoria", label: "Astoria, Queens", lat: 40.7644, lng: -73.9235 },
  { key: "flushing", label: "Flushing, Queens", lat: 40.7675, lng: -73.8331 },
];

let here: Area = AREAS[0];

/** Map distance filter (Feature 19: 5, 10 or 25 mi). */
export type Radius = "any" | "5" | "10" | "25";
export const RADII: readonly (readonly [Radius, string])[] = [
  ["any", "Any distance"],
  ["5", "Within 5 mi"],
  ["10", "Within 10 mi"],
  ["25", "Within 25 mi"],
];

/** Moves the point distances are measured from. Only the store calls this. */
export function setArea(a: Area) {
  here = a;
}

export type Units = "mi" | "km";
let units: Units = "mi";

/** Miles or kilometres in every distance label (Settings → Distances). Only the store calls this. */
export function setUnits(u: Units) {
  units = u;
}

/** Miles from the customer, as the crow flies. */
export function distanceMi(p: Place) {
  const R = 3958.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = here;
  const dLat = rad(p.location.lat - a.lat);
  const dLng = rad(p.location.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(p.location.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** A distance (measured in miles) as a label, in the customer's units. */
export function fmtMiles(mi: number) {
  if (mi < 0.1) return "Nearby";
  const v = units === "km" ? mi * 1.609344 : mi;
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${units}`;
}

/** "5:00 PM" → minutes past midnight. */
function minutesOf(t: string) {
  const [time, ap] = t.split(" ");
  const [h, m] = time.split(":").map(Number);
  return ((h % 12) + (ap === "PM" ? 12 : 0)) * 60 + (m || 0);
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Open right now, and the line that says so ("Open · until 10:30 PM"). */
export function openState(p: Place, now = new Date()): { open: boolean; label: string } {
  const today = p.hours.find((h) => h.day === DAY_NAMES[now.getDay()]);
  const yesterday = p.hours.find((h) => h.day === DAY_NAMES[(now.getDay() + 6) % 7]);
  const mins = now.getHours() * 60 + now.getMinutes();
  // Still inside last night's hours (a bar open until 2 AM).
  if (yesterday?.open && yesterday.close && minutesOf(yesterday.close) < minutesOf(yesterday.open) && mins < minutesOf(yesterday.close))
    return { open: true, label: `Open · until ${yesterday.close}` };
  if (today?.open && today.close) {
    const o = minutesOf(today.open);
    const c = minutesOf(today.close);
    const overnight = c < o;
    if (mins >= o && (overnight || mins < c)) return { open: true, label: `Open · until ${today.close}` };
    if (mins < o) return { open: false, label: `Closed · opens ${today.open}` };
  }
  for (let i = 1; i <= 7; i++) {
    const d = p.hours.find((h) => h.day === DAY_NAMES[(now.getDay() + i) % 7]);
    if (d?.open) return { open: false, label: `Closed · opens ${i === 1 ? "tomorrow" : d.day.slice(0, 3)} ${d.open}` };
  }
  return { open: false, label: "Closed" };
}

export const todayName = () => DAY_NAMES[new Date().getDay()];

// --- Hand-offs ---------------------------------------------------------------

export function openDirections(p: Place) {
  const q = encodeURIComponent(`${p.name}, ${p.address}`);
  const url = Platform.OS === "ios" ? `http://maps.apple.com/?daddr=${q}` : `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  return Linking.openURL(url);
}

export const callPlace = (p: Place) => Linking.openURL(`tel:${p.phone.replace(/[^\d+]/g, "")}`);
export const emailPlace = (p: Place) => Linking.openURL(`mailto:${p.email}`);
export const openWebsite = (p: Place) => Linking.openURL(`https://${p.website.replace(/^https?:\/\//, "")}`);

const SOCIAL_URL: Record<SocialPlatform, (h: string) => string> = {
  instagram: (h) => `https://instagram.com/${h.replace("@", "")}`,
  tiktok: (h) => `https://www.tiktok.com/${h.startsWith("@") ? h : `@${h}`}`,
  facebook: (h) => `https://facebook.com/${h}`,
  youtube: (h) => `https://youtube.com/${h.startsWith("@") ? h : `@${h}`}`,
  rednote: (h) => `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(h)}`,
};

export const openSocial = (platform: SocialPlatform, handle: string) => Linking.openURL(SOCIAL_URL[platform](handle));

/** A Sparkr link to the business; whoever opens it signs up to see it (Feature 8). */
export function placeLink(p: Place) {
  return `https://sparkr.app/b/${p.id}`;
}

export function sharePlace(p: Place, what?: string) {
  const url = placeLink(p);
  return Share.share({ message: `${what ?? `${p.name} on Sparkr`} ${url}`, url, title: p.name });
}

/** Bookable start times ("HH:MM") on a day: every `step` minutes (30 by default) from opening
 *  until 90 minutes before closing, skipping times already past today. Empty when the
 *  business is closed. */
export function slotsFor(p: Place, iso: string, step = 30): string[] {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d, 12);
  const h = p.hours.find((x) => x.day === DAY_NAMES[date.getDay()]);
  if (!h?.open || !h.close) return [];
  const open = minutesOf(h.open);
  let close = minutesOf(h.close);
  if (close <= open) close += 24 * 60;
  const now = new Date();
  const isToday = now.getFullYear() === y && now.getMonth() === m - 1 && now.getDate() === d;
  const earliest = isToday ? now.getHours() * 60 + now.getMinutes() + 30 : 0;
  const out: string[] = [];
  for (let t = Math.ceil(open / step) * step; t <= Math.min(close - 90, 23 * 60 + 60 - step); t += step) {
    if (t >= earliest) out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return out;
}
