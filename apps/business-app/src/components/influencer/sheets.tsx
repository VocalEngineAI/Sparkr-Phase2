import React, { useEffect, useState } from "react";
import { Image, View } from "react-native";
import { Icon, type IconName } from "@sparkr/ui/components/icons";
import { colors } from "@sparkr/ui";
import { PLATFORM_DELIVERABLES, type CreatorCampaign, type CreatorCategory, type CreatorPlace, type InfluencerPlatform } from "@sparkr/shared";
import Slider from "@react-native-community/slider";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { DatePickerSheet, formatDate, formatMinutes, TimePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import Field from "@sparkr/ui/components/Field";
import { Badge, Button, CheckCircle, money, Note, OptionCard, PlatformIcon, platformLabel, Preset, PresetChoice, PresetRow, Segmented, SwitchRow, Text } from "@sparkr/ui/components/kit";
import RadiusMap from "../business/map/RadiusMap";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { parseVisitHours } from "../business/marketing/visitHours";
import { addDaysIso } from "../../context/InfluencerContext";
import { DELIVERABLE_ITEMS, milesBetween, todayIso } from "./common";
import { pickMedia } from "../../lib/media";

// Bottom sheets for the influencer flows. Each one resets when it opens and hands its result
// to the screen, which owns the state (through InfluencerContext).

const guestOptions = (max: number) => Array.from({ length: Math.max(1, max) }, (_, i) => [String(i + 1), i === 0 ? "Just me" : `${i + 1} people`] as const);

function SheetFooter({ onCancel, label, onSubmit, disabled, icon }: { onCancel: () => void; label: string; onSubmit: () => void; disabled?: boolean; icon?: IconName }) {
  return (
    <>
      <Button variant="ghost" onPress={onCancel}>
        <Text>Cancel</Text>
      </Button>
      <Button className="px-6" onPress={onSubmit} disabled={disabled}>
        {icon ? <Icon name={icon} size={16} color={colors.onPrimary} /> : null}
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
              <PlatformIcon platform={p} size={16} />
              <Text className="ml-3 flex-1 font-semibold">{platformLabel(p)}</Text>
              <Text className="text-sm text-textMuted">{PLATFORM_DELIVERABLES[p]}</Text>
            </View>
          ))}
        </View>

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">PARTY SIZE</Text>
          <PresetChoice options={guestOptions(campaign.partySize)} value={guests} onChange={setGuests} />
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
  // The business's visit days and hours, read from the campaign's "Tue–Fri, 5–7 PM" line.
  // "Any opening hours" (or text that can't be read) leaves every day and time open.
  const hours = parseVisitHours(campaign.visitHours);
  const first = todayIso();
  const last = campaign.endsIso;
  const isOpenDay = (iso: string) => !hours || hours.days.includes(weekday(iso));
  const openDays = nextOpenDays(addDaysIso(first, 1), last, isOpenDay, 4);
  const slots = hours ? timeSlots(hours.from, hours.to) : [12 * 60, 13 * 60, 18 * 60, 19 * 60, 20 * 60];

  const [date, setDate] = useState(addDaysIso(first, 1));
  const [time, setTime] = useState(18 * 60);
  const [guests, setGuests] = useState("1");
  const [sheet, setSheet] = useState<"date" | "time" | null>(null);
  useEffect(() => {
    if (!visible) return;
    setDate(campaign.visit?.iso ?? openDays[0] ?? addDaysIso(first, 1));
    setTime(campaign.visit?.minutes ?? (hours ? hours.from : 18 * 60));
    setGuests(String(campaign.visit?.guests ?? Math.min(2, campaign.partySize)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the sheet opens
  }, [visible, campaign]);

  const error =
    date > last
      ? `The campaign ends ${campaign.endDate}. Pick an earlier day.`
      : !isOpenDay(date)
        ? `${campaign.business} doesn't take visits on ${DAY_LONG[weekday(date)]}s.`
        : hours && (time < hours.from || time >= hours.to)
          ? `Pick a time between ${formatMinutes(hours.from)} and ${formatMinutes(hours.to)}.`
          : null;
  const dayLabel = (iso: string) => (iso === addDaysIso(first, 1) ? "Tomorrow" : formatDate(iso));

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={campaign.visit ? "Change your visit" : "Book your visit"}
      subtitle={`${campaign.business} · ${campaign.visitHours}`}
      footer={<SheetFooter onCancel={onClose} label={campaign.visit ? "Request change" : "Book visit"} icon="calendar-outline" disabled={!!error} onSubmit={() => onBook(date, time, Number(guests))} />}
    >
      <View className="gap-5 pb-2">
        <View>
          <SelectField label="Day" value={dayLabel(date)} onPress={() => setSheet("date")} />
          {openDays.length ? (
            <PresetRow className="mt-3">
              {openDays.map((iso) => (
                <Preset key={iso} label={dayLabel(iso)} selected={date === iso} onPress={() => setDate(iso)} />
              ))}
            </PresetRow>
          ) : null}
        </View>

        <View>
          <SelectField label="Arrive at" value={formatMinutes(time)} onPress={() => setSheet("time")} />
          <PresetRow className="mt-3">
            {slots.map((m) => (
              <Preset key={m} label={formatMinutes(m)} selected={time === m} onPress={() => setTime(m)} />
            ))}
          </PresetRow>
        </View>
        {error ? <Text className="text-xs text-coral -mt-2">{error}</Text> : null}

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">PARTY SIZE</Text>
          <PresetChoice options={guestOptions(campaign.partySize)} value={guests} onChange={setGuests} />
        </View>

        <View className="rounded-2xl bg-muted p-4 gap-1.5">
          <Row icon="images-outline" text={`Post due 10 days after: ${formatDate(addDaysIso(date, 10))}`} />
          <Row icon="pricetag-outline" text={`${money(campaign.credit)} credit covers your bill`} />
        </View>
        {campaign.visit ? (
          <Note className="mt-0">A new time needs the business's OK. Your current booking stays until they approve.</Note>
        ) : null}
      </View>

      <DatePickerSheet
        visible={sheet === "date"}
        onClose={() => setSheet(null)}
        title="Visit on"
        value={date}
        minDate={first}
        maxDate={last}
        isDisabled={(iso) => !isOpenDay(iso)}
        onSelect={setDate}
      />
      <TimePickerSheet visible={sheet === "time"} onClose={() => setSheet(null)} title="Arrive at" value={time} onSelect={setTime} />
    </BottomSheet>
  );
}

const DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const weekday = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
};
/** Up to `n` days from `from` to `to` (inclusive) that pass `ok`. */
function nextOpenDays(from: string, to: string, ok: (iso: string) => boolean, n: number) {
  const out: string[] = [];
  for (let iso = from, i = 0; iso <= to && out.length < n && i < 60; iso = addDaysIso(iso, 1), i++) if (ok(iso)) out.push(iso);
  return out;
}
/** Arrival times inside a visit window: every 30 minutes, or hourly for a long window, at most 8. */
function timeSlots(from: number, to: number) {
  const step = to - from > 4 * 60 ? 60 : 30;
  const out: number[] = [];
  for (let m = Math.ceil(from / step) * step; m < to && out.length < 8; m += step) out.push(m);
  return out;
}

function Row({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <Icon name={icon} size={15} color={colors.textMuted} />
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

/**
 * Proof of posting: the live link for each post and screenshots for Instagram Stories (they
 * expire, so a link proves nothing). Opens filled with what was already sent, so the same
 * sheet edits the proof and re-sends it during a revision.
 */
export function ProofSheet({
  campaign,
  handles,
  visible,
  onClose,
  onSubmit,
}: {
  campaign: CreatorCampaign;
  /** The influencer's handle per platform, shown beside each platform name. */
  handles: Partial<Record<InfluencerPlatform, string>>;
  visible: boolean;
  onClose: () => void;
  onSubmit: (proof: { links: { platform: InfluencerPlatform; url: string }[]; screenshots: { platform: InfluencerPlatform; uri: string }[] }) => void;
}) {
  const [urls, setUrls] = useState<Partial<Record<InfluencerPlatform, string>>>({});
  const [shots, setShots] = useState<{ platform: InfluencerPlatform; uri: string }[]>([]);
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setUrls(Object.fromEntries((campaign.liveLinks ?? []).map((l) => [l.platform, l.url])));
    setShots((campaign.screenshots ?? []).map(({ platform, uri }) => ({ platform, uri })));
    setTouched(false);
  }, [visible, campaign]);

  const resend = !!campaign.liveLinks?.length;
  const linkError = (p: InfluencerPlatform) => {
    const u = (urls[p] ?? "").trim();
    if (!u) return "Paste the link to your live post.";
    if (!/^https?:\/\//i.test(u) || !DOMAINS[p].test(u)) return `That doesn't look like a ${platformLabel(p)} link.`;
    return null;
  };
  const shotsFor = (p: InfluencerPlatform) => shots.filter((x) => x.platform === p);
  const items = campaign.platforms.flatMap((p) => DELIVERABLE_ITEMS[p].map((d) => ({ p, d })));
  const valid = items.every(({ p, d }) => (d.proof === "link" ? !linkError(p) : shotsFor(p).length >= d.count));
  const addShot = async (p: InfluencerPlatform) => {
    const m = await pickMedia({ edit: false });
    if (m) setShots((list) => [...list, { platform: p, uri: m.uri }]);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Proof of posting"
      subtitle={`Shared with ${campaign.business} for approval`}
      footer={
        <SheetFooter
          onCancel={onClose}
          label={resend ? "Send update" : `Send to ${campaign.business}`}
          icon="send-outline"
          disabled={touched && !valid}
          onSubmit={() => {
            setTouched(true);
            if (!valid) return;
            onSubmit({
              links: campaign.platforms.filter((p) => DELIVERABLE_ITEMS[p].some((d) => d.proof === "link")).map((p) => ({ platform: p, url: (urls[p] ?? "").trim() })),
              screenshots: shots,
            });
          }}
        />
      }
    >
      <View className="gap-6 pb-2">
        {campaign.platforms.map((p) => (
          <View key={p}>
            <View className="flex-row items-center gap-2.5 mb-2">
              <PlatformIcon platform={p} size={22} />
              <Text className="text-[15px] font-bold">{platformLabel(p)}</Text>
              {handles[p] ? <Text className="text-xs text-textMuted">{handles[p]}</Text> : null}
            </View>
            <View className="gap-4">
              {DELIVERABLE_ITEMS[p].map((d) =>
                d.proof === "link" ? (
                  <Field
                    key={d.label}
                    label={`${d.label} · live link`}
                    hint={p === "instagram" ? "https://instagram.com/reel/…" : p === "tiktok" ? "https://tiktok.com/@you/video/…" : p === "youtube" ? "https://youtube.com/shorts/…" : "https://xiaohongshu.com/…"}
                    value={urls[p] ?? ""}
                    onChangeText={(v) => setUrls((x) => ({ ...x, [p]: v }))}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    error={touched ? linkError(p) : null}
                  />
                ) : (
                  <View key={d.label}>
                    <Text className="text-xs font-semibold text-textMuted mb-2">
                      {d.label.toUpperCase()} · SCREENSHOTS ({Math.min(shotsFor(p).length, d.count)}/{d.count})
                    </Text>
                    <View className="flex-row flex-wrap gap-2.5">
                      {shotsFor(p).map((x) => (
                        <View key={x.uri}>
                          <Image source={{ uri: x.uri }} style={{ width: 72, height: 128, borderRadius: 12, backgroundColor: colors.muted }} />
                          <Button
                            variant="secondary"
                            size="icon"
                            className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-surface"
                            onPress={() => setShots((list) => list.filter((y) => y.uri !== x.uri))}
                            accessibilityLabel="Remove screenshot"
                          >
                            <Icon name="close" size={14} color={colors.text} />
                          </Button>
                        </View>
                      ))}
                      {shotsFor(p).length < d.count ? (
                        <Button
                          variant="outline"
                          className="w-[72px] h-[128px] rounded-xl flex-col gap-1 px-1 border-dashed"
                          onPress={() => addShot(p)}
                          accessibilityLabel={`Add a ${platformLabel(p)} Story screenshot`}
                        >
                          <Icon name="add" size={20} color={colors.primaryDeep} />
                          <Text className="text-[11px] text-primaryDeep">Add</Text>
                        </Button>
                      ) : null}
                    </View>
                    {touched && shotsFor(p).length < d.count ? (
                      <Text className="text-xs text-coral mt-2">Add a screenshot of each Story.</Text>
                    ) : (
                      <Note>Stories disappear after 24 hours, so add a screenshot of each one.</Note>
                    )}
                  </View>
                )
              )}
            </View>
          </View>
        ))}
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
  /** Where to search around; null = the creator's own location (`profile.home`). */
  near: CreatorPlace | null;
  /** Search radius in miles; null = any distance. */
  radiusMi: number | null;
  /** Minimum followers the campaign asks for, at most this (i.e. ones I can meet). */
  eligibleOnly: boolean;
  endingSoon: boolean;
  sort: "match" | "pay" | "distance" | "ending";
};

export const DEFAULT_FILTERS: DiscoverFilters = { category: "all", pay: "any", platform: "any", near: null, radiusMi: null, eligibleOnly: false, endingSoon: false, sort: "match" };

export function activeFilterCount(f: DiscoverFilters) {
  return [f.category !== "all", f.pay !== "any", f.platform !== "any", !!f.near || f.radiusMi !== null, f.eligibleOnly, f.endingSoon].filter(Boolean).length;
}

/** Radius stops for the distance slider, in miles; the last stop (null) is "Any distance". */
const RADIUS_STOPS: (number | null)[] = [0.5, 1, 2, 3, 5, 10, 15, 25, null];
const radiusLabel = (mi: number | null) => (mi === null ? "Any distance" : `Within ${mi} mi`);

/**
 * Location part of the Discover filters: where to search around (the creator's location, an
 * area, or a spot tapped on the map), a live map of that centre with the radius drawn and
 * every open campaign pinned, and a distance slider.
 */
function LocationFilter({
  near,
  radiusMi,
  home,
  areas,
  campaigns,
  onChange,
}: {
  near: CreatorPlace | null;
  radiusMi: number | null;
  home: CreatorPlace;
  areas: CreatorPlace[];
  campaigns: CreatorCampaign[];
  onChange: (v: { near?: CreatorPlace | null; radiusMi?: number | null }) => void;
}) {
  const [picking, setPicking] = useState(false);
  const place = near ?? home;
  const pins = campaigns.map((c) => ({
    id: c.id,
    location: c.location,
    inRange: radiusMi === null || milesBetween(place.location, c.location) <= radiusMi,
  }));
  const inRange = pins.filter((p) => p.inRange).length;
  const stop = Math.max(0, RADIUS_STOPS.indexOf(radiusMi));
  const dropped = near && near.label === DROPPED_PIN ? near : null;

  return (
    <View>
      <SelectField label="Search near" value={place.label} onPress={() => setPicking(true)} />

      <View className="mt-4 rounded-card overflow-hidden bg-muted" style={{ height: 230 }}>
        <RadiusMap
          center={place.location}
          radiusMi={radiusMi}
          pins={pins}
          onPick={(location) => onChange({ near: { label: DROPPED_PIN, location } })}
        />
      </View>
      <View className="flex-row items-center gap-1.5 mt-2">
        <Icon name="hand-left-outline" size={13} color={colors.textMuted} />
        <Text className="text-xs text-textMuted flex-1">Tap the map to search around another spot.</Text>
      </View>

      <View className="flex-row items-end justify-between mt-5">
        <Text className="text-[15px] font-semibold">Distance</Text>
        <Text className="text-[15px] font-bold text-primaryDeep">{radiusLabel(radiusMi)}</Text>
      </View>
      <Slider
        style={{ height: 40, marginHorizontal: -4 }}
        minimumValue={0}
        maximumValue={RADIUS_STOPS.length - 1}
        step={1}
        value={stop}
        onValueChange={(i) => onChange({ radiusMi: RADIUS_STOPS[Math.round(i)] })}
        minimumTrackTintColor={colors.primary}
        maximumTrackTintColor={colors.border}
        thumbTintColor={colors.primaryDeep}
        accessibilityLabel="Search distance"
      />
      <View className="flex-row justify-between">
        <Text className="text-xs text-textMuted">0.5 mi</Text>
        <Text className="text-xs text-textMuted">Any distance</Text>
      </View>
      <View className="mt-3">
        <Badge
          label={`${inRange} of ${campaigns.length} campaigns ${radiusMi === null ? "near here" : "in range"}`}
          tone={inRange ? "primary" : "warning"}
          icon="location"
        />
      </View>

      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Search near"
        subtitle="Campaigns are measured from here."
        options={[
          { key: home.label, label: home.label, icon: "locate", description: "Where you are now" },
          ...(dropped ? [{ key: DROPPED_PIN, label: DROPPED_PIN, icon: "pin" as const, description: "The spot you tapped on the map" }] : []),
          ...areas.map((a) => ({ key: a.label, label: a.label, icon: "location-outline" as const })),
        ]}
        value={place.label}
        onSelect={(key) => {
          setPicking(false);
          if (key === home.label) onChange({ near: null });
          else if (key !== DROPPED_PIN) onChange({ near: areas.find((a) => a.label === key) ?? null });
        }}
      />
    </View>
  );
}

const DROPPED_PIN = "Dropped pin";

export function FiltersSheet({
  visible,
  value,
  onClose,
  onApply,
  region,
  home,
  areas,
  campaigns,
}: {
  visible: boolean;
  value: DiscoverFilters;
  onClose: () => void;
  onApply: (f: DiscoverFilters) => void;
  region: string;
  home: CreatorPlace;
  areas: CreatorPlace[];
  /** Open campaigns, for the map pins and the in-range count. */
  campaigns: CreatorCampaign[];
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
        <Group label="LOCATION">
          <LocationFilter
            near={f.near}
            radiusMi={f.radiusMi}
            home={home}
            areas={areas}
            campaigns={campaigns}
            onChange={(v) => setF((x) => ({ ...x, ...v }))}
          />
        </Group>
        <Group label="SORT BY">
          <PresetChoice
            options={[
              ["match", "Recommended"],
              ["pay", "Highest pay"],
              ["distance", "Nearest"],
              ["ending", "Ending soon"],
            ]}
            value={f.sort}
            onChange={(v) => set("sort", v)}
          />
        </Group>
        <Group label="CATEGORY">
          <PresetChoice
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
          <PresetChoice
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

