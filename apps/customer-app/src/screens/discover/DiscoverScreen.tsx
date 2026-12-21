import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Place, PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, compact, EmptyState, GUTTER, Icon, LinkButton, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { AnnouncementBanner } from "../../components/AnnouncementBanner";
import { CategoryNav } from "../../components/CategoryNav";
import { DealPoster, DealSheet } from "../../components/DealCards";
import { EventPoster } from "../../components/EventCards";
import { FeatureCards } from "../../components/FeatureCards";
import { Photo } from "../../components/Photo";
import { MyPlaceCard } from "../../components/PlaceCards";
import { SlidingTabs } from "../../components/SlidingTabs";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { CATEGORY, distanceMi, fmtMiles } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Discover (Feature 17): every Sparkr business's deals, events and posts in one place. The
// search pill leads, pinned at the top, then a Discover / Following tab switch:
// Discover is everything open to explore (the category row, deals, featured spots, events
// this week, the Top Visited leaderboard and the full map, opened from its icon beside the
// search pill); Following is just the
// customer's own joined businesses and what's live or upcoming from them.
// Posts live in Reels.

const scroller = { paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 };

/** A simple, flat row for Discover's "Top visited" preview — no card, no rank number, no
 * action — just the business and its check-ins (the full Leaderboard page keeps its own card
 * look, ranking and tap-through). */
function TopVisitedRow({ place, checkIns, onPress }: { place: Place; checkIns: number; onPress: () => void }) {
  return (
    <Button
      variant="ghost"
      className="h-auto flex-row items-center justify-start gap-0 px-0 py-3 rounded-none active:bg-muted"
      android_ripple={{ color: "transparent" }}
      onPress={onPress}
      accessibilityLabel={`Open ${place.name}, ${checkIns} check-ins`}
    >
      <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: 56, height: 56, borderRadius: 10 }} />
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[13px]" numberOfLines={1}>
          {place.name}
        </Text>
        <View className="flex-row items-center justify-between mt-0.5">
          <Text className="font-extrabold text-primaryDeep text-xs">{compact(checkIns)} check-ins</Text>
          <Text className="text-xs font-semibold text-textMuted ml-2">{fmtMiles(distanceMi(place))}</Text>
        </View>
      </View>
    </Button>
  );
}

// No extra top padding: the pill starts where Events' pinned pill does (straight under the inset).
const BAR_PAD_TOP = 0;
const BAR_PAD_BOTTOM = 12;
/** Extra breathing room between the pinned bar and the first row of content (the category
 * circles on Discover, the first section on Following). */
const CONTENT_GAP = 0;

type DiscTab = "discover" | "following";

const DISC_TABS = [
  ["discover", "Discover"],
  ["following", "Following"],
] as const;

export default function DiscoverScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  const { deals, places, events, checkInsOf, memberships, placeOf } = useCustomer();
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [tab, setTab] = useState<DiscTab>("discover");
  // Measured so the scrolling page can reserve exactly the pinned bar's height, whatever that
  // turns out to be on this device (font scaling, etc.) — no hand-tuned constant to keep in sync.
  const [barHeight, setBarHeight] = useState(0);

  const mine = memberships.map((m) => placeOf(m.placeId));
  const mineIds = useMemo(() => new Set(mine.map((p) => p.id)), [mine]);
  // Scratch-to-reveal deals stay a surprise for the business's profile.
  const onNow = deals.filter((d) => d.liveNow && !d.membersOnly && !d.scratch);
  const myDeals = onNow.filter((d) => mineIds.has(d.placeId));
  const featured = places.filter((p) => p.sponsored);
  /** The search pill's example, as in "Try searching Tang Sushie". */
  const suggestion = (featured[0] ?? places[0])?.name ?? "sushi";
  const thisWeek = events.filter((e) => daysUntil(e.date) >= 0 && daysUntil(e.date) <= 7 && e.ticketsLeft > 0).sort((a, b) => a.date.localeCompare(b.date));
  const myEvents = events.filter((e) => mineIds.has(e.placeId) && daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
  const ranked = useMemo(() => [...places].sort((a, b) => checkInsOf(b.id).month - checkInsOf(a.id).month).slice(0, 3), [places, checkInsOf]);

  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });

  return (
    <>
      {/* Pinned above the scroll, never scrolls away — search pill then the tab switch, both
          fixed; the page below reserves exactly this measured height so nothing starts out
          hidden under it. */}
      <View
        pointerEvents="box-none"
        className="absolute top-0 left-0 right-0 z-10 bg-background"
        onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}
      >
        <View className="flex-row items-center gap-2.5" style={{ paddingTop: insets.top + BAR_PAD_TOP, paddingBottom: BAR_PAD_BOTTOM, paddingHorizontal: GUTTER }}>
          <OptionCard flat className="flex-1 bg-muted rounded-full" pad="px-4 py-2.5" onPress={() => nav.navigate("Search", { focus: true })} accessibilityLabel="Search">
            <Icon name="search" size={18} color={colors.text} />
            <Text className="text-base text-text font-normal ml-2.5 flex-1" numberOfLines={1}>
              Try searching {suggestion}
            </Text>
          </OptionCard>
          <Button variant="ghost" className="h-auto flex-col gap-0.5 px-1 active:bg-transparent active:opacity-70" onPress={() => nav.navigate("Map")} accessibilityLabel="Open the map">
            <Icon name="map-outline" size={30} color={colors.text} />
            <Text className="text-xs font-bold text-text">Map</Text>
          </Button>
        </View>
        <SlidingTabs options={DISC_TABS} value={tab} onChange={setTab} />
      </View>

      <Screen flat hub overlap={false}>
        {/* Reserves the room the pinned bar above takes up, plus a little extra breathing
            room, so content doesn't start hidden under it or crowd straight against it. */}
        <View style={{ height: Math.max(0, barHeight - insets.top) + CONTENT_GAP }} />

        <View style={{ gap: 28 }}>
        {tab === "discover" ? (
          <>
            {/* Admin's own announcements (Feature 24), first thing in the feed — a Shein/Temu-style
                promo carousel: admin's own photo with a dark scrim carrying the text. */}
            <AnnouncementBanner />

            <CategoryNav />

            <Section id="now" title="Deals you'll love" action={<LinkButton label="All deals" onPress={() => nav.navigate("Deals")} />}>
              <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
                {onNow.map((d) => (
                  <DealPoster key={d.id} deal={d} onPress={() => setDeal(d)} />
                ))}
              </ScrollView>
            </Section>

            {featured.length ? (
              <Section title="Featured businesses">
                <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={[scroller, { gap: 8 }]}>
                  {featured.map((p) => (
                    <MyPlaceCard key={p.id} place={p} starred onPress={() => openPlace(p.id)} />
                  ))}
                </ScrollView>
              </Section>
            ) : null}

            <Section id="events" title="Events this week" action={<LinkButton label="All events" onPress={() => nav.navigate("Events", { screen: "EventsHub" })} />}>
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
              {ranked.map((p) => (
                <TopVisitedRow key={p.id} place={p} checkIns={checkInsOf(p.id).month} onPress={() => openPlace(p.id)} />
              ))}
            </Section>

            {/* What you can do on Sparkr, as the sample's split feature cards: a tinted art panel,
                a bold title and one line, each opening the feature. Last, after the map. */}
            <Section title="Get more from Sparkr">
              <FeatureCards />
            </Section>
          </>
        ) : (
          <>
            <Section title="Your businesses" action={mine.length ? <LinkButton label="Cards" onPress={() => nav.navigate("Me", { screen: "MeHub" })} /> : undefined}>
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

            {mine.length ? (
              <>
                <Section title="Deals from your businesses">
                  {myDeals.length ? (
                    <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
                      {myDeals.map((d) => (
                        <DealPoster key={d.id} deal={d} onPress={() => setDeal(d)} />
                      ))}
                    </ScrollView>
                  ) : (
                    <Text className="text-sm text-textMuted">Nothing live right now from the businesses you've joined.</Text>
                  )}
                </Section>

                <Section title="Their upcoming events">
                  {myEvents.length ? (
                    <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
                      {myEvents.map((e) => (
                        <EventPoster key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} />
                      ))}
                    </ScrollView>
                  ) : (
                    <Text className="text-sm text-textMuted">Nothing on the calendar yet.</Text>
                  )}
                </Section>
              </>
            ) : null}
          </>
        )}
        </View>
      </Screen>

      {/* A poster already shows the photo, headline and description, so its tap opens just the terms. */}
      <DealSheet deal={deal} onClose={() => setDeal(null)} termsOnly />
    </>
  );
}
