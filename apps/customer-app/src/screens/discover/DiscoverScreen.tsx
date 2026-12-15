import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import type { PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Avatar, Button, Card, GUTTER, Icon, LinkButton, OptionCard, Screen, Section, Text, type JumpLink } from "@sparkr/ui/components/kit";
import { DealPoster, DealSheet } from "../../components/DealCards";
import { EventPoster } from "../../components/EventCards";
import { PlaceTile } from "../../components/PlaceCards";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { NearbyMap } from "../../components/map/NearbyMap";
import { RankRow } from "./LeaderboardScreen";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { AREAS } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Discover (Feature 17): every Sparkr business's deals, events and posts in one place. Blue
// band with the greeting and a search card floating over its edge, then
// the interactive map of businesses near the customer (NearbyMap: pins, filters, a card to join
// from, and a swipeable row of the places in view), then what's on now, featured spots, events
// this week and the Top Visited leaderboard. The location under the search picks where "near"
// is measured from. Posts live in Reels.

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const LINKS: JumpLink[] = [
  { key: "now", label: "On now", icon: "flash-outline" },
  { key: "events", label: "Events", icon: "ticket-outline" },
];

const scroller = { paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 };

export default function DiscoverScreen() {
  const nav = useAppNavigation();
  const { profile, unread, deals, places, events, checkInsOf, area, chooseArea } = useCustomer();
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [picking, setPicking] = useState(false);

  const onNow = deals.filter((d) => d.liveNow && !d.membersOnly);
  const featured = places.filter((p) => p.sponsored);
  const thisWeek = events.filter((e) => daysUntil(e.date) >= 0 && daysUntil(e.date) <= 7 && e.ticketsLeft > 0).sort((a, b) => a.date.localeCompare(b.date));
  const ranked = useMemo(() => [...places].sort((a, b) => checkInsOf(b.id).month - checkInsOf(a.id).month).slice(0, 3), [places, checkInsOf]);

  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });

  return (
    <>
      <Screen
        hub
        eyebrow={`${greeting()},`}
        title={profile.name.split(" ")[0]}
        jumpLinks={LINKS}
        headerRight={
          <View className="flex-row items-center gap-3 mb-1">
            <View>
              <Button variant="ghost" size="icon" className="w-11 h-11 bg-white/15 active:bg-white/25" accessibilityLabel={`Notifications, ${unread} unread`} onPress={() => nav.navigate("Notifications")}>
                <Icon name="notifications-outline" size={22} color={colors.white} />
              </Button>
              {unread > 0 ? (
                <View pointerEvents="none" className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-primaryDeep">
                  <Text className="text-[10px] font-bold text-white">{unread}</Text>
                </View>
              ) : null}
            </View>
            <Button variant="ghost" size="icon" className="w-12 h-12 p-0 active:opacity-80" onPress={() => nav.navigate("Me", { screen: "MeHub" })} accessibilityLabel="Your profile">
              <Avatar name={profile.name} uri={profile.photoUri} size={48} tone="accent" ring />
            </Button>
          </View>
        }
        hero={
          <Card className="p-3">
            <OptionCard flat className="bg-muted" pad="px-4 py-3.5" onPress={() => nav.navigate("Search", { focus: true })} accessibilityLabel="Search">
              <Icon name="search" size={19} color={colors.textMuted} />
              <Text className="text-[15px] text-textMuted ml-3 flex-1">Search places, deals, events</Text>
            </OptionCard>
            <Button variant="ghost" size="sm" className="self-start h-9 px-2 mt-1.5 gap-1.5" onPress={() => setPicking(true)} accessibilityLabel={`Location: ${area.label}. Change`}>
              <Icon name={area.key === "current" ? "navigate" : "location"} size={15} color={colors.coral} />
              <Text className="text-[13px] font-semibold text-text">{area.label}</Text>
              <Icon name="chevron-down" size={15} color={colors.textMuted} />
            </Button>
          </Card>
        }
      >
        <NearbyMap />

        <Section id="now" title="On now" count={onNow.length} action={<LinkButton label="All deals" onPress={() => nav.navigate("Deals")} />}>
          <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
            {onNow.map((d) => (
              <DealPoster key={d.id} deal={d} onPress={() => setDeal(d)} />
            ))}
          </ScrollView>
        </Section>

        {featured.length ? (
          <Section title="Featured">
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
              {featured.map((p) => (
                <PlaceTile key={p.id} place={p} badge="Featured" onPress={() => openPlace(p.id)} width={260} height={160} />
              ))}
            </ScrollView>
          </Section>
        ) : null}

        <Section id="events" title="Events this week" action={<LinkButton label="All events" onPress={() => nav.navigate("Events", { screen: "EventsHub", params: { tab: "browse" } })} />}>
          {thisWeek.length ? (
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
              {thisWeek.map((e) => (
                <EventPoster key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} />
              ))}
            </ScrollView>
          ) : (
            <Text className="text-sm text-textMuted">Nothing this week. See what's coming up in Events.</Text>
          )}
        </Section>

        <Section title="Top visited" subtitle="Last 30 days" action={<LinkButton label="Leaderboard" onPress={() => nav.navigate("Leaderboard")} />}>
          {ranked.map((p, i) => (
            <RankRow key={p.id} place={p} rank={i + 1} checkIns={checkInsOf(p.id).month} onPress={() => openPlace(p.id)} last={i === ranked.length - 1} />
          ))}
        </Section>

      </Screen>

      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={openPlace} />
      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Location"
        options={AREAS.map((a) => ({ key: a.key, label: a.key === "current" ? `Current location · ${a.label}` : a.label, icon: a.key === "current" ? "navigate-outline" : "location-outline" }))}
        value={area.key}
        onSelect={chooseArea}
      />
    </>
  );
}
