import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { colors, shadows } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Button, FieldGroup, Icon, PresetChoice, Text, toneColors } from "@sparkr/ui/components/kit";
import PlacesMap from "./PlacesMap";
import { PlacePinCard } from "./PlacePinCard";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi, type Radius } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// The interactive map on Discover (Feature 19), the "Near you" section further down the page.
// Its filters (deals on now / this week, distance) live in `useNearbyFilters`, which Discover
// owns so the filter button can sit on the section's title line (`NearbyFilterButton`: the
// icon, a dot while a filter is on, and the bottom sheet that sets them) while the map reads
// the same values. The map itself is clean: tapping a pin opens that business's card over it
// (PlacePinCard: hours, its happy hours and deals, directions, reserve, join), and the map pans
// so the pin stays visible above it. Tapping another pin swaps the card; tapping the map or ✕
// closes it. The map is tap-only so a swipe over it scrolls the page; Expand opens the full
// Map with the same filters.

type Deals = "all" | "live" | "week";

const MAP_H = 360;
/** Where a selected pin sits (fraction of the height), clear of the card over the lower part. */
const PIN_TOP = 0.26;

export function useNearbyFilters() {
  const { places, deals, area } = useCustomer();
  const [dealFilter, setDealFilter] = useState<Deals>("all");
  const [radius, setRadius] = useState<Radius>("any");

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
  const active = (dealFilter !== "all" ? 1 : 0) + (radius !== "any" ? 1 : 0);
  const clear = () => {
    setDealFilter("all");
    setRadius("any");
  };

  return { dealFilter, setDealFilter, radius, setRadius, visible, active, clear };
}

export type NearbyFilters = ReturnType<typeof useNearbyFilters>;

/** The filter icon for the "Near you" title line, and the sheet it opens. */
export function NearbyFilterButton({ filters }: { filters: NearbyFilters }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full active:bg-muted" onPress={() => setOpen(true)} accessibilityLabel={`Filters${filters.active ? `, ${filters.active} on` : ""}`}>
        <Icon name="options-outline" size={22} color={colors.primaryDeep} />
        {filters.active ? <View className="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral" /> : null}
      </Button>

      <BottomSheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Filters"
        footer={
          <>
            <Button variant="outline" onPress={filters.clear}>
              <Text>Clear</Text>
            </Button>
            <Button onPress={() => setOpen(false)}>
              <Text>Show {filters.visible.length}</Text>
            </Button>
          </>
        }
      >
        <View className="gap-6 pb-2">
          <FieldGroup label="Deals">
            <PresetChoice
              options={[
                ["all", "All"],
                ["live", "On now"],
                ["week", "This week"],
              ]}
              value={filters.dealFilter}
              onChange={filters.setDealFilter}
            />
          </FieldGroup>
          <FieldGroup label="Distance">
            <PresetChoice
              options={[
                ["any", "Any"],
                ["5", "5 mi"],
                ["10", "10 mi"],
                ["25", "25 mi"],
              ]}
              value={filters.radius}
              onChange={filters.setRadius}
            />
          </FieldGroup>
        </View>
      </BottomSheet>
    </>
  );
}

export function NearbyMap({ filters }: { filters: NearbyFilters }) {
  const nav = useAppNavigation();
  const { deals, area } = useCustomer();
  const { dealFilter, radius, visible } = filters;
  /** The pin whose card is open over the map. */
  const [selected, setSelected] = useState<string | null>(null);
  // A filter change redraws the pins, so any open card closes with them.
  useEffect(() => setSelected(null), [dealFilter, radius]);

  const place = selected ? visible.find((p) => p.id === selected) : undefined;

  const pins = visible.map((p) => ({
    id: p.id,
    location: p.location,
    label: p.name,
    color: toneColors(CATEGORY[p.category].tone).fg,
    selected: p.id === selected,
    live: deals.some((d) => d.placeId === p.id && d.liveNow),
  }));

  return (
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

        <View className="absolute right-3 top-3">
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
        ) : null}
      </View>
    </View>
  );
}
