import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import type { PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Avatar, Button, EmptyState, GUTTER, Icon, LinkButton, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { CategoryNav } from "../../components/CategoryNav";
import { DealPoster, DealSheet } from "../../components/DealCards";
import { EventPoster } from "../../components/EventCards";
import { MyPlaceCard } from "../../components/PlaceCards";
import { NearbyFilterButton, NearbyMap, useNearbyFilters } from "../../components/map/NearbyMap";
import { RankRow } from "./LeaderboardScreen";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { useAppNavigation } from "../../navigation/types";

// Discover (Feature 17): every Sparkr business's deals, events and posts in one place. Blue
// band with the greeting, then on the page the search pill and the category row (Hot Deals,
// Gift Cards, All Stores, Restaurants, Salons). Then, most personal first:
// Your businesses (the places the customer has joined), what's on now, events this week,
// featured spots and the Top Visited leaderboard, and last the interactive map of businesses
// near the customer (NearbyMap: tap a pin for that business's card).
// Posts live in Reels.

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const scroller = { paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 };

export default function DiscoverScreen() {
  const nav = useAppNavigation();
  const { profile, unread, deals, places, events, checkInsOf, area, memberships, placeOf } = useCustomer();
  const [deal, setDeal] = useState<PlaceDeal | null>(null);

  const mine = memberships.map((m) => placeOf(m.placeId));
  // Scratch-to-reveal deals stay a surprise for the business's profile.
  const onNow = deals.filter((d) => d.liveNow && !d.membersOnly && !d.scratch);
  const featured = places.filter((p) => p.sponsored);
  const nearby = useNearbyFilters();
  /** The search pill's example, as in "Try searching Tang Sushie". */
  const suggestion = (featured[0] ?? places[0])?.name ?? "sushi";
  const thisWeek = events.filter((e) => daysUntil(e.date) >= 0 && daysUntil(e.date) <= 7 && e.ticketsLeft > 0).sort((a, b) => a.date.localeCompare(b.date));
  const ranked = useMemo(() => [...places].sort((a, b) => checkInsOf(b.id).month - checkInsOf(a.id).month).slice(0, 3), [places, checkInsOf]);

  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });

  return (
    <>
      <Screen
        hub
        eyebrow={`${greeting()},`}
        title={profile.name.split(" ")[0]}
        overlap={false}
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
      >
        {/* Search, then the category row, on the page just under the band. */}
        <View>
          <OptionCard flat className="bg-muted rounded-full" pad="px-5 py-4" onPress={() => nav.navigate("Search", { focus: true })} accessibilityLabel="Search">
            <Icon name="search" size={22} color={colors.text} />
            <Text className="text-base text-textMuted ml-3 flex-1" numberOfLines={1}>
              Try searching {suggestion}
            </Text>
          </OptionCard>
          <View className="mt-5">
            <CategoryNav />
          </View>
        </View>

        <Section title="Your businesses" action={mine.length ? <LinkButton label="Cards" onPress={() => nav.navigate("Wallet", { screen: "WalletHub", params: { tab: "cards" } })} /> : undefined}>
          {mine.length ? (
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={[scroller, { gap: 8 }]}>
              {mine.map((p) => (
                <MyPlaceCard key={p.id} place={p} onPress={() => openPlace(p.id)} />
              ))}
            </ScrollView>
          ) : (
            <EmptyState
              icon="storefront-outline"
              title="No businesses yet"
              detail="Join a place to collect coins and member deals."
              action={
                <Button onPress={() => nav.navigate("Map")}>
                  <Icon name="map-outline" size={16} color={colors.onPrimary} />
                  <Text>Find places nearby</Text>
                </Button>
              }
            />
          )}
        </Section>

        <Section id="now" title="Deals you'll love" action={<LinkButton label="All deals" onPress={() => nav.navigate("Deals")} />}>
          <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
            {onNow.map((d) => (
              <DealPoster key={d.id} deal={d} onPress={() => setDeal(d)} />
            ))}
          </ScrollView>
        </Section>

        {featured.length ? (
          <Section title="Featured">
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={[scroller, { gap: 8 }]}>
              {featured.map((p) => (
                <MyPlaceCard key={p.id} place={p} starred onPress={() => openPlace(p.id)} />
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

        <Section id="nearby" title="Near you" subtitle={area.label} action={<NearbyFilterButton filters={nearby} />}>
          <NearbyMap filters={nearby} />
        </Section>

      </Screen>

      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={openPlace} />
    </>
  );
}
