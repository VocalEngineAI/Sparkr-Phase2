import React, { useMemo, useRef, useState } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import type { Place } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Chips, GUTTER, Icon, OptionCard, Text, toneColors } from "@sparkr/ui/components/kit";
import { CoinPill } from "@sparkr/ui/components/Coin";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { cn } from "@sparkr/ui/lib/utils";
import PlacesMap from "./PlacesMap";
import { PlacePinCard } from "./PlacePinCard";
import { Photo } from "../Photo";
import { JoinSheet } from "../Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi, fmtMiles, openState, RADII, type Radius } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// The interactive map on Discover (Feature 19), first thing under the search: the customer's
// journey starts with finding a business on the map and joining it (proposal slides 40, 55).
// Filter chips float over the top of the map (deals on now, this week's specials) with the
// distance below; tapping a pin opens its card right here, with Join in brand blue. Under the
// map, the businesses in view as a swipeable row kept in step with the pins: swipe a card and
// its pin lights up, tap a pin and the row scrolls to it. The map is tap-only so a swipe over
// it scrolls the page; Expand opens the full Map with the same filters.

type Deals = "all" | "live" | "week";

const MAP_H = 320;
const CARD_W = 280;
const CARD_GAP = 12;

/** One business in the row under the map: photo, distance and hours, its live deal, and Join. */
function NearbyCard({ place, focused, onPress, onJoin }: { place: Place; focused: boolean; onPress: () => void; onJoin: () => void }) {
  const { deals, membershipOf } = useCustomer();
  const member = membershipOf(place.id);
  const live = deals.find((d) => d.placeId === place.id && d.liveNow && !d.membersOnly);
  const open = openState(place);
  return (
    <View style={{ width: CARD_W }}>
      <OptionCard column selected={focused} pad="p-3" onPress={onPress} accessibilityLabel={place.name}>
        <View className="flex-row">
          <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: 64, height: 64, borderRadius: 14 }} />
          <View className="flex-1 ml-3">
            <Text className="font-bold text-[15px]" numberOfLines={1}>
              {place.name}
            </Text>
            <Text className="text-xs text-textMuted" numberOfLines={1}>
              {CATEGORY[place.category].label} · {fmtMiles(distanceMi(place))}
            </Text>
            <Text className={cn("text-xs font-semibold mt-0.5", open.open ? "text-green" : "text-textMuted")} numberOfLines={1}>
              {open.label}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center mt-3 gap-2">
          <View className="flex-1">
            {live ? (
              <View className="flex-row items-center gap-1.5">
                <View className="w-2 h-2 rounded-full bg-green" />
                <Text className="text-xs font-semibold flex-1" numberOfLines={1}>
                  {live.highlight} · {live.title}
                </Text>
              </View>
            ) : (
              <Text className="text-xs text-textMuted" numberOfLines={1}>
                {place.coinRatePct}% back in coins
              </Text>
            )}
          </View>
          {member ? (
            <CoinPill coins={member.coins} />
          ) : (
            <Button size="sm" className="h-9 px-3.5" onPress={onJoin} accessibilityLabel={`Join ${place.name}`}>
              <Text className="text-[13px]">Join free</Text>
            </Button>
          )}
        </View>
      </OptionCard>
    </View>
  );
}

export function NearbyMap() {
  const nav = useAppNavigation();
  const { places, deals, area } = useCustomer();
  const [dealFilter, setDealFilter] = useState<Deals>("all");
  const [radius, setRadius] = useState<Radius>("any");
  const [picking, setPicking] = useState(false);
  /** The pin whose card is open over the map. */
  const [open, setOpen] = useState<string | null>(null);
  /** The business in step between pins and the row (lit pin, ringed card). */
  const [focus, setFocus] = useState<string | null>(null);
  const [joining, setJoining] = useState<string | null>(null);
  const row = useRef<ScrollViewInstance>(null);
  /** Set while a pin tap scrolls the row, so the cards it passes don't take over. */
  const scrollingTo = useRef<string | null>(null);

  const visible = useMemo(
    () =>
      places
        .filter(
          (p) =>
            (radius === "any" || distanceMi(p) <= Number(radius)) &&
            (dealFilter !== "live" || deals.some((d) => d.placeId === p.id && d.liveNow)) &&
            (dealFilter !== "week" || deals.some((d) => d.placeId === p.id && d.thisWeek))
        )
        .sort((a, b) => distanceMi(a) - distanceMi(b)),
    [places, deals, radius, dealFilter, area]
  );
  const liveCount = visible.filter((p) => deals.some((d) => d.placeId === p.id && d.liveNow)).length;
  const openPlace = open ? visible.find((p) => p.id === open) : undefined;
  const lit = open ?? focus;

  const pins = visible.map((p) => ({
    id: p.id,
    location: p.location,
    label: p.name,
    color: toneColors(CATEGORY[p.category].tone).fg,
    selected: p.id === lit,
    live: deals.some((d) => d.placeId === p.id && d.liveNow),
  }));

  const scrollRowTo = (id: string) => {
    const i = visible.findIndex((p) => p.id === id);
    if (i < 0) return;
    scrollingTo.current = id;
    row.current?.scrollTo({ x: i * (CARD_W + CARD_GAP), animated: true });
  };

  const changeFilter = (f: () => void) => {
    f();
    setOpen(null);
    setFocus(null);
    row.current?.scrollTo({ x: 0, animated: false });
  };

  return (
    <View>
      <View style={[shadows.card, { borderRadius: 24 }]}>
        <View className="bg-muted" style={{ height: MAP_H, borderRadius: 24, overflow: "hidden" }}>
          <PlacesMap
            locked
            me={area}
            pins={pins}
            radiusMi={radius === "any" ? null : Number(radius)}
            fitKey={`${area.key}|${radius}|${dealFilter}`}
            focus={lit}
            fitIds={visible.slice(0, 4).map((p) => p.id)}
            onPin={(id) => {
              setOpen(id);
              setFocus(id);
              scrollRowTo(id);
            }}
            onMap={() => setOpen(null)}
          />

          {/* Filters float over the top edge of the map. */}
          <View className="absolute left-0 right-0 top-3 px-3" pointerEvents="box-none">
            <Chips
              options={[
                ["all", "All nearby", visible.length] as const,
                ["live", "Deals on now"] as const,
                ["week", "Specials this week"] as const,
              ]}
              value={dealFilter}
              onChange={(k) => changeFilter(() => setDealFilter(k))}
            />
          </View>

          <View className="absolute right-3" style={{ top: 64 }}>
            <Button
              variant="secondary"
              size="icon"
              className="w-11 h-11 rounded-full bg-surface active:bg-muted"
              style={shadows.card}
              onPress={() => nav.navigate("Map", { radius, deals: dealFilter === "all" ? undefined : dealFilter, placeId: open ?? undefined })}
              accessibilityLabel="Expand to the full map"
            >
              <Icon name="expand-outline" size={20} color={colors.primaryDeep} />
            </Button>
          </View>

          {openPlace ? (
            <View className="absolute left-2.5 right-2.5 bottom-2.5">
              <PlacePinCard place={openPlace} compact onClose={() => setOpen(null)} />
            </View>
          ) : (
            <View className="absolute left-3 right-3 bottom-3 flex-row items-center justify-between" pointerEvents="box-none">
              <Button variant="secondary" size="sm" className="h-9 px-3 rounded-full bg-surface active:bg-muted" style={shadows.card} onPress={() => setPicking(true)} accessibilityLabel={`Distance: ${RADII.find(([k]) => k === radius)![1]}. Change`}>
                <Icon name="locate-outline" size={15} color={colors.primaryDeep} />
                <Text className="text-[13px] font-semibold text-text">{RADII.find(([k]) => k === radius)![1]}</Text>
                <Icon name="chevron-down" size={14} color={colors.textMuted} />
              </Button>
              <View className="rounded-full bg-surface px-3 h-9 flex-row items-center gap-1.5" style={shadows.card} pointerEvents="none">
                {liveCount ? <View className="w-2 h-2 rounded-full bg-green" /> : null}
                <Text className="text-[12px] font-semibold">{liveCount ? `${liveCount} with deals on now` : "Tap a pin"}</Text>
              </View>
            </View>
          )}
        </View>
      </View>

      {visible.length ? (
        <ScrollView
          ref={row}
          horizontal
          overScrollMode="never"
          alwaysBounceHorizontal={false}
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_W + CARD_GAP}
          decelerationRate="fast"
          className="-mx-5 mt-3"
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, gap: CARD_GAP }}
          scrollEventThrottle={32}
          onScroll={(e) => {
            const i = Math.max(0, Math.min(visible.length - 1, Math.round(e.nativeEvent.contentOffset.x / (CARD_W + CARD_GAP))));
            const id = visible[i].id;
            if (scrollingTo.current) {
              if (id === scrollingTo.current) scrollingTo.current = null;
              return;
            }
            if (id !== focus) {
              setFocus(id);
              if (open && open !== id) setOpen(null);
            }
          }}
        >
          {visible.map((p) => (
            <NearbyCard key={p.id} place={p} focused={p.id === lit} onPress={() => nav.navigate("Place", { placeId: p.id })} onJoin={() => setJoining(p.id)} />
          ))}
        </ScrollView>
      ) : (
        <Text className="text-sm text-textMuted mt-3 px-1">Nothing matches near {area.label.split(",")[0]}. Try a wider distance.</Text>
      )}

      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Distance"
        options={RADII.map(([key, label]) => ({ key, label }))}
        value={radius}
        onSelect={(k) => changeFilter(() => setRadius(k))}
      />
      {joining ? <JoinSheet placeId={joining} visible onClose={() => setJoining(null)} /> : null}
    </View>
  );
}
