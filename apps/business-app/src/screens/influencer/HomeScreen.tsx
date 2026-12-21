import React from "react";
import { View } from "react-native";
import { Icon } from "@sparkr/ui/components/icons";
import { colors } from "@sparkr/ui";
import type { CreatorCampaign } from "@sparkr/shared";
import { Avatar, Button, Card, LinkButton, money, Screen, Section, Text, type IconName } from "@sparkr/ui/components/kit";
import { DateTile } from "@sparkr/ui/components/DateTile";
import { ActionTile } from "@sparkr/ui/components/ProfileTabs";
import { CampaignCard, daysUntil, eligibility, relDays, visitLabel } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { InfluencerHomeProps } from "../../navigation/influencerTypes";

type Nav = InfluencerHomeProps["navigation"];

// Influencer home (Feature 21), laid out like the customer app's Me screen: the creator's
// avatar, greeting and inbox pinned at the top, then the balance, the pipeline at a glance,
// what needs doing (respond to invites, book visits, post and submit links, revisions), quick
// actions, upcoming visits, and AI-recommended campaigns.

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

type Action = { id: string; icon: IconName; title: string; detail: string; deadline?: string; urgent?: boolean; cta: string; campaignId: string };

/** Everything waiting on the influencer, most urgent first. */
function actionsFor(campaigns: CreatorCampaign[]): Action[] {
  const out: (Action & { rank: number })[] = [];
  for (const c of campaigns) {
    if (c.stage === "invited")
      out.push({ id: `${c.id}-inv`, rank: 2, icon: "mail-unread-outline", title: `${c.business} invited you`, detail: `${c.title} · respond before the slots fill.`, cta: "Respond", campaignId: c.id });
    if (c.stage === "hired")
      out.push({ id: `${c.id}-book`, rank: 1, icon: "calendar-outline", title: "Book your visit", detail: `${c.title} at ${c.business} · ${c.visitHours}`, cta: "Book visit", campaignId: c.id });
    if (c.stage === "scheduled" && c.visit) {
      const d = daysUntil(c.visit.iso);
      if (d >= 0 && d <= 7)
        out.push({ id: `${c.id}-visit`, rank: 3, icon: "location-outline", title: `Visit ${c.business} ${relDays(c.visit.iso)}`, detail: `${visitLabel(c)} · party of ${c.visit.guests}`, deadline: relDays(c.visit.iso), cta: "View", campaignId: c.id });
      if (d < 0 && c.postDueIso) {
        const due = daysUntil(c.postDueIso);
        out.push({ id: `${c.id}-post`, rank: 0, icon: "link-outline", title: "Post and submit your link", detail: `${c.title} · ${c.business}`, deadline: due >= 0 ? `Due ${relDays(c.postDueIso)}` : "Overdue", urgent: due <= 3, cta: "Submit link", campaignId: c.id });
      }
    }
    if (c.stage === "posted" && c.review?.status === "revision")
      out.push({ id: `${c.id}-rev`, rank: 0, icon: "create-outline", title: "Revision requested", detail: `${c.business}: ${c.review.request ?? "caption change"}`, deadline: c.review.autoApprovesIn ? `${c.review.autoApprovesIn} left` : undefined, urgent: true, cta: "Review", campaignId: c.id });
  }
  return out.sort((a, b) => a.rank - b.rank);
}

const QUICK: { label: string; icon: IconName; open: (n: Nav) => void }[] = [
  { label: "Discover", icon: "compass-outline", open: go.discover },
  { label: "Calendar", icon: "calendar-outline", open: go.calendar },
  { label: "Saved", icon: "bookmark-outline", open: go.saved },
  { label: "Messages", icon: "chatbubbles-outline", open: go.inbox },
  { label: "Referrals", icon: "people-outline", open: go.events },
  { label: "Wallet", icon: "wallet-outline", open: go.wallet },
];

export default function InfluencerHomeScreen({ navigation }: InfluencerHomeProps) {
  const { profile, campaigns, threads, balance } = useInfluencer();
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
  const pipeline = [
    { label: "Invites", value: count("invited") },
    { label: "Applied", value: count("applied") },
    { label: "Active", value: count("hired", "scheduled", "posted") },
    { label: "Done", value: count("completed") + profile.pastCollabs },
  ];

  // The pinned top, in place of a title: who's signed in and the way into the inbox.
  const header = (
    <View className="flex-row items-center gap-3 py-1">
      <Avatar name={profile.name} uri={profile.photoUri} size={48} solid />
      <View className="flex-1">
        <Text className="text-[13px] text-textMuted leading-[18px]">{greeting()},</Text>
        <Text className="text-xl font-bold leading-7" numberOfLines={1}>
          {profile.name.split(" ")[0]}
        </Text>
      </View>
      <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full active:bg-muted" accessibilityLabel={`Messages, ${unread} unread`} onPress={() => go.inbox(navigation)}>
        <Icon name="chatbubbles-outline" size={26} color={colors.text} />
        {unread > 0 ? (
          <View pointerEvents="none" className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-background">
            <Text className="text-[10px] font-bold text-white" style={{ lineHeight: 14 }}>
              {unread}
            </Text>
          </View>
        ) : null}
      </Button>
    </View>
  );

  return (
    <Screen hub sticky overlap={false} bandContent={header}>
      <Card className="flex-row items-center">
        <View className="flex-1">
          <Text className="text-xs text-textMuted">Available balance</Text>
          <Text className="text-[28px] leading-9 font-extrabold mt-0.5">{money(balance, true)}</Text>
        </View>
        <Button size="sm" onPress={() => go.wallet(navigation)}>
          <Text>Wallet</Text>
        </Button>
      </Card>

      {/* Pipeline at a glance: four plain figures, as the customer app shows its stats. */}
      <Card>
        <View className="flex-row items-start justify-between">
          <View>
            <Text className="font-bold text-base">Your campaigns</Text>
            <Text className="text-xs text-textMuted mt-0.5">
              {profile.handle} · {profile.title}
            </Text>
          </View>
          <LinkButton label="Open" onPress={() => navigation.navigate("Campaigns", { screen: "CampaignsHub" })} />
        </View>
        <View className="flex-row mt-4">
          {pipeline.map((s) => (
            <View key={s.label} className="flex-1">
              <Text className="text-[22px] leading-7 font-extrabold">{s.value}</Text>
              <Text className="text-[11px] text-textMuted" numberOfLines={1}>
                {s.label}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {actions.length > 0 ? (
        <Section title="To do">
          <View className="gap-3">
            {actions.map((a) => (
              <Card key={a.id}>
                <View className="flex-row">
                  <View className="mr-3 w-7 items-center pt-0.5">
                    <Icon name={a.icon} size={22} color={a.urgent ? colors.coral : colors.text} />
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
        {/* Two rows of three tiles, the business profile's action tiles. */}
        <View className="gap-2">
          {[QUICK.slice(0, 3), QUICK.slice(3)].map((row, i) => (
            <View key={i} className="flex-row gap-2">
              {row.map((a) => (
                <ActionTile key={a.label} icon={a.icon} label={a.label} onPress={() => a.open(navigation)} />
              ))}
            </View>
          ))}
        </View>
      </Section>

      <Section title="Coming up" action={<LinkButton label="Calendar" onPress={() => go.calendar(navigation)} />}>
        {visits.length ? (
          <View>
            {visits.map((c, i) => (
              <View key={c.id} className={cn("flex-row items-center py-3", i < visits.length - 1 && "border-b border-border")}>
                <View className="mr-3">
                  <DateTile date={c.visit!.iso} tint size={48} />
                </View>
                <View className="flex-1">
                  <Text className="font-semibold" numberOfLines={1}>
                    {c.business}
                  </Text>
                  <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
                    {c.title} · {visitLabel(c).split(" · ")[1]} · party of {c.visit!.guests}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text className="text-sm text-textMuted">No visits booked. Get hired on a campaign and book a time here.</Text>
        )}
      </Section>

      <Section title="Recommended for you" action={<LinkButton label="See all" onPress={() => go.discover(navigation)} />}>
        <View className="gap-3">
          {forYou.map((c) => (
            <CampaignCard key={c.id} c={c} onPress={() => go.discoverCampaign(navigation, c.id)} />
          ))}
        </View>
      </Section>
    </Screen>
  );
}
