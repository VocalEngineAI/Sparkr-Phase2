import React, { useContext, useMemo, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BusinessCategory } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { BottomSpaceContext, Button, Chips, FieldGroup, Icon, PresetChoice, SwitchRow, Text, toneColors } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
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
  // The tab bar overlays the map, so the pin card and hint sit above it.
  const bottomSpace = useContext(BottomSpaceContext);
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
  // Typed location search: narrows the pins to places whose name, neighbourhood, city or
  // address matches, and the map reframes to them (geocoding arrives with the backend).
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const visible = useMemo(
    () =>
      places.filter(
        (p) =>
          (type === "all" || p.category === type) &&
          (radius === "any" || distanceMi(p) <= Number(radius)) &&
          (city === "all" || p.city === city) &&
          (!liveNow || deals.some((d) => d.placeId === p.id && d.liveNow)) &&
          (!specials || deals.some((d) => d.placeId === p.id && d.thisWeek)) &&
          (!q || [p.name, p.neighborhood, p.city, p.address].some((f) => f?.toLowerCase().includes(q)))
      ),
    [places, deals, type, radius, city, liveNow, specials, area, q]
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
        <PlacesMap me={area} pins={pins} radiusMi={radius === "any" ? null : Number(radius)} fitKey={`${type}|${radius}|${city}|${liveNow}|${specials}|${area.key}|${q}`} onPin={setSelected} onMap={() => setSelected(null)} />
      </View>

      <View className="px-5" style={{ paddingTop: insets.top + 8 }} pointerEvents="box-none">
        {/* Discover's search pill, standing on the page as it does there; back and filters as
            small white circles either side, since this screen has no native header. */}
        <View className="flex-row items-center gap-2">
          <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full bg-surface active:bg-muted" style={shadows.card} onPress={() => nav.goBack()} accessibilityLabel="Back">
            <Icon name="chevron-back" size={24} color={colors.text} />
          </Button>
          {/* The same pill as Discover's search, here a real field: type a location to search. */}
          <View className="flex-1 flex-row items-center bg-surface rounded-full pl-4 pr-1" style={[shadows.card, { height: 44 }]}>
            <Icon name="search" size={18} color={colors.text} />
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder="Search a location"
              className="flex-1 h-10 px-2.5 py-0 bg-transparent border-transparent text-base"
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search a location"
            />
            {query ? (
              <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full" onPress={() => setQuery("")} accessibilityLabel="Clear search">
                <Icon name="close-circle" size={18} color={colors.textMuted} />
              </Button>
            ) : null}
          </View>
          <View>
            <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full bg-surface active:bg-muted" style={shadows.card} onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
              <Icon name="options-outline" size={22} color={colors.primaryDeep} />
            </Button>
            {nFilters ? (
              <View pointerEvents="none" className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-surface">
                <Text className="text-[10px] font-bold text-white">{nFilters}</Text>
              </View>
            ) : null}
          </View>
        </View>
        <View className="mt-3">
          <Chips
            options={[
              ["all", "All"] as const,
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
        <View className="absolute left-4 right-4" style={{ bottom: 16 + bottomSpace }}>
          <PlacePinCard place={place} onClose={() => setSelected(null)} />
        </View>
      ) : null}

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
