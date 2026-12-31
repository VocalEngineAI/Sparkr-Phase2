import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { mockBranches, type Campaign, type CampaignCover, type InfluencerPlatform } from "@sparkr/shared";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import { Icon } from "@sparkr/ui/components/icons";
import { colors } from "@sparkr/ui";
import Field from "@sparkr/ui/components/Field";
import { SelectField } from "@sparkr/ui/components/Picker";
import { Button, Card, compact, DayPicker, FieldGroup, money, OptionCard, PlatformIcon, platformLabel, Preset, PresetRow, Segmented, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { useMarketing } from "../../../context/MarketingContext";
import { pickMedia } from "../../../lib/media";
import { CampaignCoverMedia } from "../../CampaignCoverMedia";
import { cn } from "@sparkr/ui/lib/utils";
import { ANY_HOURS, formatTimeRange, formatVisitHours, parseVisitHours, type VisitWindow } from "./visitHours";

// Feature 1: the campaign builder (slides 36–40), as a sheet like the rest of the app's
// create/edit flows. Cover photo or video (what influencers see first), paid or barter, dining credit (+ cash per influencer when paid),
// platforms with their fixed deliverables, slots, party size, start date and length, visit hours,
// optional follower offer, minimum followers, branch.
// Save as a private draft or publish so influencers can apply. Pass `campaignId` to edit.

const PLATFORMS: InfluencerPlatform[] = ["instagram", "tiktok", "youtube", "rednote"];

/** Fixed deliverables per platform (slide 38). */
export const DELIVERABLES: Record<InfluencerPlatform, string> = {
  instagram: "1 Reel + 2 Stories",
  tiktok: "1 video",
  youtube: "1 Short",
  rednote: "1 post or video",
};

/** Quick slot counts under the slots field; any other number is typed in. */
const SLOTS = [3, 5, 10, 15] as const;
/** People per visit, the influencer included. */
const PARTY_SIZES = [1, 2, 3, 4] as const;
/** Quick lengths under the date fields; any other length is picked on the Ends calendar. */
const LENGTHS = [
  [3, "3 days"],
  [7, "1 week"],
  [14, "2 weeks"],
  [30, "30 days"],
  [60, "60 days"],
  [90, "90 days"],
] as const;
const DAY_MS = 86_400_000;
/** Quick minimums under the follower field; any other number is typed in. */
const MIN_FOLLOWERS = [0, 1_000, 5_000, 10_000, 50_000, 100_000] as const;
/** New campaigns default to Tue–Fri, 5–7 PM. */
const DEFAULT_WINDOW: VisitWindow = { days: [2, 3, 4, 5], from: 17 * 60, to: 19 * 60 };
/** Common time windows, as [from, to] minutes. */
const TIME_PRESETS = [
  [12 * 60, 15 * 60],
  [15 * 60, 17 * 60],
  [17 * 60, 19 * 60],
  [18 * 60, 21 * 60],
] as const;
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const parseIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (iso: string, n: number) => {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
/** Days a campaign runs, counting both the first and the last day. */
const daysBetween = (from: string, to: string) => Math.round((parseIso(to).getTime() - parseIso(from).getTime()) / DAY_MS) + 1;
/** "YYYY-MM-DD" → the "Dec 10" label campaigns are stored with. */
const shortLabel = (iso: string) => {
  const d = parseIso(iso);
  return `${MONTH[d.getMonth()]} ${d.getDate()}`;
};
/** A stored "Dec 10" label → "YYYY-MM-DD", in `year` (labels carry no year). */
const fromLabel = (label: string, year: number) => {
  const [mon, day] = label.split(" ");
  const m = MONTH.indexOf(mon);
  return m < 0 || !Number(day) ? null : isoDate(new Date(year, m, Number(day)));
};

/** Sparkr's cut of a paid campaign, by payment size (slide 47). Barter is free. */
export function sparkrFeePct(type: Campaign["type"], payment?: number) {
  if (type === "barter" || !payment) return 0;
  return payment < 100 ? 10 : payment <= 300 ? 15 : 20;
}

type Errors = Partial<Record<"title" | "credit" | "payment" | "platforms" | "slots" | "visitHours", string>>;

export function CampaignSheet({ visible, campaignId, onClose }: { visible: boolean; campaignId?: string; onClose: () => void }) {
  const { campaigns, addCampaign, updateCampaign } = useMarketing();
  const toast = useToast();
  const editing = campaignId ? campaigns.find((c) => c.id === campaignId) : undefined;

  const today = isoDate(new Date());

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [branch, setBranch] = useState(mockBranches[0].name.replace("Tang Sushie · ", ""));
  const [type, setType] = useState<Campaign["type"]>("barter");
  const [credit, setCredit] = useState("");
  const [payment, setPayment] = useState("");
  const [platforms, setPlatforms] = useState<InfluencerPlatform[]>(["instagram"]);
  const [slots, setSlots] = useState("5");
  const [partySize, setPartySize] = useState(2);
  const [cover, setCover] = useState<CampaignCover | undefined>();
  // Both "YYYY-MM-DD"; saved as "Dec 10" labels like the rest of the campaign data.
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(() => addDays(today, 29));
  const [picking, setPicking] = useState<"start" | "end" | "from" | "to" | null>(null);
  const [anyHours, setAnyHours] = useState(false);
  const [visit, setVisit] = useState<VisitWindow>(DEFAULT_WINDOW);
  const [followerOffer, setFollowerOffer] = useState("");
  const [minFollowers, setMinFollowers] = useState(0);
  const [errors, setErrors] = useState<Errors>({});

  // Each time the sheet opens: the campaign's values when editing, otherwise a blank form.
  useEffect(() => {
    if (!visible) return;
    setTitle(editing?.title ?? "");
    setDescription("");
    setBranch(editing?.branch ?? mockBranches[0].name.replace("Tang Sushie · ", ""));
    setType(editing?.type ?? "barter");
    setCredit(editing ? String(editing.creditOffered) : "");
    setPayment(editing?.paymentPerInfluencer ? String(editing.paymentPerInfluencer) : "");
    setPlatforms(editing?.platforms ?? ["instagram"]);
    setSlots(editing ? String(editing.slotsTotal) : "5");
    setPartySize(editing?.partySize ?? 2);
    setCover(editing?.cover);
    // Stored labels have no year: read the start in this year, and an end that falls before
    // it as next year's.
    const year = new Date().getFullYear();
    const s = editing ? fromLabel(editing.startDate, year) : null;
    let e = editing && s ? fromLabel(editing.endDate, year) : null;
    if (s && e && e < s) e = fromLabel(editing!.endDate, year + 1);
    setStart(s ?? today);
    setEnd(s && e ? e : addDays(s ?? today, 29));
    setPicking(null);
    setAnyHours(editing?.visitHours === ANY_HOURS);
    setVisit((editing && parseVisitHours(editing.visitHours)) || DEFAULT_WINDOW);
    setFollowerOffer(editing?.followerOffer ?? "");
    setMinFollowers(editing?.minFollowers ?? 0);
    setErrors({});
  }, [visible, editing]);

  const creditNum = Number(credit.replace(/[^0-9.]/g, ""));
  const paymentNum = type === "paid" ? Number(payment.replace(/[^0-9.]/g, "")) : 0;
  const slotsNum = Number(slots);
  const feePct = sparkrFeePct(type, paymentNum);
  const cashBudget = paymentNum * slotsNum;
  const fee = (cashBudget * feePct) / 100;
  const visitHours = anyHours ? ANY_HOURS : formatVisitHours(visit);

  const days = daysBetween(start, end);
  // Moving the start keeps the campaign's length, so the end moves with it.
  const changeStart = (iso: string) => {
    setEnd(addDays(iso, days - 1));
    setStart(iso);
  };

  const pickCover = async () => {
    const picked = await pickMedia({ video: true });
    if (picked) setCover({ kind: picked.kind, uri: picked.uri });
  };

  const togglePlatform = (p: InfluencerPlatform) => setPlatforms((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));

  const validate = () => {
    const e: Errors = {};
    if (!title.trim()) e.title = "Give the campaign a title";
    if (!(creditNum > 0)) e.credit = "Enter the dining or promo credit each influencer receives";
    if (type === "paid" && !(paymentNum > 0)) e.payment = "Enter the payment per influencer, or switch to barter";
    if (platforms.length === 0) e.platforms = "Pick at least one platform";
    if (!(slotsNum > 0)) e.slots = "Enter how many influencers you want";
    else if (editing && slotsNum < editing.slotsFilled) e.slots = `${editing.slotsFilled} already hired, so it can't be lower than that`;
    if (!anyHours && visit.days.length === 0) e.visitHours = "Pick at least one day influencers can visit";
    else if (!anyHours && visit.to <= visit.from) e.visitHours = "The visit window has to end after it starts";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (status: Campaign["status"]) => {
    const data: Omit<Campaign, "id"> = {
      title: title.trim(),
      cover,
      type,
      status,
      platforms: PLATFORMS.filter((p) => platforms.includes(p)),
      slotsFilled: editing?.slotsFilled ?? 0,
      slotsTotal: slotsNum,
      partySize,
      creditOffered: creditNum,
      paymentPerInfluencer: type === "paid" ? paymentNum : undefined,
      startDate: shortLabel(start),
      endDate: shortLabel(end),
      applicants: editing?.applicants ?? 0,
      minFollowers,
      followerOffer: followerOffer.trim() || undefined,
      visitHours,
      branch,
    };
    if (editing) {
      updateCampaign(editing.id, data);
      toast.success(status === "active" && editing.status !== "active" ? "Campaign published" : "Campaign updated");
    } else {
      addCampaign(data);
      toast.success(status === "active" ? "Campaign published" : "Draft saved", status === "active" ? "Influencers can apply now." : "Publish it from the Drafts tab when you're ready.");
    }
    onClose();
  };

  const publish = () => {
    if (!validate()) return;
    Alert.alert(
      "Publish campaign?",
      [
        `${slotsNum} ${slotsNum === 1 ? "slot" : "slots"} on ${platforms.map(platformLabel).join(", ")}. Party size ${partySize === 1 ? "1" : `up to ${partySize}`}.`,
        type === "paid"
          ? `Each influencer gets ${money(creditNum)} credit + ${money(paymentNum)}. Sparkr's ${feePct}% fee (${money(fee)}) comes out of the ${money(cashBudget)} you pay from your wallet within 72 hours of approving each post.`
          : `Each influencer gets ${money(creditNum)} credit. No Sparkr fee on barter campaigns.`,
      ].join("\n\n"),
      [
        { text: "Cancel", style: "cancel" },
        { text: "Publish", onPress: () => save("active") },
      ]
    );
  };

  const saveDraft = () => {
    if (!validate()) return;
    save(editing?.status === "active" ? "active" : "draft");
  };

  return (
    <>
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editing ? "Edit campaign" : "New campaign"}
      footer={
        editing?.status === "active" ? (
          <>
            <Button variant="ghost" onPress={onClose}>
              <Text>Cancel</Text>
            </Button>
            <Button className="px-5" onPress={saveDraft}>
              <Text>Save changes</Text>
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onPress={onClose}>
              <Text>Cancel</Text>
            </Button>
            <Button variant="outline" onPress={saveDraft}>
              <Text>Save draft</Text>
            </Button>
            <Button className="px-5" onPress={publish}>
              <Text>Publish</Text>
            </Button>
          </>
        )
      }
    >
      <View className="gap-6 pb-2">
        <Block title="Cover photo or video" subtitle="optional">
          {cover ? (
            <CampaignCoverMedia cover={cover} play>
              <View className="absolute bottom-3 right-3 flex-row gap-2">
                <Button variant="outline" size="sm" className="h-8 px-3 border-0" onPress={() => setCover(undefined)}>
                  <Icon name="trash-outline" size={14} color={colors.text} />
                  <Text className="text-xs">Remove</Text>
                </Button>
                <Button variant="outline" size="sm" className="h-8 px-3 border-0" onPress={pickCover}>
                  <Icon name="camera-outline" size={14} color={colors.text} />
                  <Text className="text-xs">Change</Text>
                </Button>
              </View>
            </CampaignCoverMedia>
          ) : (
            <OptionCard column flat pad="py-7" className="items-center bg-muted" onPress={pickCover} accessibilityLabel="Add a cover photo or video">
              <Icon name="images-outline" size={26} color={colors.primaryDeep} />
              <Text className="text-sm font-semibold text-primaryDeep mt-2">Add a photo or video</Text>
            </OptionCard>
          )}
        </Block>

        <Block title="Campaign">
          <View className="gap-4">
            <Field label="Title" hint="e.g. Winter Roll Launch" value={title} onChangeText={setTitle} error={errors.title} />
            <Field label="Description" hint="What you'd like influencers to feature and the vibe you're after" value={description} onChangeText={setDescription} multiline />
          </View>
          {mockBranches.length > 1 ? (
            <View className="mt-4">
              <Text className="text-xs font-semibold text-textMuted mb-2">BRANCH</Text>
              <View className="flex-row gap-2">
                {mockBranches.map((b) => {
                  const short = b.name.replace("Tang Sushie · ", "");
                  const on = branch === short;
                  return (
                    <Button key={b.id} size="sm" variant={on ? "default" : "secondary"} className="flex-1" onPress={() => setBranch(short)} accessibilityState={{ selected: on }}>
                      <Text numberOfLines={1}>{short}</Text>
                    </Button>
                  );
                })}
              </View>
            </View>
          ) : null}
        </Block>

        <Block title="Paid or barter">
          <View className="flex-row gap-3">
            {(
              [
                ["barter", "Barter"],
                ["paid", "Paid"],
              ] as const
            ).map(([k, label]) => {
              const on = type === k;
              return (
                <Button
                  key={k}
                  variant="ghost"
                  className={cn("flex-1 flex-col h-auto items-center rounded-card p-4 border-2 active:opacity-80", on ? "bg-primaryTint border-primaryDeep active:bg-primaryTint" : "bg-muted border-transparent active:bg-muted")}
                  onPress={() => setType(k)}
                  accessibilityState={{ selected: on }}
                >
                  <Text className="font-bold text-text">{label}</Text>
                </Button>
              );
            })}
          </View>
          <View className="gap-4 mt-4">
            <Field
              label="Dining or promo credit"
              hint="e.g. 120"
              prefix={<Text className="text-textMuted">USD $</Text>}
              keyboardType="decimal-pad"
              value={credit}
              onChangeText={setCredit}
              error={errors.credit}
              />
            {type === "paid" ? (
              <Field
                label="Payment per influencer"
                hint="e.g. 150"
                prefix={<Text className="text-textMuted">USD $</Text>}
                keyboardType="decimal-pad"
                value={payment}
                onChangeText={setPayment}
                error={errors.payment}
              />
            ) : null}
          </View>
        </Block>

        <Block title="Platforms & deliverables">
          <View className="flex-row gap-2">
            {PLATFORMS.map((p) => {
              const on = platforms.includes(p);
              return (
                <OptionCard key={p} column selected={on} flat pad="p-2.5" className="flex-1 items-center bg-muted" onPress={() => togglePlatform(p)} accessibilityState={{ checked: on }}>
                  <PlatformIcon platform={p} size={20} />
                  <Text className="text-[11px] font-medium mt-1" numberOfLines={1}>
                    {platformLabel(p)}
                  </Text>
                </OptionCard>
              );
            })}
          </View>
          {platforms.length ? (
            <Text className="text-xs text-textMuted mt-2.5">{platforms.map((p) => DELIVERABLES[p]).join(" · ")}</Text>
          ) : null}
          {errors.platforms ? <Text className="text-xs text-coral mt-2">{errors.platforms}</Text> : null}
          <Text className="text-xs text-textMuted mt-2">All platforms share one slot pool. For separate per-platform limits, create separate campaigns.</Text>
        </Block>

        <Block title="Slots">
          <Field
            label="Number of slots"
            hint="e.g. 8"
            keyboardType="number-pad"
            value={slots}
            onChangeText={(t) => setSlots(t.replace(/[^0-9]/g, "").replace(/^0+/, "").slice(0, 3))}
            error={errors.slots}
          />
          <PresetRow className="mt-3">
            {SLOTS.map((n) => (
              <Preset key={n} label={`${n} slots`} selected={slotsNum === n} onPress={() => setSlots(String(n))} />
            ))}
          </PresetRow>
          <Text className="text-xs text-textMuted mt-3">Applications close automatically once every slot is filled.</Text>
        </Block>

        <Block title="Party size" subtitle="including the influencer">
          <PresetRow>
            {PARTY_SIZES.map((n) => (
              <Preset key={n} label={n === 1 ? "1 person" : `${n} people`} selected={partySize === n} onPress={() => setPartySize(n)} />
            ))}
          </PresetRow>
        </Block>

        <Block title="Dates" subtitle={days === 1 ? "1 day" : `${days} days`}>
          <View className="flex-row gap-4">
            <SelectField className="flex-1" label="Starts" value={start === today ? "Today" : formatDate(start)} onPress={() => setPicking("start")} />
            <SelectField className="flex-1" label="Ends" value={formatDate(end)} onPress={() => setPicking("end")} />
          </View>
          <PresetRow className="mt-3">
            {LENGTHS.map(([n, label]) => (
              <Preset key={n} label={label} selected={days === n} onPress={() => setEnd(addDays(start, n - 1))} />
            ))}
          </PresetRow>
        </Block>

        <Block title="Visit hours">
          <Segmented
            options={[
              ["set", "Set days & times"],
              ["any", "Any opening hours"],
            ]}
            value={anyHours ? "any" : "set"}
            onChange={(k) => setAnyHours(k === "any")}
          />
          {anyHours ? null : (
            <View className="gap-5 mt-4">
              <FieldGroup label="Days">
                <DayPicker days={visit.days} onChange={(days) => setVisit((v) => ({ ...v, days }))} />
              </FieldGroup>
              <FieldGroup label="Time">
                <View className="flex-row gap-4">
                  <SelectField className="flex-1" label="From" value={formatMinutes(visit.from)} onPress={() => setPicking("from")} />
                  <SelectField className="flex-1" label="To" value={formatMinutes(visit.to)} onPress={() => setPicking("to")} />
                </View>
                <PresetRow className="mt-2">
                  {TIME_PRESETS.map(([from, to]) => (
                    <Preset key={from} label={formatTimeRange(from, to)} selected={visit.from === from && visit.to === to} onPress={() => setVisit((v) => ({ ...v, from, to }))} />
                  ))}
                </PresetRow>
              </FieldGroup>
            </View>
          )}
          {errors.visitHours ? <Text className="text-xs text-coral mt-2">{errors.visitHours}</Text> : null}
        </Block>

        <Block title="Offer for followers" subtitle="optional">
          <Field
            label="Follower offer"
            hint="e.g. Free spicy tuna hand roll with any order"
            value={followerOffer}
            onChangeText={setFollowerOffer}
          />
        </Block>

        <Block title="Minimum followers">
          <Field
            label="Minimum followers"
            hint="e.g. 2,500"
            keyboardType="number-pad"
            value={minFollowers ? minFollowers.toLocaleString("en-US") : ""}
            onChangeText={(t) => setMinFollowers(Number(t.replace(/[^0-9]/g, "").slice(0, 9)) || 0)}
          />
          <PresetRow className="mt-3">
            {MIN_FOLLOWERS.map((n) => (
              <Preset key={n} label={n ? `${compact(n)}+` : "No minimum"} selected={minFollowers === n} onPress={() => setMinFollowers(n)} />
            ))}
          </PresetRow>
        </Block>

        {creditNum > 0 ? (
          <Card tone="tint" className="p-3">
            <View className="flex-row justify-between">
              <Text className="text-sm text-textMuted">Each influencer receives</Text>
              <Text className="text-sm font-bold">
                {money(creditNum)} credit{paymentNum ? ` + ${money(paymentNum)}` : ""}
              </Text>
            </View>
            {type === "paid" ? (
              <>
                <View className="flex-row justify-between mt-1">
                  <Text className="text-sm text-textMuted">Cash budget ({slotsNum} {slotsNum === 1 ? "slot" : "slots"})</Text>
                  <Text className="text-sm">{money(cashBudget)}</Text>
                </View>
                <View className="flex-row justify-between mt-1">
                  <Text className="text-sm text-textMuted">Sparkr fee ({feePct}%)</Text>
                  <Text className="text-sm">{money(fee)}</Text>
                </View>
              </>
            ) : (
              <View className="flex-row justify-between mt-1">
                <Text className="text-sm text-textMuted">Sparkr fee</Text>
                <Text className="text-sm">None on barter</Text>
              </View>
            )}
            <View className="flex-row justify-between mt-1">
              <Text className="text-sm text-textMuted">Credit across all slots</Text>
              <Text className="text-sm font-bold">{money(creditNum * slotsNum)}</Text>
            </View>
          </Card>
        ) : null}
      </View>
    </BottomSheet>

    <DatePickerSheet
      visible={picking === "start"}
      onClose={() => setPicking(null)}
      title="Campaign starts"
      value={start}
      minDate={start < today ? start : today}
      onSelect={changeStart}
    />
    <DatePickerSheet visible={picking === "end"} onClose={() => setPicking(null)} title="Campaign ends" value={end} minDate={start} onSelect={setEnd} />
    <TimePickerSheet visible={picking === "from"} onClose={() => setPicking(null)} title="Visits from" value={visit.from} onSelect={(from) => setVisit((v) => ({ ...v, from }))} />
    <TimePickerSheet visible={picking === "to"} onClose={() => setPicking(null)} title="Visits until" value={visit.to} onSelect={(to) => setVisit((v) => ({ ...v, to }))} />
    </>
  );
}

/** A titled block inside the sheet, the sheet's answer to a page `Section`. */
function Block({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View>
      <View className="flex-row items-baseline gap-2 mb-3">
        <Text className="text-base font-bold">{title}</Text>
        {subtitle ? <Text className="text-sm text-textMuted">{subtitle}</Text> : null}
      </View>
      {children}
    </View>
  );
}
