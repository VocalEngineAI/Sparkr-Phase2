import React from "react";
import { View } from "react-native";
import { Icon } from "@sparkr/ui/components/icons";
import { colors } from "@sparkr/ui";
import { PLATFORM_DELIVERABLES, type CreatorCampaign, type CreatorCategory, type CreatorProfile, type CreatorStage, type GeoPoint } from "@sparkr/shared";
import { Badge, Button, IconTile, money, OptionCard, PlatformRow, Text, type IconName, type Tone } from "@sparkr/ui/components/kit";
import { formatMinutes } from "@sparkr/ui/components/DateTimeSheets";
import { CampaignCoverMedia } from "../CampaignCoverMedia";

// Building blocks for the influencer screens, on top of the business kit so both roles share
// one visual language: campaign cards, the pipeline stages, eligibility and date helpers.

export const CATEGORY: Record<CreatorCategory, { icon: IconName; tone: Tone }> = {
  Restaurant: { icon: "restaurant", tone: "primary" },
  Cafe: { icon: "cafe", tone: "accent" },
  Bar: { icon: "wine", tone: "warning" },
  "Nail salon": { icon: "color-palette", tone: "warning" },
  Spa: { icon: "leaf", tone: "success" },
};

/**
 * The pipeline as the creator sees it, in order (Feature 22). "Hired" isn't shown on its own:
 * a hired creator's next step is booking the visit, so it reads as Scheduled everywhere (the
 * card's status line still says "book your visit"). The data keeps the `hired` stage because
 * it drives that step.
 */
export const STAGES: { key: CreatorStage; label: string; icon: IconName; tone: Tone }[] = [
  { key: "invited", label: "Invited", icon: "mail-unread-outline", tone: "accent" },
  { key: "applied", label: "Applied", icon: "paper-plane-outline", tone: "neutral" },
  { key: "hired", label: "Hired", icon: "ribbon-outline", tone: "accent" },
  { key: "scheduled", label: "Scheduled", icon: "calendar-outline", tone: "primary" },
  { key: "posted", label: "Posted", icon: "images-outline", tone: "primary" },
  { key: "completed", label: "Completed", icon: "trophy-outline", tone: "success" },
];
export const stageMeta = (s: CreatorStage) => STAGES.find((x) => x.key === s)!;

// ---------------------------------------------------------------------------
// Dates ("YYYY-MM-DD" strings, like the business side)
// ---------------------------------------------------------------------------

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Whole days from today to `iso` (negative = past). */
export function daysUntil(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date();
  const a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - a) / 86400000);
}

/** "Thu, Dec 10" */
export function dayLabel(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** "today", "tomorrow", "in 5 days", "2 days ago" */
export function relDays(iso: string) {
  const n = daysUntil(iso);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

export const visitLabel = (c: CreatorCampaign) => (c.visit ? `${dayLabel(c.visit.iso)} · ${formatMinutes(c.visit.minutes)}` : "");

// ---------------------------------------------------------------------------
// Distance
// ---------------------------------------------------------------------------

/** Straight-line miles between two points (haversine). */
export function milesBetween(a: GeoPoint, b: GeoPoint) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

/** "0.4 mi", "2.3 mi", "12 mi" */
export function milesLabel(mi: number) {
  return `${mi < 10 ? Math.round(mi * 10) / 10 : Math.round(mi)} mi`;
}

// ---------------------------------------------------------------------------
// Money & eligibility
// ---------------------------------------------------------------------------

/** "$127.50 + $120 credit" or "$40 credit". Paid amounts are after Sparkr's fee. */
export function payLabel(c: CreatorCampaign) {
  return `${money(c.credit)} credit`;
}

export const deliverables = (c: CreatorCampaign) => c.platforms.map((p) => PLATFORM_DELIVERABLES[p]);

/**
 * Each platform's fixed deliverables (slide 38) as separate pieces with a format icon, for
 * "What you'll post" and proof of posting. Same content as `PLATFORM_DELIVERABLES`, split up.
 * `proof` is what the business gets: the live `link`, or `screenshots` (`count` of them) for
 * Stories, which expire after 24 hours and leave no link behind.
 */
export type DeliverableItem = { icon: IconName; label: string; proof: "link" | "screenshots"; count: number };
export const DELIVERABLE_ITEMS: Record<CreatorCampaign["platforms"][number], DeliverableItem[]> = {
  instagram: [
    { icon: "film-outline", label: "1 Reel", proof: "link", count: 1 },
    { icon: "albums-outline", label: "2 Stories", proof: "screenshots", count: 2 },
  ],
  tiktok: [{ icon: "videocam-outline", label: "1 video", proof: "link", count: 1 }],
  youtube: [{ icon: "phone-portrait-outline", label: "1 Short", proof: "link", count: 1 }],
  rednote: [{ icon: "images-outline", label: "1 post or video", proof: "link", count: 1 }],
};

/** Proof still missing for a campaign: links not added and screenshots short of the count. */
export function missingProof(c: CreatorCampaign) {
  const out: string[] = [];
  for (const p of c.platforms)
    for (const d of DELIVERABLE_ITEMS[p]) {
      if (d.proof === "link" && !c.liveLinks?.some((l) => l.platform === p)) out.push(`${d.label} link`);
      if (d.proof === "screenshots" && (c.screenshots?.filter((x) => x.platform === p).length ?? 0) < d.count) out.push(`${d.label} screenshots`);
    }
  return out;
}

export function compactFollowers(n: number) {
  return n >= 1000 ? `${Math.round(n / 100) / 10}K`.replace(".0K", "K") : String(n);
}

/**
 * Whether the influencer can apply: only platforms Sparkr verified for them count, and they
 * need the follower minimum on at least one of the campaign's platforms.
 */
export function eligibility(c: CreatorCampaign, profile: CreatorProfile): { ok: true } | { ok: false; reason: string } {
  const verified = profile.accounts.filter((a) => a.status === "verified" && c.platforms.includes(a.platform));
  if (!verified.length) {
    const pending = profile.accounts.find((a) => a.status === "pending" && c.platforms.includes(a.platform));
    return { ok: false, reason: pending ? "Your account on this platform is still being verified" : "Link a verified account on this platform to apply" };
  }
  if (c.minFollowers && !verified.some((a) => (a.followers ?? 0) >= c.minFollowers))
    return { ok: false, reason: `Needs ${compactFollowers(c.minFollowers)}+ followers on one of its platforms` };
  if (c.slotsLeft <= 0) return { ok: false, reason: "All slots are filled" };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Campaign card
// ---------------------------------------------------------------------------

/**
 * One campaign as a tappable white card: the business's cover photo or video, category tile, business and title, what it pays,
 * platforms and a status line. `showStage` adds the pipeline stage badge.
 */
export function CampaignCard({
  c,
  onPress,
  onToggleSave,
  showStage,
  distanceMi,
  hideLocation,
  className,
}: {
  c: CreatorCampaign;
  /** Miles from wherever the creator is searching; shown after the neighbourhood. */
  distanceMi?: number;
  /** Just the business name on top; the neighbourhood and distance wait for the detail screen. */
  hideLocation?: boolean;
  onPress: () => void;
  onToggleSave?: () => void;
  showStage?: boolean;
  className?: string;
}) {
  const cat = CATEGORY[c.category];
  const stage = c.stage ? stageMeta(c.stage) : null;
  return (
    <OptionCard column onPress={onPress} className={className}>
      <CampaignCoverMedia cover={c.cover} className="mb-3.5" />
      <View className="flex-row items-start">
        <View className="mr-3">
          <IconTile icon={cat.icon} tone={cat.tone} size={46} />
        </View>
        <View className="flex-1">
          <Text className="text-xs text-textMuted" numberOfLines={1}>
            {c.business}
            {hideLocation ? "" : ` · ${c.neighborhood}${distanceMi !== undefined ? ` · ${milesLabel(distanceMi)}` : ""}`}
          </Text>
          <Text className="text-base font-bold leading-[22px]" numberOfLines={2}>
            {c.title}
          </Text>
          <View className="mt-1.5">
            <Badge
              label={`${c.slotsLeft} ${c.slotsLeft === 1 ? "slot" : "slots"} left`}
              tone={c.slotsLeft <= 2 ? "warning" : "accent"}
              icon="flash"
            />
          </View>
        </View>
        {onToggleSave ? (
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2 -mt-2 rounded-full"
            onPress={onToggleSave}
            accessibilityLabel={c.saved ? "Remove from saved" : "Save for later"}
          >
            <Icon name={c.saved ? "bookmark" : "bookmark-outline"} size={20} color={c.saved ? colors.primaryDeep : colors.textMuted} />
          </Button>
        ) : null}
      </View>

      {showStage && stage ? (
        <View className="flex-row items-center gap-2 mt-3">
          <Badge label={stage.label} tone={stage.tone} icon={stage.icon} />
          {c.stageNote ? (
            <Text className="flex-1 text-xs text-textMuted text-right" numberOfLines={1}>
              {c.stageNote}
            </Text>
          ) : null}
        </View>
      ) : null}

      <View className="flex-row items-end justify-between mt-3">
        <View>
          <Text className="text-xs text-textMuted">{c.type === "paid" ? "Paid" : "Barter"}</Text>
          {/* Credit only on the card; the cash payment (after Sparkr's fee) is on the detail screen. */}
          <Text className="text-[15px] font-extrabold text-primaryDeep">{money(c.credit)} credit</Text>
        </View>
        <PlatformRow platforms={c.platforms} size={16} />
      </View>
    </OptionCard>
  );
}
