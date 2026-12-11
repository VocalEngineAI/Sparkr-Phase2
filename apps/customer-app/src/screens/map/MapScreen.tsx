import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mockCustomerLocation, type BusinessCategory } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Badge, Button, Card, Chips, FieldGroup, Icon, PresetChoice, SwitchRow, Text, toneColors } from "@sparkr/ui/components/kit";
import { CoinPill } from "@sparkr/ui/components/Coin";
import { cn } from "@sparkr/ui/lib/utils";
import PlacesMap from "../../components/map/PlacesMap";
import { Photo } from "../../components/Photo";
import { placeLine } from "../../components/PlaceCards";
import { JoinSheet, ReserveSheet, WaitlistSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi, openDirections, openState } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// The interactive map (Feature 19): every Sparkr business as a pin around the customer, with
// type chips on top and radius / city / this week's specials behind Filters. Tapping a pin
// brings up its card: what's on, what members get, and directions, booking or joining from
// right there. Starts in NYC; the location is mocked until the device's GPS is wired in.

type Filter = "all" | BusinessCategory;
type Radius = "any" | "5" | "10" | "25";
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
  const { places, deals, membershipOf } = useCustomer();
  const [type, setType] = useState<Filter>("all");
  const [radius, setRadius] = useState<Radius>("any");
  const [city, setCity] = useState<City>("all");
  const [specials, setSpecials] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"join" | "reserve" | "waitlist" | null>(null);

  const visible = useMemo(
    () =>
      places.filter(
        (p) =>
          (type === "all" || p.category === type) &&
          (radius === "any" || distanceMi(p) <= Number(radius)) &&
          (city === "all" || p.city === city) &&
          (!specials || deals.some((d) => d.placeId === p.id && d.thisWeek))
      ),
    [places, deals, type, radius, city, specials]
  );
  const nFilters = (radius !== "any" ? 1 : 0) + (city !== "all" ? 1 : 0) + (specials ? 1 : 0);
  const place = selected ? visible.find((p) => p.id === selected) : undefined;
  const placeDeals = place ? deals.filter((d) => d.placeId === place.id && (d.liveNow || d.thisWeek)) : [];
  const member = place ? membershipOf(place.id) : undefined;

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
        <PlacesMap me={mockCustomerLocation} pins={pins} radiusMi={radius === "any" ? null : Number(radius)} fitKey={`${type}|${radius}|${city}|${specials}`} onPin={setSelected} onMap={() => setSelected(null)} />
      </View>

      <View className="px-5" style={{ paddingTop: insets.top + 8 }} pointerEvents="box-none">
        <Card className="flex-row items-center p-3 pl-4">
          <Icon name="navigate" size={18} color={colors.primaryDeep} />
          <View className="flex-1 ml-3">
            <Text className="text-xs text-textMuted">Near you</Text>
            <Text className="font-bold" numberOfLines={1}>
              {mockCustomerLocation.label}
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
          <Card className="p-0 overflow-hidden" style={shadows.raised}>
            <View className="flex-row p-3">
              <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: 76, height: 76, borderRadius: 16 }} />
              <View className="flex-1 ml-3">
                <View className="flex-row items-start">
                  <Text className="font-extrabold text-base flex-1" numberOfLines={1}>
                    {place.name}
                  </Text>
                  <Button variant="ghost" size="icon" className="w-7 h-7 -mt-1 -mr-1 rounded-full" onPress={() => setSelected(null)} accessibilityLabel="Close">
                    <Icon name="close" size={18} color={colors.textMuted} />
                  </Button>
                </View>
                <Text className="text-xs text-textMuted" numberOfLines={1}>
                  {placeLine(place)}
                </Text>
                <Text className={cn("text-xs font-semibold mt-1", openState(place).open ? "text-green" : "text-textMuted")}>{openState(place).label}</Text>
                <View className="flex-row items-center gap-2 mt-1.5">
                  {member ? <CoinPill coins={member.coins} /> : <Badge label={`Join free · ${place.coinRatePct}% coins`} tone="primary" icon="sparkles" />}
                </View>
              </View>
            </View>
            {placeDeals.length ? (
              <View className="px-3 pb-1 gap-1.5">
                {placeDeals.slice(0, 2).map((d) => (
                  <View key={d.id} className="flex-row items-center gap-2 rounded-xl bg-muted px-3 py-2">
                    <Text className="text-xs font-extrabold text-primaryDeep">{d.membersOnly && !member ? "MEMBERS" : d.highlight}</Text>
                    <Text className="text-xs flex-1" numberOfLines={1}>
                      {d.title} · {d.schedule}
                    </Text>
                    {d.liveNow ? <View className="w-2 h-2 rounded-full bg-green" /> : null}
                  </View>
                ))}
              </View>
            ) : null}
            <View className="flex-row gap-2 p-3">
              <Button variant="outline" size="sm" className="flex-1" onPress={() => void openDirections(place)}>
                <Icon name="navigate-outline" size={15} color={colors.primaryDeep} />
                <Text>Directions</Text>
              </Button>
              {place.reservations || place.waitlist ? (
                <Button variant="outline" size="sm" className="flex-1" onPress={() => setSheet(place.reservations ? "reserve" : "waitlist")}>
                  <Icon name="calendar-outline" size={15} color={colors.primaryDeep} />
                  <Text>{place.reservations ? "Reserve" : "Waitlist"}</Text>
                </Button>
              ) : null}
              <Button size="sm" className="flex-1" onPress={() => (member ? nav.navigate("Place", { placeId: place.id }) : setSheet("join"))}>
                <Text>{member ? "View" : "Join"}</Text>
              </Button>
            </View>
          </Card>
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
          <SwitchRow title="Specials this week" value={specials} onValueChange={setSpecials} last />
        </View>
      </BottomSheet>

      {place ? (
        <>
          <JoinSheet placeId={place.id} visible={sheet === "join"} onClose={() => setSheet(null)} />
          <ReserveSheet placeId={place.id} visible={sheet === "reserve"} onClose={() => setSheet(null)} onBooked={(id) => nav.navigate("Booking", { bookingId: id })} />
          <WaitlistSheet placeId={place.id} visible={sheet === "waitlist"} onClose={() => setSheet(null)} />
        </>
      ) : null}
    </View>
  );
}
