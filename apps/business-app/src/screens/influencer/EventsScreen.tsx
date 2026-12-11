import React, { useState } from "react";
import { Image, Share, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, shadows } from "@sparkr/ui";
import type { PromoEvent } from "@sparkr/shared";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  HubStats,
  Icon,
  IconTile,
  Metric,
  money,
  OptionCard,
  Screen,
  Section,
  Segmented,
  Text,
  type Tone,
} from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
import { CATEGORY, todayIso } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Referrals & Events (slides 8, 11, 50–54): every code the influencer has, split into Active
// and Completed. Per campaign code: people who got the app and joined the business, their
// visits, redemptions and the revenue they spent there. Per event code: link clicks, tickets
// sold, ticket revenue and commission. Counts and totals only: customer details are never
// shared with the influencer.

export const EVENT_STATUS: Record<PromoEvent["status"], { label: string; tone: Tone }> = {
  open: { label: "Open to join", tone: "primary" },
  requested: { label: "Waiting for approval", tone: "accent" },
  approved: { label: "Promoting", tone: "success" },
};

export function eventDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return { month: date.toLocaleDateString("en-US", { month: "short" }), day: d, weekday: date.toLocaleDateString("en-US", { weekday: "short" }) };
}

function CodePill({ code }: { code: string }) {
  return (
    <View className="flex-row items-center gap-1.5 self-start rounded-full bg-muted px-3 py-1.5">
      <Icon name="qr-code-outline" size={14} color={colors.primaryDeep} />
      <Text className="text-xs font-extrabold tracking-widest text-primaryDeep">{code}</Text>
    </View>
  );
}

/** The revenue line at the foot of a code card: label left, amount right in brand blue. */
function RevenueLine({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-row items-baseline justify-between mt-3 pt-3 border-t border-border">
      <Text className="text-sm text-textMuted">{label}</Text>
      <Text className="text-lg font-extrabold text-primaryDeep">{money(value, true)}</Text>
    </View>
  );
}

export default function EventsScreen({ navigation, route }: InfluencerMoreScreenProps<"Events">) {
  const { campaigns, events } = useInfluencer();

  const coded = campaigns
    .filter((c) => c.code)
    .map((c) => ({ c, joined: c.referrals?.joined ?? 0, visits: c.referrals?.visits ?? 0, redeemed: c.redemptions ?? 0, revenue: c.referrals?.revenue ?? 0 }))
    .sort((a, b) => b.revenue - a.revenue);
  const promoting = events.filter((e) => e.status === "approved" && e.code);
  const [tab, setTab] = useState<"active" | "completed">(route.params?.tab ?? "active");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const campaignDone = (stage?: string) => stage === "completed";
  const eventDone = (e: PromoEvent) => e.dateIso < todayIso();
  const matches = (title: string, business: string, code?: string) =>
    !q || title.toLowerCase().includes(q) || business.toLowerCase().includes(q) || (code ?? "").toLowerCase().includes(q);
  const shownCodes = coded.filter((x) => campaignDone(x.c.stage) === (tab === "completed") && matches(x.c.title, x.c.business, x.c.code));
  const shownEvents = promoting.filter((e) => eventDone(e) === (tab === "completed") && matches(e.title, e.business, e.code));
  const activeCount = coded.filter((x) => !campaignDone(x.c.stage)).length + promoting.filter((e) => !eventDone(e)).length;
  const completedCount = coded.length + promoting.length - activeCount;

  const joined = coded.reduce((n, x) => n + x.joined, 0);
  const ticketRevenue = (e: PromoEvent) => (e.ticketsSold ?? 0) * e.price;
  const revenue = coded.reduce((n, x) => n + x.revenue, 0) + promoting.reduce((n, e) => n + ticketRevenue(e), 0);
  const commission = promoting.reduce((n, e) => n + (e.ticketsSold ?? 0) * e.commission, 0);

  const openCampaign = (campaignId: string) => navigation.navigate("Campaigns", { screen: "CampaignDetail", params: { campaignId }, initial: false });
  const share = (code: string, business: string) =>
    Share.share({ message: `Use my code ${code} on Sparkr to join ${business} and get their member offer.` }).catch(() => {});
  const shareEvent = (ev: PromoEvent) =>
    Share.share({ message: `Grab tickets for ${ev.title} at ${ev.business} (${eventDate(ev.dateIso).weekday} ${eventDate(ev.dateIso).month} ${eventDate(ev.dateIso).day}, ${ev.time}). Use my code ${ev.code}: ${ev.link}` }).catch(() => {});

  return (
    <Screen
      hero={
        <HubStats
          items={[
            { label: "People joined", value: String(joined), icon: "people", tone: "primary" },
            { label: "Revenue brought in", value: money(revenue, true), icon: "trending-up", tone: "success" },
            { label: "Commission", value: money(commission, true), icon: "cash", tone: "accent" },
          ]}
        />
      }
      overlap
    >
      <Card className="flex-row items-center gap-3 p-3">
        <View className="flex-1">
          <Input value={query} onChangeText={setQuery} placeholder="Search codes, campaigns or events" className="pl-11 bg-muted border-transparent rounded-full" autoCorrect={false} returnKeyType="search" />
          <View className="absolute left-4 top-0 bottom-0 justify-center" pointerEvents="none">
            <Icon name="search" size={18} color={colors.textMuted} />
          </View>
        </View>
      </Card>

      <Segmented
        options={[
          ["active", `Active (${activeCount})`],
          ["completed", `Completed (${completedCount})`],
        ]}
        value={tab}
        onChange={setTab}
      />

      {shownCodes.length || shownEvents.length ? (
        <>
            {shownCodes.length ? (
              <Section title="Campaign codes" count={shownCodes.length}>
                <View className="gap-3">
                  {shownCodes.map(({ c, joined: j, visits: v, redeemed: r, revenue: rev }) => {
                    const cat = CATEGORY[c.category];
                    const ended = campaignDone(c.stage);
                    return (
                      <OptionCard key={c.id} column onPress={() => openCampaign(c.id)}>
                        <View className="flex-row items-start">
                          <View className="mr-3">
                            <IconTile icon={cat.icon} tone={cat.tone} size={42} />
                          </View>
                          <View className="flex-1">
                            <Text className="text-xs text-textMuted" numberOfLines={1}>
                              {c.business}
                            </Text>
                            <Text className="text-[15px] font-bold" numberOfLines={1}>
                              {c.title}
                            </Text>
                          </View>
                          <Badge label={ended ? "Ended" : "Active"} tone={ended ? "neutral" : "success"} />
                        </View>
                        <View className="flex-row items-center mt-3">
                          <CodePill code={c.code!} />
                          {!ended ? (
                            <Button variant="ghost" size="sm" className="ml-auto h-8 px-2 gap-1" onPress={() => share(c.code!, c.business)} accessibilityLabel={`Share code ${c.code}`}>
                              <Icon name="share-outline" size={15} color={colors.primaryDeep} />
                              <Text className="text-primaryDeep">Share</Text>
                            </Button>
                          ) : null}
                        </View>
                        <View className="flex-row flex-wrap mt-3">
                          <Metric value={String(j)} label="joined" />
                          <Metric value={String(v)} label="visits" />
                          <Metric value={String(r)} label="redeemed" />
                        </View>
                        <RevenueLine label="Revenue brought in" value={rev} />
                      </OptionCard>
                    );
                  })}
                </View>
              </Section>
            ) : null}

            {shownEvents.length ? (
              <Section title="Event codes" count={shownEvents.length}>
                <View className="gap-3">
                  {shownEvents.map((e) => {
                    const d = eventDate(e.dateIso);
                    return (
                      <OptionCard key={e.id} column pad="p-0" style={{ overflow: "hidden" }} onPress={() => navigation.navigate("EventDetail", { eventId: e.id })}>
                        <View style={{ height: 140 }}>
                          <Cover uri={e.photoUri} />
                          <View style={{ position: "absolute", top: 12, right: 12 }}>
                            <DateTile d={d} overlay />
                          </View>
                        </View>
                        <View className="px-4 pt-3 pb-4">
                          <Text className="text-xs text-textMuted" numberOfLines={1}>
                            {e.business}
                          </Text>
                          <Text className="text-[15px] font-bold" numberOfLines={2}>
                            {e.title}
                          </Text>
                          <View className="flex-row items-center mt-3">
                            <CodePill code={e.code!} />
                            {!eventDone(e) ? (
                              <Button variant="ghost" size="sm" className="ml-auto h-8 px-2 gap-1" onPress={() => shareEvent(e)} accessibilityLabel={`Share code ${e.code}`}>
                                <Icon name="share-outline" size={15} color={colors.primaryDeep} />
                                <Text className="text-primaryDeep">Share</Text>
                              </Button>
                            ) : null}
                          </View>
                          <View className="flex-row flex-wrap mt-3">
                            <Metric value={String(e.clicks ?? 0)} label="link clicks" />
                            <Metric value={String(e.ticketsSold ?? 0)} label="tickets" />
                            <Metric value={money((e.ticketsSold ?? 0) * e.commission, true)} label="earned" />
                          </View>
                          <RevenueLine label="Ticket revenue brought in" value={ticketRevenue(e)} />
                        </View>
                      </OptionCard>
                    );
                  })}
                </View>
              </Section>
            ) : null}
        </>
      ) : (
        <EmptyState
          icon="qr-code-outline"
          title={q ? "No matches" : tab === "active" ? "No active codes" : "Nothing completed yet"}
          detail={
            q
              ? "Try a different code, campaign or business name."
              : tab === "active"
                ? "You get a code when a business hires you or approves you for an event."
                : "Codes move here once their campaign or event is over."
          }
        />
      )}
    </Screen>
  );
}

export function DateTile({ d, overlay }: { d: ReturnType<typeof eventDate>; overlay?: boolean }) {
  return (
    <View className={overlay ? "w-14 h-16 rounded-2xl bg-surface items-center justify-center" : "w-14 h-16 rounded-2xl bg-peachTint items-center justify-center mr-3"} style={overlay ? shadows.card : undefined}>
      <Text className={overlay ? "text-[10px] font-semibold text-textMuted uppercase" : "text-[10px] font-semibold text-peach uppercase"}>{d.month}</Text>
      <Text className={overlay ? "text-xl font-extrabold leading-7" : "text-xl font-extrabold text-peach leading-7"}>{d.day}</Text>
      <Text className={overlay ? "text-[10px] text-textMuted" : "text-[10px] text-peach"}>{d.weekday}</Text>
    </View>
  );
}

/** The photo (or the brand-gradient stand-in) filling an event card's cover, as on the
    business side — a card never shows a broken image. */
export function Cover({ uri }: { uri?: string }) {
  const [failed, setFailed] = useState(false);
  if (uri && !failed) {
    return <Image source={{ uri }} onError={() => setFailed(true)} resizeMode="cover" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} />;
  }
  return (
    <LinearGradient
      colors={[colors.cyan, colors.primary, colors.deepBlue]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
    />
  );
}
