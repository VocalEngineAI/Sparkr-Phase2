import React, { useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBranches, type Campaign, type InfluencerPlatform } from "@sparkr/shared";
import Field from "../../../components/business/Field";
import { Button, Card, CheckCircle, Chips, InfoBanner, money, OptionCard, PlatformIcon, platformLabel, Screen, Section, Text } from "../../../components/business/kit";
import { useToast } from "../../../components/business/Toast";
import { useMarketing } from "../../../context/MarketingContext";
import { cn } from "../../../lib/utils";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Feature 1: the campaign builder (slides 36–40). Paid or barter, dining credit (+ cash per
// influencer when paid), platforms with their fixed deliverables, slots, start date and
// length, visit hours, optional follower offer, minimum followers, branch. The rules are
// shown before publishing. Save as a private draft or publish so influencers can apply.
// Opened with `campaignId` it edits that campaign instead.

const PLATFORMS: InfluencerPlatform[] = ["instagram", "tiktok", "youtube", "rednote"];

/** Fixed deliverables per platform (slide 38). */
export const DELIVERABLES: Record<InfluencerPlatform, string> = {
  instagram: "1 Reel + 2 Stories",
  tiktok: "1 video",
  youtube: "1 Short",
  rednote: "1 post or video",
};

const SLOTS = ["3", "5", "10", "15"] as const;
const LENGTHS = [
  ["14", "2 weeks"],
  ["30", "30 days"],
  ["60", "60 days"],
  ["90", "90 days"],
] as const;
const MIN_FOLLOWERS = [
  ["0", "No minimum"],
  ["1000", "1K+"],
  ["5000", "5K+"],
  ["10000", "10K+"],
  ["50000", "50K+"],
] as const;
const VISIT_PRESETS = ["Any opening hours", "Weekdays, 12–3 PM", "Tue–Fri, 5–7 PM", "Sat–Sun, 6–9 PM"] as const;
const CUSTOM = "custom";
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const dateLabel = (d: Date) => `${MONTH[d.getMonth()]} ${d.getDate()}`;

/** Sparkr's cut of a paid campaign, by payment size (slide 47). Barter is free. */
export function sparkrFeePct(type: Campaign["type"], payment?: number) {
  if (type === "barter" || !payment) return 0;
  return payment < 100 ? 10 : payment <= 300 ? 15 : 20;
}

type Errors = Partial<Record<"title" | "credit" | "payment" | "platforms" | "visitHours", string>>;

export default function NewCampaignScreen({ navigation, route }: MarketingScreenProps<"NewCampaign">) {
  const { campaigns, addCampaign, updateCampaign } = useMarketing();
  const toast = useToast();
  const editing = route.params?.campaignId ? campaigns.find((c) => c.id === route.params?.campaignId) : undefined;

  // Start today or later: the next two weeks.
  const starts = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        const label = dateLabel(d);
        return [label, i === 0 ? "Today" : i === 1 ? "Tomorrow" : label] as const;
      }),
    []
  );

  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState("");
  const [branch, setBranch] = useState(editing?.branch ?? mockBranches[0].name.replace("Tang Sushie · ", ""));
  const [type, setType] = useState<Campaign["type"]>(editing?.type ?? "barter");
  const [credit, setCredit] = useState(editing ? String(editing.creditOffered) : "");
  const [payment, setPayment] = useState(editing?.paymentPerInfluencer ? String(editing.paymentPerInfluencer) : "");
  const [platforms, setPlatforms] = useState<InfluencerPlatform[]>(editing?.platforms ?? ["instagram"]);
  const [slots, setSlots] = useState<string>(editing ? String(editing.slotsTotal) : "5");
  const [start, setStart] = useState<string>(editing?.startDate ?? starts[0][0]);
  const [length, setLength] = useState<(typeof LENGTHS)[number][0]>("30");
  const presetHours = (VISIT_PRESETS as readonly string[]).includes(editing?.visitHours ?? "");
  const [visitPreset, setVisitPreset] = useState<string>(editing ? (presetHours ? editing.visitHours : CUSTOM) : VISIT_PRESETS[2]);
  const [visitCustom, setVisitCustom] = useState(editing && !presetHours ? editing.visitHours : "");
  const [followerOffer, setFollowerOffer] = useState(editing?.followerOffer ?? "");
  const [minFollowers, setMinFollowers] = useState<string>(editing ? String(editing.minFollowers) : "0");
  const [errors, setErrors] = useState<Errors>({});

  const creditNum = Number(credit.replace(/[^0-9.]/g, ""));
  const paymentNum = type === "paid" ? Number(payment.replace(/[^0-9.]/g, "")) : 0;
  const slotsNum = Number(slots);
  const feePct = sparkrFeePct(type, paymentNum);
  const cashBudget = paymentNum * slotsNum;
  const fee = (cashBudget * feePct) / 100;
  const visitHours = visitPreset === CUSTOM ? visitCustom.trim() : visitPreset;

  // Editing keeps the stored dates unless the start is changed; the start list only covers
  // the next two weeks, so an older campaign's start shows as a custom value.
  const startOptions = useMemo(
    () => (starts.some((s) => s[0] === start) ? starts : [[start, start] as const, ...starts]),
    [starts, start]
  );
  const endDate = useMemo(() => {
    if (editing && start === editing.startDate) return editing.endDate;
    const idx = starts.findIndex((s) => s[0] === start);
    const d = new Date();
    d.setDate(d.getDate() + Math.max(0, idx) + Number(length));
    return dateLabel(d);
  }, [start, length, starts, editing]);

  const togglePlatform = (p: InfluencerPlatform) =>
    setPlatforms((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));

  const validate = () => {
    const e: Errors = {};
    if (!title.trim()) e.title = "Give the campaign a title";
    if (!(creditNum > 0)) e.credit = "Enter the dining or promo credit each influencer receives";
    if (type === "paid" && !(paymentNum > 0)) e.payment = "Enter the payment per influencer, or switch to barter";
    if (platforms.length === 0) e.platforms = "Pick at least one platform";
    if (!visitHours) e.visitHours = "Tell influencers when they can visit";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (status: Campaign["status"]) => {
    const data: Omit<Campaign, "id"> = {
      title: title.trim(),
      type,
      status,
      platforms: PLATFORMS.filter((p) => platforms.includes(p)),
      slotsFilled: editing?.slotsFilled ?? 0,
      slotsTotal: slotsNum,
      creditOffered: creditNum,
      paymentPerInfluencer: type === "paid" ? paymentNum : undefined,
      startDate: start,
      endDate,
      applicants: editing?.applicants ?? 0,
      minFollowers: Number(minFollowers),
      followerOffer: followerOffer.trim() || undefined,
      visitHours,
      branch,
    };
    if (editing) {
      updateCampaign(editing.id, data);
      toast.success(status === "active" && editing.status !== "active" ? "Campaign published" : "Campaign updated");
    } else {
      addCampaign(data);
      toast.success(
        status === "active" ? "Campaign published" : "Draft saved",
        status === "active" ? "Influencers can apply now." : "Publish it from the Drafts tab when you're ready."
      );
    }
    navigation.goBack();
  };

  const publish = () => {
    if (!validate()) return;
    Alert.alert(
      "Publish campaign?",
      [
        `${slotsNum} slots on ${platforms.map(platformLabel).join(", ")}.`,
        type === "paid"
          ? `Each influencer gets ${money(creditNum)} credit + ${money(paymentNum)}. Sparkr's ${feePct}% fee (${money(fee)}) comes out of the ${money(cashBudget)} you pay from your wallet within 72 hours of approving each post.`
          : `Each influencer gets ${money(creditNum)} credit. No Sparkr fee on barter campaigns.`,
        "Cancelling or rescheduling is free at any time.",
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
    <Screen jumpLinks={[{ key: "campaign", label: "Campaign", icon: "create-outline" }, { key: "pay", label: "Payment", icon: "cash-outline" }, { key: "platforms", label: "Platforms", icon: "share-social-outline" }, { key: "slots", label: "Slots", icon: "people-outline" }, { key: "dates", label: "Dates", icon: "calendar-outline" }, { key: "hours", label: "Visit hours", icon: "time-outline" }, { key: "offer", label: "Offer", icon: "gift-outline" }, { key: "followers", label: "Followers", icon: "trending-up-outline" }, { key: "rules", label: "Rules", icon: "document-text-outline" }]}>
      <Section id="campaign" title="Campaign">
        <View className="gap-4">
          <Field label="Title" hint="e.g. Winter Roll Launch" value={title} onChangeText={setTitle} error={errors.title} />
          <Field
            label="Description"
            hint="What you'd like influencers to feature and the vibe you're after"
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>
        {mockBranches.length > 1 ? (
          <View className="mt-4">
            <Text className="text-xs font-semibold text-textMuted mb-2">BRANCH</Text>
            <View className="flex-row gap-2">
              {mockBranches.map((b) => {
                const short = b.name.replace("Tang Sushie · ", "");
                const on = branch === short;
                return (
                  <Button
                    key={b.id}
                    size="sm"
                    variant={on ? "default" : "secondary"}
                    className="flex-1"
                    onPress={() => setBranch(short)}
                    accessibilityState={{ selected: on }}
                  >
                    <Text numberOfLines={1}>{short}</Text>
                  </Button>
                );
              })}
            </View>
          </View>
        ) : null}
      </Section>

      <Section id="pay" title="Paid or barter">
        <View className="flex-row gap-3">
          {(
            [
              ["barter", "Barter", "Credit only. No Sparkr fee."],
              ["paid", "Paid", "Credit + cash per influencer."],
            ] as const
          ).map(([k, label, detail]) => {
            const on = type === k;
            return (
              <Button
                key={k}
                variant="ghost"
                className={cn(
                  "flex-1 h-auto items-start rounded-card p-4 border-2 active:opacity-80",
                  on ? "bg-primaryTint border-primaryDeep active:bg-primaryTint" : "bg-surface border-transparent active:bg-surface"
                )}
                onPress={() => setType(k)}
                accessibilityState={{ selected: on }}
              >
                <View className="flex-row items-center gap-2">
                  <Ionicons name={k === "paid" ? "cash-outline" : "restaurant-outline"} size={18} color={colors.primaryDeep} />
                  <Text className="font-bold text-text">{label}</Text>
                </View>
                <Text className="text-xs text-textMuted mt-1">{detail}</Text>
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
            helper="What each influencer can spend on their visit."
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
              helper="Sparkr's fee: 10% under $100, 15% up to $300, 20% above."
            />
          ) : null}
        </View>
      </Section>

      <Section id="platforms" title="Platforms & deliverables">
        <View className="gap-3">
          {PLATFORMS.map((p) => {
            const on = platforms.includes(p);
            return (
              <OptionCard key={p} selected={on} onPress={() => togglePlatform(p)} accessibilityState={{ checked: on }}>
                <PlatformIcon platform={p} size={20} />
                <View className="flex-1 ml-3">
                  <Text className="font-semibold text-text">{platformLabel(p)}</Text>
                  <Text className="text-xs text-textMuted mt-0.5">{DELIVERABLES[p]}</Text>
                </View>
                <CheckCircle on={on} variant="fill" />
              </OptionCard>
            );
          })}
        </View>
        {errors.platforms ? <Text className="text-xs text-coral mt-2">{errors.platforms}</Text> : null}
        <Text className="text-xs text-textMuted mt-3">
          All platforms share one slot pool. For separate per-platform limits, create separate campaigns.
        </Text>
      </Section>

      <Section id="slots" title="Slots" subtitle="influencers you'll hire">
        <Chips options={SLOTS.map((s) => [s, `${s} slots`] as const)} value={slots} onChange={setSlots} />
        <Text className="text-xs text-textMuted mt-3">Applications close automatically once every slot is filled.</Text>
      </Section>

      <Section id="dates" title="Starts">
        <Chips options={startOptions} value={start} onChange={setStart} />
      </Section>

      <Section title="Runs for" subtitle={`ends ${endDate}`}>
        <Chips options={LENGTHS} value={length} onChange={setLength} />
      </Section>

      <Section id="hours" title="Visit hours" subtitle="when influencers can book">
        <Chips
          options={[...VISIT_PRESETS.map((v) => [v, v] as const), [CUSTOM, "Custom…"] as const]}
          value={visitPreset}
          onChange={setVisitPreset}
        />
        {visitPreset === CUSTOM ? (
          <View className="mt-3">
            <Field label="Visit hours" hint="e.g. Mon–Thu, 5–6:30 PM" value={visitCustom} onChangeText={setVisitCustom} error={errors.visitHours} />
          </View>
        ) : errors.visitHours ? (
          <Text className="text-xs text-coral mt-2">{errors.visitHours}</Text>
        ) : null}
      </Section>

      <Section id="offer" title="Offer for followers" subtitle="optional">
        <Field
          label="Follower offer"
          hint="e.g. Free spicy tuna hand roll with any order"
          value={followerOffer}
          onChangeText={setFollowerOffer}
          helper="Followers claim it with the influencer's unique code and become your members."
        />
      </Section>

      <Section id="followers" title="Minimum followers">
        <Chips options={MIN_FOLLOWERS} value={minFollowers} onChange={setMinFollowers} />
      </Section>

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
                <Text className="text-sm text-textMuted">Cash budget ({slotsNum} slots)</Text>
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

      <Section id="rules" title="The rules">
        <View>
          {[
            "Influencers post on their own socials and submit the live link. Sparkr never posts for anyone.",
            "You approve or request caption and hashtag changes. No response in 7 days means automatic approval.",
            "Posts are due 10 days after the visit unless you agree otherwise.",
            type === "paid"
              ? "Paid campaigns are paid from your wallet within 72 hours of approval."
              : "Barter campaigns complete on approval. Nothing to pay.",
            "Cancelling or rescheduling is free for you at any time.",
          ].map((r, i, all) => (
            <View key={r} className={cn("flex-row items-start gap-3 py-3", i < all.length - 1 && "border-b border-border")}>
              <Ionicons name="checkmark-circle" size={18} color={colors.green} style={{ marginTop: 1 }} />
              <Text className="text-sm flex-1 leading-5">{r}</Text>
            </View>
          ))}
        </View>
      </Section>

      <InfoBanner text="Only verified influencers on the platforms you picked can apply. You review each profile before hiring." />

      <View className="gap-3">
        {editing?.status === "active" ? (
          <Button size="lg" onPress={saveDraft}>
            <Text>Save changes</Text>
          </Button>
        ) : (
          <>
            <Button size="lg" onPress={publish}>
              <Text>Publish campaign</Text>
            </Button>
            <Button size="lg" variant="outline" onPress={saveDraft}>
              <Text>{editing ? "Save draft" : "Save as draft"}</Text>
            </Button>
          </>
        )}
      </View>
    </Screen>
  );
}
