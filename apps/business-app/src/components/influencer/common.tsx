import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { PLATFORM_DELIVERABLES, type CreatorCampaign, type CreatorCategory, type CreatorProfile, type CreatorStage } from "@sparkr/shared";
import { Badge, Button, IconTile, money, OptionCard, PlatformRow, Text, type IconName, type Tone } from "../business/kit";
import { formatMinutes } from "../business/DateTimeSheets";
import { netPay } from "../../context/InfluencerContext";
import { cn } from "../../lib/utils";

// Building blocks for the influencer screens, on top of the business kit so both roles share
// one visual language: campaign cards, the pipeline stages, eligibility and date helpers.

export const CATEGORY: Record<CreatorCategory, { icon: IconName; tone: Tone }> = {
  Restaurant: { icon: "restaurant", tone: "primary" },
  Cafe: { icon: "cafe", tone: "accent" },
  Bar: { icon: "wine", tone: "warning" },
  "Nail salon": { icon: "color-palette", tone: "warning" },
  Spa: { icon: "leaf", tone: "success" },
};

/** The pipeline, in order (Feature 22). */
export const STAGES: { key: CreatorStage; label: string; icon: IconName; tone: Tone }[] = [
  { key: "invited", label: "Invited", icon: "mail-unread-outline", tone: "accent" },
  { key: "applied", label: "Applied", icon: "paper-plane-outline", tone: "neutral" },
  { key: "hired", label: "Hired", icon: "checkmark-circle-outline", tone: "success" },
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
// Money & eligibility
// ---------------------------------------------------------------------------

/** "$127.50 + $120 credit" or "$40 credit". Paid amounts are after Sparkr's fee. */
export function payLabel(c: CreatorCampaign) {
  return c.type === "paid" ? `${money(netPay(c), true)} + ${money(c.credit)} credit` : `${money(c.credit)} credit`;
}

export const deliverables = (c: CreatorCampaign) => c.platforms.map((p) => PLATFORM_DELIVERABLES[p]);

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
 * One campaign as a tappable white card: category tile, business and title, what it pays,
 * platforms and a status line. `showStage` swaps the match badge for the pipeline stage.
 */
export function CampaignCard({
  c,
  onPress,
  onToggleSave,
  showStage,
  className,
}: {
  c: CreatorCampaign;
  onPress: () => void;
  onToggleSave?: () => void;
  showStage?: boolean;
  className?: string;
}) {
  const cat = CATEGORY[c.category];
  const stage = c.stage ? stageMeta(c.stage) : null;
  return (
    <OptionCard column onPress={onPress} className={className}>
      <View className="flex-row items-start">
        <View className="mr-3">
          <IconTile icon={cat.icon} tone={cat.tone} size={46} />
        </View>
        <View className="flex-1">
          <Text className="text-xs text-textMuted" numberOfLines={1}>
            {c.business} · {c.neighborhood}
          </Text>
          <Text className="text-base font-bold leading-[22px]" numberOfLines={2}>
            {c.title}
          </Text>
        </View>
        {onToggleSave ? (
          <Button
            variant="ghost"
            size="icon"
            className="-mr-2 -mt-2 rounded-full"
            onPress={onToggleSave}
            accessibilityLabel={c.saved ? "Remove from saved" : "Save for later"}
          >
            <Ionicons name={c.saved ? "bookmark" : "bookmark-outline"} size={20} color={c.saved ? colors.primaryDeep : colors.textMuted} />
          </Button>
        ) : null}
      </View>

      <View className="flex-row items-center justify-between mt-3">
        <Text className="text-[15px] font-extrabold text-primaryDeep">{payLabel(c)}</Text>
        <PlatformRow platforms={c.platforms} size={16} />
      </View>

      <View className="flex-row flex-wrap items-center gap-2 mt-3">
        {showStage && stage ? <Badge label={stage.label} tone={stage.tone} icon={stage.icon} /> : null}
        {!showStage && c.featured ? <Badge label="Featured" tone="accent" icon="star" /> : null}
        {!showStage ? <Badge label={`${c.match}% match`} tone="success" icon="sparkles" /> : null}
        <Text className={cn("text-xs text-textMuted flex-1")} numberOfLines={1}>
          {showStage && c.stageNote ? c.stageNote : `${c.type === "paid" ? "Paid" : "Barter"} · ${c.slotsLeft} of ${c.slotsTotal} slots left`}
        </Text>
      </View>
    </OptionCard>
  );
}
