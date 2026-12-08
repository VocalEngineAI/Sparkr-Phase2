import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { PLATFORM_DELIVERABLES, type CreatorCampaign, type CreatorCategory, type InfluencerPlatform } from "@sparkr/shared";
import { BottomSheet } from "../business/BottomSheet";
import { DatePickerSheet, formatDate, formatMinutes, TimePickerSheet } from "../business/DateTimeSheets";
import Field from "../business/Field";
import { Button, CheckCircle, Chips, InfoBanner, money, OptionCard, PlatformIcon, platformLabel, Segmented, SwitchRow, Text } from "../business/kit";
import { SelectField } from "../business/Picker";
import { addDaysIso } from "../../context/InfluencerContext";
import { todayIso } from "./common";

// Bottom sheets for the influencer flows. Each one resets when it opens and hands its result
// to the screen, which owns the state (through InfluencerContext).

const guestOptions = (max: number) => Array.from({ length: Math.max(1, max) }, (_, i) => [String(i + 1), i === 0 ? "Just me" : `${i + 1} people`] as const);

function SheetFooter({ onCancel, label, onSubmit, disabled, icon }: { onCancel: () => void; label: string; onSubmit: () => void; disabled?: boolean; icon?: React.ComponentProps<typeof Ionicons>["name"] }) {
  return (
    <>
      <Button variant="ghost" onPress={onCancel}>
        <Text>Cancel</Text>
      </Button>
      <Button className="px-6" onPress={onSubmit} disabled={disabled}>
        {icon ? <Ionicons name={icon} size={16} color={colors.onPrimary} /> : null}
        <Text>{label}</Text>
      </Button>
    </>
  );
}

// ---------------------------------------------------------------------------
// Apply
// ---------------------------------------------------------------------------

export function ApplySheet({
  campaign,
  visible,
  onClose,
  onApply,
}: {
  campaign: CreatorCampaign;
  visible: boolean;
  onClose: () => void;
  onApply: (note: string, guests: number) => void;
}) {
  const [note, setNote] = useState("");
  const [guests, setGuests] = useState("1");
  useEffect(() => {
    if (visible) {
      setNote("");
      setGuests(String(Math.min(2, campaign.partySize)));
    }
  }, [visible, campaign.partySize]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Apply to campaign"
      subtitle={`${campaign.title} · ${campaign.business}`}
      footer={<SheetFooter onCancel={onClose} label="Send application" icon="paper-plane-outline" onSubmit={() => onApply(note.trim(), Number(guests))} />}
    >
      <View className="gap-5 pb-2">
        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">YOU'LL POST</Text>
          {campaign.platforms.map((p, i) => (
            <View key={p} className={`flex-row items-center py-3 ${i < campaign.platforms.length - 1 ? "border-b border-border" : ""}`}>
              <PlatformIcon platform={p} size={18} />
              <Text className="ml-3 flex-1 font-semibold">{platformLabel(p)}</Text>
              <Text className="text-sm text-textMuted">{PLATFORM_DELIVERABLES[p]}</Text>
            </View>
          ))}
        </View>

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">PARTY SIZE</Text>
          <Chips options={guestOptions(campaign.partySize)} value={guests} onChange={setGuests} />
        </View>

        <Field
          label="Note to the business (optional)"
          hint="Why you'd be a great fit, content ideas…"
          value={note}
          onChangeText={setNote}
          multiline
          helper={`${note.length}/300`}
          maxLength={300}
        />

        <InfoBanner
          icon="information-circle-outline"
          text="If you're hired, you book a visit during their hours and post within 10 days of it. You post on your own accounts; no approval is needed before posting."
        />
      </View>
    </BottomSheet>
  );
}

// ---------------------------------------------------------------------------
// Book a visit
// ---------------------------------------------------------------------------

export function BookVisitSheet({
  campaign,
  visible,
  onClose,
  onBook,
}: {
  campaign: CreatorCampaign;
  visible: boolean;
  onClose: () => void;
  onBook: (iso: string, minutes: number, guests: number) => void;
}) {
  const [date, setDate] = useState(addDaysIso(todayIso(), 1));
  const [time, setTime] = useState(18 * 60);
  const [guests, setGuests] = useState("1");
  const [sheet, setSheet] = useState<"date" | "time" | null>(null);
  useEffect(() => {
    if (!visible) return;
    setDate(campaign.visit?.iso ?? addDaysIso(todayIso(), 1));
    setTime(campaign.visit?.minutes ?? 18 * 60);
    setGuests(String(campaign.visit?.guests ?? Math.min(2, campaign.partySize)));
  }, [visible, campaign]);

  const late = date > campaign.endsIso;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={campaign.visit ? "Change your visit" : "Book your visit"}
      subtitle={`${campaign.business} · ${campaign.visitHours}`}
      footer={<SheetFooter onCancel={onClose} label={campaign.visit ? "Request change" : "Book visit"} icon="calendar-outline" disabled={late} onSubmit={() => onBook(date, time, Number(guests))} />}
    >
      <View className="gap-5 pb-2">
        <View className="flex-row gap-5">
          <SelectField className="flex-1" label="Date" value={formatDate(date)} onPress={() => setSheet("date")} />
          <SelectField className="flex-1" label="Time" value={formatMinutes(time)} onPress={() => setSheet("time")} />
        </View>
        {late ? <Text className="text-xs text-coral -mt-3">The campaign ends {campaign.endDate}. Pick an earlier day.</Text> : null}

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">PARTY SIZE</Text>
          <Chips options={guestOptions(campaign.partySize)} value={guests} onChange={setGuests} />
        </View>

        <View className="rounded-2xl bg-muted p-4 gap-1.5">
          <Row icon="time-outline" text={`Visit hours: ${campaign.visitHours}`} />
          <Row icon="images-outline" text={`Post due 10 days after: ${formatDate(addDaysIso(date, 10))}`} />
          <Row icon="pricetag-outline" text={`${money(campaign.credit)} credit covers your bill`} />
        </View>
        {campaign.visit ? (
          <Text className="text-xs text-textMuted leading-4">A new time needs the business's OK. Your current booking stays until they approve.</Text>
        ) : null}
      </View>

      <DatePickerSheet visible={sheet === "date"} onClose={() => setSheet(null)} title="Visit on" value={date} minDate={todayIso()} onSelect={setDate} />
      <TimePickerSheet visible={sheet === "time"} onClose={() => setSheet(null)} title="Arrive at" value={time} onSelect={setTime} />
    </BottomSheet>
  );
}

function Row({ icon, text }: { icon: React.ComponentProps<typeof Ionicons>["name"]; text: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <Ionicons name={icon} size={15} color={colors.textMuted} />
      <Text className="text-[13px] text-textMuted flex-1">{text}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Submit live links (Feature 23)
// ---------------------------------------------------------------------------

const DOMAINS: Record<InfluencerPlatform, RegExp> = {
  instagram: /instagram\.com\//i,
  tiktok: /tiktok\.com\//i,
  youtube: /(youtube\.com|youtu\.be)\//i,
  rednote: /(xiaohongshu\.com|xhslink\.com|rednote)/i,
};

export function SubmitLinksSheet({
  campaign,
  visible,
  onClose,
  onSubmit,
}: {
  campaign: CreatorCampaign;
  visible: boolean;
  onClose: () => void;
  onSubmit: (links: { platform: InfluencerPlatform; url: string }[]) => void;
}) {
  const [urls, setUrls] = useState<Partial<Record<InfluencerPlatform, string>>>({});
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (visible) {
      setUrls({});
      setTouched(false);
    }
  }, [visible]);

  const errorFor = (p: InfluencerPlatform) => {
    const u = (urls[p] ?? "").trim();
    if (!u) return "Paste the link to your live post.";
    if (!/^https?:\/\//i.test(u) || !DOMAINS[p].test(u)) return `That doesn't look like a ${platformLabel(p)} link.`;
    return null;
  };
  const valid = campaign.platforms.every((p) => !errorFor(p));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Submit live links"
      subtitle={`${campaign.title} · ${campaign.business}`}
      footer={
        <SheetFooter
          onCancel={onClose}
          label="Submit"
          icon="link-outline"
          disabled={touched && !valid}
          onSubmit={() => {
            setTouched(true);
            if (valid) onSubmit(campaign.platforms.map((p) => ({ platform: p, url: (urls[p] ?? "").trim() })));
          }}
        />
      }
    >
      <View className="gap-4 pb-2">
        {campaign.platforms.map((p) => (
          <View key={p}>
            <View className="flex-row items-center gap-2 mb-1">
              <PlatformIcon platform={p} size={16} />
              <Text className="text-sm font-semibold">{platformLabel(p)}</Text>
              <Text className="text-xs text-textMuted">· {PLATFORM_DELIVERABLES[p]}</Text>
            </View>
            <Field
              label="Live post link"
              hint={p === "instagram" ? "https://instagram.com/reel/…" : p === "tiktok" ? "https://tiktok.com/@you/video/…" : "https://…"}
              value={urls[p] ?? ""}
              onChangeText={(v) => setUrls((x) => ({ ...x, [p]: v }))}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              error={touched ? errorFor(p) : null}
            />
          </View>
        ))}
        <InfoBanner text="Sparkr checks the post on your account where the platform allows it; otherwise the business confirms. They have 7 days to ask for caption or hashtag changes, then it's approved automatically." />
      </View>
    </BottomSheet>
  );
}

// ---------------------------------------------------------------------------
// Dispute
// ---------------------------------------------------------------------------

export const DISPUTE_REASONS = [
  "Agreed offer or credit not given",
  "Payment not received",
  "Visit refused or cancelled on arrival",
  "Asked for changes beyond caption or hashtags",
  "Something else",
];

export function DisputeSheet({
  campaign,
  visible,
  onClose,
  onSubmit,
}: {
  campaign: CreatorCampaign;
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: string, detail: string) => void;
}) {
  const [reason, setReason] = useState<string | null>(null);
  const [detail, setDetail] = useState("");
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (visible) {
      setReason(null);
      setDetail("");
      setTouched(false);
    }
  }, [visible]);
  const valid = !!reason && detail.trim().length >= 10;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Raise a dispute"
      subtitle={`${campaign.title} · ${campaign.business}`}
      footer={
        <SheetFooter
          onCancel={onClose}
          label="Submit dispute"
          disabled={touched && !valid}
          onSubmit={() => {
            setTouched(true);
            if (valid && reason) onSubmit(reason, detail.trim());
          }}
        />
      }
    >
      <View className="gap-4 pb-2">
        <Text className="text-xs font-semibold text-textMuted">WHAT HAPPENED?</Text>
        <View className="gap-2.5 -mt-2">
          {DISPUTE_REASONS.map((r) => (
            <OptionCard key={r} selected={reason === r} onPress={() => setReason(r)} pad="px-4 py-3.5" accessibilityRole="radio">
              <Text className="flex-1 font-semibold text-[15px]">{r}</Text>
              <CheckCircle on={reason === r} />
            </OptionCard>
          ))}
        </View>
        {touched && !reason ? <Text className="text-xs text-coral -mt-2">Choose what went wrong.</Text> : null}
        <Field
          label="Details"
          hint="Dates, what was agreed and what happened"
          value={detail}
          onChangeText={setDetail}
          multiline
          error={touched && detail.trim().length < 10 ? "Add a few details so Sparkr can review it." : null}
        />
        <InfoBanner text="Sparkr reviews both sides and replies within 2 business days. The business is told a dispute was opened." />
      </View>
    </BottomSheet>
  );
}

// ---------------------------------------------------------------------------
// Discover filters (Feature 21)
// ---------------------------------------------------------------------------

export type DiscoverFilters = {
  category: "all" | CreatorCategory;
  pay: "any" | "paid" | "barter";
  platform: "any" | InfluencerPlatform;
  distance: "any" | "2" | "5" | "10";
  /** Minimum followers the campaign asks for, at most this (i.e. ones I can meet). */
  eligibleOnly: boolean;
  endingSoon: boolean;
  sort: "match" | "pay" | "distance" | "ending";
};

export const DEFAULT_FILTERS: DiscoverFilters = { category: "all", pay: "any", platform: "any", distance: "any", eligibleOnly: false, endingSoon: false, sort: "match" };

export function activeFilterCount(f: DiscoverFilters) {
  return [f.category !== "all", f.pay !== "any", f.platform !== "any", f.distance !== "any", f.eligibleOnly, f.endingSoon].filter(Boolean).length;
}

export function FiltersSheet({
  visible,
  value,
  onClose,
  onApply,
  region,
}: {
  visible: boolean;
  value: DiscoverFilters;
  onClose: () => void;
  onApply: (f: DiscoverFilters) => void;
  region: string;
}) {
  const [f, setF] = useState(value);
  useEffect(() => {
    if (visible) setF(value);
  }, [visible, value]);
  const set = <K extends keyof DiscoverFilters>(k: K, v: DiscoverFilters[K]) => setF((x) => ({ ...x, [k]: v }));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Filters"
      subtitle={`Campaigns in ${region}`}
      footer={
        <>
          <Button variant="ghost" onPress={() => setF(DEFAULT_FILTERS)}>
            <Text>Reset</Text>
          </Button>
          <Button className="px-6" onPress={() => onApply(f)}>
            <Text>Show campaigns</Text>
          </Button>
        </>
      }
    >
      <View className="gap-5 pb-2">
        <Group label="SORT BY">
          <Chips
            options={[
              ["match", "Best match"],
              ["pay", "Highest pay"],
              ["distance", "Nearest"],
              ["ending", "Ending soon"],
            ]}
            value={f.sort}
            onChange={(v) => set("sort", v)}
          />
        </Group>
        <Group label="CATEGORY">
          <Chips
            options={[
              ["all", "All"],
              ["Restaurant", "Restaurants"],
              ["Cafe", "Cafés"],
              ["Bar", "Bars"],
              ["Nail salon", "Nail salons"],
              ["Spa", "Spas"],
            ]}
            value={f.category}
            onChange={(v) => set("category", v)}
          />
        </Group>
        <Group label="COMPENSATION">
          <Segmented
            options={[
              ["any", "Any"],
              ["paid", "Paid"],
              ["barter", "Barter"],
            ]}
            value={f.pay}
            onChange={(v) => set("pay", v)}
          />
        </Group>
        <Group label="PLATFORM">
          <Chips
            options={[
              ["any", "Any"],
              ["instagram", "Instagram"],
              ["tiktok", "TikTok"],
              ["youtube", "YouTube"],
              ["rednote", "RedNote"],
            ]}
            value={f.platform}
            onChange={(v) => set("platform", v)}
          />
        </Group>
        <Group label="DISTANCE">
          <Chips
            options={[
              ["any", "Any"],
              ["2", "Within 2 mi"],
              ["5", "Within 5 mi"],
              ["10", "Within 10 mi"],
            ]}
            value={f.distance}
            onChange={(v) => set("distance", v)}
          />
        </Group>
        <View>
          <SwitchRow title="Only ones I qualify for" description="Your verified platforms and follower counts meet the minimum." value={f.eligibleOnly} onValueChange={(v) => set("eligibleOnly", v)} />
          <SwitchRow title="Ending in the next 30 days" description="Campaign dates close soon." value={f.endingSoon} onValueChange={(v) => set("endingSoon", v)} last />
        </View>
      </View>
    </BottomSheet>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View>
      <Text className="text-xs font-semibold text-textMuted mb-2">{label}</Text>
      {children}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Cash out
// ---------------------------------------------------------------------------

export function CashOutSheet({
  visible,
  available,
  method,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  available: number;
  method: string;
  onClose: () => void;
  onConfirm: (amount: number) => void;
}) {
  const [amount, setAmount] = useState("");
  useEffect(() => {
    if (visible) setAmount(available.toFixed(2));
  }, [visible, available]);
  const n = Number(amount.replace(/[^0-9.]/g, ""));
  const error = !n ? "Enter an amount." : n > available ? `You have ${money(available, true)} available.` : n < 10 ? "The minimum is $10." : null;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Cash out"
      subtitle={`${money(available, true)} available`}
      footer={<SheetFooter onCancel={onClose} label={n && !error ? `Cash out ${money(n, true)}` : "Cash out"} disabled={!!error} onSubmit={() => onConfirm(Math.round(n * 100) / 100)} />}
    >
      <View className="gap-4 pb-2">
        <Field label="Amount" hint="0.00" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" error={amount ? error : null} />
        <Chips
          options={[
            ["all", "All"],
            ["100", "$100"],
            ["200", "$200"],
          ]}
          value={amount === available.toFixed(2) ? "all" : amount === "100" ? "100" : amount === "200" ? "200" : ("" as "all")}
          onChange={(v) => setAmount(v === "all" ? available.toFixed(2) : v)}
        />
        <View className="flex-row items-center rounded-2xl bg-muted p-4">
          <Ionicons name="business-outline" size={18} color={colors.primaryDeep} />
          <View className="flex-1 ml-3">
            <Text className="font-semibold">{method}</Text>
            <Text className="text-xs text-textMuted">Arrives in 1–2 business days · no fee</Text>
          </View>
        </View>
      </View>
    </BottomSheet>
  );
}
