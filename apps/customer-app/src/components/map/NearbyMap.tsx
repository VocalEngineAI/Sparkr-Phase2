import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { colors, shadows } from "@sparkr/ui";
import { Button, Chips, Icon, Text, toneColors } from "@sparkr/ui/components/kit";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import PlacesMap from "./PlacesMap";
import { PlacePinCard } from "./PlacePinCard";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi, RADII, type Radius } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// The interactive map on Discover (Feature 19), the "Near you" section further down the page.
// With nothing selected it is just the map: filter chips over the top (deals on now, this
// week's specials), the distance and a count of places with deals on along the bottom. Tapping a
// pin opens that business's card over the map (PlacePinCard: hours, its happy hours and deals,
// directions, reserve, join), and the map pans so the pin stays visible above it. Tapping
// another pin swaps the card; tapping the map or ✕ closes it. The map is tap-only so a swipe
// over it scrolls the page; Expand opens the full Map with the same filters.

type Deals = "all" | "live" | "week";

const MAP_H = 420;
/** Where a selected pin sits (fraction of the height), clear of the card over the lower part. */
const PIN_TOP = 0.26;

export function NearbyMap() {
  const nav = useAppNavigation();
  const { places, deals, area } = useCustomer();
  const [dealFilter, setDealFilter] = useState<Deals>("all");
  const [radius, setRadius] = useState<Radius>("any");
  const [picking, setPicking] = useState(false);
  /** The pin whose card is open over the map. */
  const [selected, setSelected] = useState<string | null>(null);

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
  const place = selected ? visible.find((p) => p.id === selected) : undefined;
  const radiusLabel = RADII.find(([k]) => k === radius)![1];

  const pins = visible.map((p) => ({
    id: p.id,
    location: p.location,
    label: p.name,
    color: toneColors(CATEGORY[p.category].tone).fg,
    selected: p.id === selected,
    live: deals.some((d) => d.placeId === p.id && d.liveNow),
  }));

  const changeFilter = (f: () => void) => {
    f();
    setSelected(null);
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
            focus={selected}
            focusTop={PIN_TOP}
            fitIds={visible.slice(0, 4).map((p) => p.id)}
            onPin={setSelected}
            onMap={() => setSelected(null)}
          />

          {/* Filters float over the top edge of the map. */}
          <View className="absolute left-0 right-0 top-3 px-3" pointerEvents="box-none">
            <Chips
              options={[
                ["all", "All nearby"] as const,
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
              onPress={() => nav.navigate("Map", { radius, deals: dealFilter === "all" ? undefined : dealFilter, placeId: selected ?? undefined })}
              accessibilityLabel="Expand to the full map"
            >
              <Icon name="expand-outline" size={20} color={colors.primaryDeep} />
            </Button>
          </View>

          {place ? (
            <View className="absolute left-2.5 right-2.5 bottom-2.5">
              {/* Keyed so a different pin starts its card (and its sheets) fresh. */}
              <PlacePinCard key={place.id} place={place} onClose={() => setSelected(null)} />
            </View>
          ) : (
            <View className="absolute left-3 right-3 bottom-3 flex-row items-center justify-between" pointerEvents="box-none">
              <Button variant="secondary" size="sm" className="h-9 px-3 rounded-full bg-surface active:bg-muted" style={shadows.card} onPress={() => setPicking(true)} accessibilityLabel={`Distance: ${radiusLabel}. Change`}>
                <Icon name="locate-outline" size={15} color={colors.primaryDeep} />
                <Text className="text-[13px] font-semibold text-text">{radiusLabel}</Text>
                <Icon name="chevron-down" size={14} color={colors.textMuted} />
              </Button>
              <View className="rounded-full bg-surface px-3 h-9 flex-row items-center gap-1.5" style={shadows.card} pointerEvents="none">
                {liveCount ? <View className="w-2 h-2 rounded-full bg-green" /> : null}
                <Text className="text-[12px] font-semibold">{visible.length ? (liveCount ? `${liveCount} with deals on now` : "Tap a pin") : "Nothing here, try wider"}</Text>
              </View>
            </View>
          )}
        </View>
      </View>

      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Distance"
        options={RADII.map(([key, label]) => ({ key, label }))}
        value={radius}
        onSelect={(k) => changeFilter(() => setRadius(k))}
      />
    </View>
  );
}
