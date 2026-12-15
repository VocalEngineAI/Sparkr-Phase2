import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BusinessCategory } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Button, Card, Chips, FieldGroup, Icon, PresetChoice, SwitchRow, Text, toneColors } from "@sparkr/ui/components/kit";
import PlacesMap from "../../components/map/PlacesMap";
import { PlacePinCard } from "../../components/map/PlacePinCard";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi, type Radius } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// The interactive map (Feature 19): every Sparkr business as a pin around the customer, with
// type chips on top and radius / city / deals on now / this week's specials behind Filters. Tapping a pin
// brings up its card: what's on, what members get, and directions, booking or joining from
// right there. Opened full-screen from Discover's "Near you"; measured from the location picked
// there (mocked until the device's GPS is wired in).

type Filter = "all" | BusinessCategory;
type City = "all" | "New York" | "Brooklyn" | "Queens";

const CITIES: readonly (readonly [City, string])[] = [
  ["all", "All of NYC"],
  ["New York", "Manhattan"],
  ["Brooklyn", "Brooklyn"],
  ["Queens", "Queens"],
];

export default function MapScreen() {
  const nav = useAppNavigation();
  const insets = useSafeAreaInsets();
  // Expanded from Discover's map: start with its filters and its open pin.
  const params = useParams<"Map">();
  const { places, deals, area } = useCustomer();
  const [type, setType] = useState<Filter>("all");
  const [radius, setRadius] = useState<Radius>(params?.radius ?? "any");
  const [city, setCity] = useState<City>("all");
  const [liveNow, setLiveNow] = useState(params?.deals === "live");
  const [specials, setSpecials] = useState(params?.deals === "week");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(params?.placeId ?? null);

  const visible = useMemo(
    () =>
      places.filter(
        (p) =>
          (type === "all" || p.category === type) &&
          (radius === "any" || distanceMi(p) <= Number(radius)) &&
          (city === "all" || p.city === city) &&
          (!liveNow || deals.some((d) => d.placeId === p.id && d.liveNow)) &&
          (!specials || deals.some((d) => d.placeId === p.id && d.thisWeek))
      ),
    [places, deals, type, radius, city, liveNow, specials, area]
  );
  const nFilters = (radius !== "any" ? 1 : 0) + (city !== "all" ? 1 : 0) + (liveNow ? 1 : 0) + (specials ? 1 : 0);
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
    <View className="flex-1 bg-muted">
      <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
        <PlacesMap me={area} pins={pins} radiusMi={radius === "any" ? null : Number(radius)} fitKey={`${type}|${radius}|${city}|${liveNow}|${specials}|${area.key}`} onPin={setSelected} onMap={() => setSelected(null)} />
      </View>

      <View className="px-5" style={{ paddingTop: insets.top + 8 }} pointerEvents="box-none">
        <Card className="flex-row items-center p-3 pl-1.5">
          <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full" onPress={() => nav.goBack()} accessibilityLabel="Back">
            <Icon name="chevron-back" size={24} color={colors.primaryDeep} />
          </Button>
          <View className="flex-1 ml-1">
            <Text className="text-xs text-textMuted">Near you</Text>
            <Text className="font-bold" numberOfLines={1}>
              {area.label}
            </Text>
          </View>
          <View>
            <Button variant={nFilters ? "default" : "secondary"} size="icon" className="rounded-full w-11 h-11" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
              <Icon name="options-outline" size={20} color={nFilters ? colors.onPrimary : colors.primaryDeep} />
            </Button>
            {nFilters ? (
              <View pointerEvents="none" className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-surface">
                <Text className="text-[10px] font-bold text-white">{nFilters}</Text>
              </View>
            ) : null}
          </View>
        </Card>
        <View className="mt-3">
          <Chips
            options={[
              ["all", "All", visible.length] as const,
              ...(["restaurant", "nail_salon", "spa"] as const).map((c) => [c, CATEGORY[c].plural] as const),
            ]}
            value={type}
            onChange={(k) => {
              setType(k);
              setSelected(null);
            }}
          />
        </View>
      </View>

      {place ? (
        <View className="absolute left-4 right-4 bottom-4">
          <PlacePinCard place={place} onClose={() => setSelected(null)} />
        </View>
      ) : (
        <View className="absolute left-0 right-0 bottom-4 items-center" pointerEvents="box-none">
          <View className="rounded-full bg-surface px-4 py-2 flex-row items-center gap-2" style={shadows.card}>
            <Icon name="location" size={14} color={colors.primaryDeep} />
            <Text className="text-[13px] font-semibold">
              {visible.length} {visible.length === 1 ? "place" : "places"} · tap a pin
            </Text>
          </View>
        </View>
      )}

      <BottomSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        footer={
          <>
            <Button
              variant="outline"
              onPress={() => {
                setRadius("any");
                setCity("all");
                setLiveNow(false);
                setSpecials(false);
              }}
            >
              <Text>Clear</Text>
            </Button>
            <Button onPress={() => setFiltersOpen(false)}>
              <Text>Show {visible.length}</Text>
            </Button>
          </>
        }
      >
        <View className="gap-6 pb-2">
          <FieldGroup label="Distance">
            <PresetChoice
              options={[
                ["any", "Any"],
                ["5", "5 mi"],
                ["10", "10 mi"],
                ["25", "25 mi"],
              ]}
              value={radius}
              onChange={setRadius}
            />
          </FieldGroup>
          <FieldGroup label="Area">
            <PresetChoice options={CITIES} value={city} onChange={setCity} />
          </FieldGroup>
          <View>
            <SwitchRow title="Deals on now" value={liveNow} onValueChange={setLiveNow} />
            <SwitchRow title="Specials this week" value={specials} onValueChange={setSpecials} last />
          </View>
        </View>
      </BottomSheet>

    </View>
  );
}
