import React from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { CreatorCampaign } from "@sparkr/shared";
import {
  ActionCircle,
  Avatar,
  Button,
  Card,
  GUTTER,
  IconCircle,
  IconTile,
  LinkButton,
  ListCard,
  money,
  Screen,
  Section,
  StatGrid,
  Text,
  tileTone,
  type IconName,
  type JumpLink,
  type Tone,
} from "../../components/business/kit";
import { CampaignCard, CATEGORY, daysUntil, eligibility, relDays, visitLabel } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import { cn } from "../../lib/utils";
import type { InfluencerHomeProps } from "../../navigation/influencerTypes";

type Nav = InfluencerHomeProps["navigation"];

// Influencer home (Feature 21), built like the business home: blue band with greeting and
// avatar, the balance card floating over its edge, an overview of the pipeline, then what
// needs doing (respond to invites, book visits, post and submit links, revisions), quick
// actions, upcoming visits, AI-recommended campaigns and earnings at a glance.

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

// Deep links into a tab's stack; `initial: false` keeps the hub underneath.
const go = {
  campaign: (n: Nav, id: string) => n.navigate("Campaigns", { screen: "CampaignDetail", params: { campaignId: id }, initial: false }),
  discover: (n: Nav) => n.navigate("Discover", { screen: "DiscoverHub" }),
  discoverCampaign: (n: Nav, id: string) => n.navigate("Discover", { screen: "CampaignDetail", params: { campaignId: id }, initial: false }),
  calendar: (n: Nav) => n.navigate("Campaigns", { screen: "CampaignsHub", params: { view: "calendar" } }),
  saved: (n: Nav) => n.navigate("Campaigns", { screen: "CampaignsHub", params: { view: "saved" } }),
  inbox: (n: Nav) => n.navigate("Inbox", { screen: "InboxHub" }),
  wallet: (n: Nav) => n.navigate("More", { screen: "Wallet", initial: false }),
  events: (n: Nav) => n.navigate("More", { screen: "Events", initial: false }),
};

type Action = { id: string; icon: IconName; tone: Tone; title: string; detail: string; deadline?: string; urgent?: boolean; cta: string; campaignId: string };

/** Everything waiting on the influencer, most urgent first. */
function actionsFor(campaigns: CreatorCampaign[]): Action[] {
  const out: (Action & { rank: number })[] = [];
  for (const c of campaigns) {
    if (c.stage === "invited")
      out.push({ id: `${c.id}-inv`, rank: 2, icon: "mail-unread-outline", tone: "accent", title: `${c.business} invited you`, detail: `${c.title} · respond before the slots fill.`, cta: "Respond", campaignId: c.id });
    if (c.stage === "hired")
      out.push({ id: `${c.id}-book`, rank: 1, icon: "calendar-outline", tone: "primary", title: "Book your visit", detail: `${c.title} at ${c.business} · ${c.visitHours}`, cta: "Book visit", campaignId: c.id });
    if (c.stage === "scheduled" && c.visit) {
      const d = daysUntil(c.visit.iso);
      if (d >= 0 && d <= 7)
        out.push({ id: `${c.id}-visit`, rank: 3, icon: "location-outline", tone: "primary", title: `Visit ${c.business} ${relDays(c.visit.iso)}`, detail: `${visitLabel(c)} · party of ${c.visit.guests}`, deadline: relDays(c.visit.iso), cta: "View", campaignId: c.id });
      if (d < 0 && c.postDueIso) {
        const due = daysUntil(c.postDueIso);
        out.push({ id: `${c.id}-post`, rank: 0, icon: "link-outline", tone: "warning", title: "Post and submit your link", detail: `${c.title} · ${c.business}`, deadline: due >= 0 ? `Due ${relDays(c.postDueIso)}` : "Overdue", urgent: due <= 3, cta: "Submit link", campaignId: c.id });
      }
    }
    if (c.stage === "posted" && c.review?.status === "revision")
      out.push({ id: `${c.id}-rev`, rank: 0, icon: "create-outline", tone: "warning", title: "Revision requested", detail: `${c.business}: ${c.review.request ?? "caption change"}`, deadline: c.review.autoApprovesIn ? `${c.review.autoApprovesIn} left` : undefined, urgent: true, cta: "Review", campaignId: c.id });
  }
  return out.sort((a, b) => a.rank - b.rank);
}

const LINKS: JumpLink[] = [
  { key: "attention", label: "To do", icon: "alert-circle-outline" },
  { key: "upcoming", label: "Coming up", icon: "calendar-outline" },
  { key: "foryou", label: "For you", icon: "sparkles-outline" },
  { key: "earnings", label: "Earnings", icon: "wallet-outline" },
];

export default function InfluencerHomeScreen({ navigation }: InfluencerHomeProps) {
  const { profile, campaigns, threads, balance, pending, payouts } = useInfluencer();
  const actions = actionsFor(campaigns);
  const unread = threads.reduce((n, t) => n + t.unread, 0);
  const visits = campaigns
    .filter((c) => c.stage === "scheduled" && c.visit && daysUntil(c.visit.iso) >= 0)
    .sort((a, b) => a.visit!.iso.localeCompare(b.visit!.iso));
  const forYou = campaigns
    .filter((c) => !c.stage && eligibility(c, profile).ok)
    .sort((a, b) => b.match - a.match)
    .slice(0, 3);
  const count = (...s: CreatorCampaign["stage"][]) => campaigns.filter((c) => s.includes(c.stage)).length;
  const earned = payouts.filter((p) => p.kind !== "withdrawal" && p.status === "paid").reduce((n, p) => n + p.net, 0);
  const redemptions = campaigns.reduce((n, c) => n + (c.redemptions ?? 0), 0);

  return (
    <Screen
      jumpLinks={LINKS.filter((l) => l.key !== "attention" || actions.length > 0)}
      hub
      eyebrow={`${greeting()},`}
      title={profile.name.split(" ")[0]}
      headerRight={
        <View className="flex-row items-center gap-3 mb-1">
          <View>
            <Button variant="ghost" size="icon" className="w-11 h-11 bg-white/15 active:bg-white/25" accessibilityLabel={`Messages, ${unread} unread`} onPress={() => go.inbox(navigation)}>
              <Ionicons name="chatbubbles-outline" size={22} color={colors.white} />
            </Button>
            {unread > 0 ? (
              <View pointerEvents="none" className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-primaryDeep">
                <Text className="text-[10px] font-bold text-white">{unread}</Text>
              </View>
            ) : null}
          </View>
          <Avatar name={profile.name} size={48} tone="accent" ring />
        </View>
      }
      hero={
        <Card className="flex-row items-center">
          <View className="flex-1">
            <Text className="text-xs text-textMuted">Available balance</Text>
            <Text className="text-[28px] leading-9 font-extrabold mt-0.5">{money(balance, true)}</Text>
            <Text className="text-xs text-textMuted mt-0.5">
              <Text className="text-xs font-bold text-peach">{money(pending, true)}</Text> on the way
            </Text>
          </View>
          <Button size="sm" onPress={() => go.wallet(navigation)}>
            <Ionicons name="wallet-outline" size={16} color={colors.white} />
            <Text>Wallet</Text>
          </Button>
        </Card>
      }
    >
      {/* Pipeline at a glance */}
      <Card>
        <View className="flex-row items-start justify-between">
          <View>
            <Text className="font-bold text-base">Your campaigns</Text>
            <Text className="text-xs text-textMuted mt-0.5">{profile.handle} · {profile.title}</Text>
          </View>
          <LinkButton label="Open" onPress={() => navigation.navigate("Campaigns", { screen: "CampaignsHub" })} />
        </View>
        <View className="flex-row justify-between mt-4">
          {[
            { label: "Invites", value: count("invited"), icon: "mail-unread" as IconName, tone: "accent" as Tone },
            { label: "Applied", value: count("applied"), icon: "paper-plane" as IconName, tone: "warning" as Tone },
            { label: "Active", value: count("hired", "scheduled", "posted"), icon: "flash" as IconName, tone: "primary" as Tone },
            { label: "Done", value: count("completed") + profile.pastCollabs, icon: "trophy" as IconName, tone: "success" as Tone },
          ].map((s) => (
            <View key={s.label} className="items-center w-[23%]">
              <IconCircle icon={s.icon} tone={s.tone} size={50} />
              <Text className="text-base font-bold mt-2">{s.value}</Text>
              <Text className="text-[11px] text-textMuted" numberOfLines={1}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {actions.length > 0 ? (
        <Section id="attention" title="To do" count={actions.length}>
          <View className="gap-3">
            {actions.map((a) => (
              <Card key={a.id}>
                <View className="flex-row">
                  <View className="mr-3">
                    <IconTile icon={a.icon} tone={a.urgent ? "warning" : a.tone} size={44} />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="font-semibold flex-1" numberOfLines={1}>
                        {a.title}
                      </Text>
                      {a.deadline ? <Text className={cn("text-xs font-semibold", a.urgent ? "text-coral" : "text-textMuted")}>{a.deadline}</Text> : null}
                    </View>
                    <Text className="text-[13px] text-textMuted mt-0.5 leading-[18px]" numberOfLines={2}>
                      {a.detail}
                    </Text>
                  </View>
                </View>
                <View className="flex-row justify-end mt-3">
                  <Button size="sm" onPress={() => go.campaign(navigation, a.campaignId)}>
                    <Text>{a.cta}</Text>
                  </Button>
                </View>
              </Card>
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Quick actions">
        <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: GUTTER - 4, gap: 6 }}>
          {[
            { label: "Discover", icon: "compass" as IconName, open: () => go.discover(navigation) },
            { label: "Calendar", icon: "calendar" as IconName, open: () => go.calendar(navigation) },
            { label: "Saved", icon: "bookmark" as IconName, open: () => go.saved(navigation) },
            { label: "Messages", icon: "chatbubbles" as IconName, open: () => go.inbox(navigation) },
            { label: "Events", icon: "ticket" as IconName, open: () => go.events(navigation) },
            { label: "Wallet", icon: "wallet" as IconName, open: () => go.wallet(navigation) },
          ].map((a, i) => (
            <View key={a.label} style={{ width: 72 }}>
              <ActionCircle icon={a.icon} label={a.label} tone={tileTone(i)} onPress={a.open} />
            </View>
          ))}
        </ScrollView>
      </Section>

      <Section id="upcoming" title="Coming up" action={<LinkButton label="Calendar" onPress={() => go.calendar(navigation)} />}>
        {visits.length ? (
          <ListCard>
            {visits.map((c, i) => {
              const [, m, d] = c.visit!.iso.split("-").map(Number);
              const month = new Date(2000, m - 1, 1).toLocaleDateString("en-US", { month: "short" });
              return (
                <View key={c.id} className={cn("flex-row items-center py-3.5", i < visits.length - 1 && "border-b border-border")}>
                  <View className="w-14 h-14 rounded-2xl bg-primaryTint items-center justify-center mr-3">
                    <Text className="text-[10px] font-semibold text-primaryDeep uppercase">{month}</Text>
                    <Text className="text-lg font-extrabold text-primaryDeep leading-6">{d}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold">{c.business}</Text>
                    <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
                      {c.title} · {visitLabel(c).split(" · ")[1]} · party of {c.visit!.guests}
                    </Text>
                  </View>
                  <IconTile icon={CATEGORY[c.category].icon} tone={CATEGORY[c.category].tone} size={36} />
                </View>
              );
            })}
          </ListCard>
        ) : (
          <Text className="text-sm text-textMuted">No visits booked. Get hired on a campaign and book a time here.</Text>
        )}
      </Section>

      <Section id="foryou" title="Recommended for you" action={<LinkButton label="See all" onPress={() => go.discover(navigation)} />}>
        <Text className="text-xs text-textMuted -mt-1 mb-3">Ranked by AI from your creator title and how active each business is on Sparkr.</Text>
        <View className="gap-3">
          {forYou.map((c) => (
            <CampaignCard key={c.id} c={c} onPress={() => go.discoverCampaign(navigation, c.id)} />
          ))}
        </View>
      </Section>

      <Section id="earnings" title="Earnings" action={<LinkButton label="Wallet" onPress={() => go.wallet(navigation)} />}>
        <StatGrid
          items={[
            { label: "Paid out to you", value: money(earned), hint: "Campaigns and events", tone: "success" },
            { label: "On the way", value: money(pending), hint: "After approval, within 72h" },
            { label: "Code redemptions", value: String(redemptions), hint: "Followers who used your codes" },
            { label: "Posted on time", value: `${profile.onTimePct}%`, hint: `${profile.pastCollabs} past collabs` },
          ]}
        />
      </Section>
    </Screen>
  );
}
