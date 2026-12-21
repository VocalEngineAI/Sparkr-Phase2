import React, { useState } from "react";
import { Share, View } from "react-native";
import { colors } from "@sparkr/ui";
import type { PromoEvent } from "@sparkr/shared";
import { Badge, Button, EmptyState, HubStats, Icon, Metric, money, OptionCard, Screen, Section, Text, type Tone } from "@sparkr/ui/components/kit";
import { DateTile, dateParts } from "@sparkr/ui/components/DateTile";
import { Photo } from "@sparkr/ui/components/Photo";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { BusinessMark, SearchPill, todayIso } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Referrals & Events (slides 8, 11, 50–54): every code the influencer has, split into Active
// and Completed (the tabs pinned at the top). Per campaign code: people who got the app and
// joined the business, their visits, redemptions and the revenue they spent there. Per event
// code: link clicks, tickets sold, ticket revenue and commission. Counts and totals only:
// customer details are never shared with the influencer.

export const EVENT_STATUS: Record<PromoEvent["status"], { label: string; tone: Tone }> = {
  open: { label: "Open to join", tone: "primary" },
  requested: { label: "Waiting for approval", tone: "accent" },
  approved: { label: "Promoting", tone: "success" },
};

/** "Sat, Dec 12 · 7 PM" for share messages and the event page. */
export function eventWhen(e: PromoEvent) {
  const d = dateParts(e.dateIso);
  return `${d.weekday}, ${d.month.charAt(0)}${d.month.slice(1).toLowerCase()} ${d.day} · ${e.time}`;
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

const TABS = (active: number, completed: number) =>
  [
    ["active", `Active (${active})`],
    ["completed", `Completed (${completed})`],
  ] as const;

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
    Share.share({ message: `Grab tickets for ${ev.title} at ${ev.business} (${eventWhen(ev)}). Use my code ${ev.code}: ${ev.link}` }).catch(() => {});

  return (
    // Active / Completed switches the whole page, so the tabs are pinned above the scroll.
    <Screen sticky bandContent={<SlidingTabs bleed options={TABS(activeCount, completedCount)} value={tab} onChange={setTab} />}>
      <HubStats
        items={[
          { label: "People joined", value: String(joined), icon: "people-outline", tone: "primary" },
          { label: "Revenue brought in", value: money(revenue, true), icon: "trending-up-outline", tone: "success" },
          { label: "Commission", value: money(commission, true), icon: "cash-outline", tone: "accent" },
        ]}
      />

      <SearchPill value={query} onChangeText={setQuery} placeholder="Search codes, campaigns or events" />

      {shownCodes.length || shownEvents.length ? (
        <>
          {shownCodes.length ? (
            <Section title="Campaign codes" count={shownCodes.length}>
              <View className="gap-3">
                {shownCodes.map(({ c, joined: j, visits: v, redeemed: r, revenue: rev }) => {
                  const ended = campaignDone(c.stage);
                  return (
                    <OptionCard key={c.id} column onPress={() => openCampaign(c.id)}>
                      <View className="flex-row items-start">
                        <View className="mr-3">
                          <BusinessMark name={c.business} category={c.category} size={44} />
                        </View>
                        <View className="flex-1">
                          <Text className="text-[15px] font-bold" numberOfLines={1}>
                            {c.title}
                          </Text>
                          <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
                            {c.business} · {c.category}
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
                {shownEvents.map((e) => (
                  // The same shape as the customer app's event list card: the photo with its
                  // date tile, then the details.
                  <OptionCard key={e.id} column pad="p-0" className="overflow-hidden" onPress={() => navigation.navigate("EventDetail", { eventId: e.id })}>
                    <View style={{ height: 140 }}>
                      <Photo uri={e.photoUri} fill icon="ticket-outline" />
                      <View style={{ position: "absolute", top: 12, right: 12 }}>
                        <DateTile date={e.dateIso} muted={eventDone(e)} />
                      </View>
                    </View>
                    <View className="px-4 pt-3 pb-4">
                      <Text className="text-[15px] font-bold" numberOfLines={2}>
                        {e.title}
                      </Text>
                      <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
                        {e.business} · {e.time}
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
                ))}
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
