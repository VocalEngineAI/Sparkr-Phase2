import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import type { EventKind } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Button, EmptyState, FieldGroup, GUTTER, Icon, JumpChips, PresetChoice, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { EventPoster, EventRow } from "../../components/EventCards";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil, parseDay } from "../../lib/format";
import { AREAS, distanceMi, EVENT_KIND } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Events & Tickets (docs/07): its own section, apart from deals. Browse what's coming up at
// Sparkr businesses: Crowd's favorites first, then Coming up next by kind (the pills), date and
// area (the
// filter sheet), nearest first within a day. No search here: events are searched from
// Discover's search along with places and deals. The customer's own tickets are under
// Activity → My Tickets. In place of a plain "Events" title, the band shows where the
// customer is browsing from (the same mocked location Settings calls "Home area"), tappable
// to switch neighbourhoods.

type When = "any" | "week" | "weekend" | "month";
type Area = "all" | "New York" | "Brooklyn" | "Queens";

function inWindow(iso: string, when: When) {
  const n = daysUntil(iso);
  if (n < 0) return false;
  if (when === "week") return n <= 7;
  if (when === "month") return n <= 31;
  if (when === "weekend") {
    const d = parseDay(iso).getDay();
    return n <= 7 && (d === 5 || d === 6 || d === 0);
  }
  return true;
}

export default function EventsScreen() {
  const nav = useAppNavigation();
  const { events, placeOf, area: here, chooseArea } = useCustomer();
  const [kind, setKind] = useState<"all" | EventKind>("all");
  const [when, setWhen] = useState<When>("any");
  const [area, setArea] = useState<Area>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);

  const upcoming = events.filter((e) => daysUntil(e.date) >= 0);
  const list = useMemo(
    () =>
      upcoming
        .filter((e) => (kind === "all" || e.kind === kind) && inWindow(e.date, when) && (area === "all" || placeOf(e.placeId).city === area))
        .sort((a, b) => a.date.localeCompare(b.date) || distanceMi(placeOf(a.placeId)) - distanceMi(placeOf(b.placeId))),
    [upcoming, kind, when, area, placeOf]
  );
  // Matches EventPoster's own flame badge: only genuinely close to selling out, not just "popular".
  const popular = [...upcoming].filter((e) => e.ticketsLeft > 0 && e.ticketsLeft < 20).sort((a, b) => a.ticketsLeft - b.ticketsLeft).slice(0, 4);
  const nFilters = (when !== "any" ? 1 : 0) + (area !== "all" ? 1 : 0);
  const kinds = (Object.keys(EVENT_KIND) as EventKind[]).filter((k) => upcoming.some((e) => e.kind === k));

  // In place of a "Events" title: where the customer is browsing from (tappable to switch),
  // with the filter button on the same row instead of beside "Upcoming".
  const locationHeader = (
    <View className="flex-row items-center mt-2">
      <Button
        variant="ghost"
        className="h-auto shrink px-0 py-1 flex-row items-center justify-start gap-1 active:bg-transparent active:opacity-80"
        onPress={() => setLocationOpen(true)}
        accessibilityLabel={`Browsing from ${here.label}. Change location`}
      >
        <Icon name="location" size={19} color={colors.primaryDeep} />
        <Text className="text-[15px] leading-[20px] font-bold shrink" numberOfLines={1}>
          {here.label}
        </Text>
        <Icon name="chevron-down" size={15} color={colors.textMuted} />
      </Button>
      <View className="flex-1" />
      <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full active:bg-muted" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
        <Icon name="options-outline" size={24} color={colors.primaryDeep} />
        {nFilters ? <View className="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral" /> : null}
      </Button>
    </View>
  );

  return (
    <>
      {/* The same flat page as Activity and Me: the pinned top, then the sections. */}
      <Screen flat hub sticky bandContent={locationHeader} overlap={false}>
        {popular.length ? (
          <Section title="Crowd's favorites" tight>
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 }}>
              {popular.map((e) => (
                <EventPoster key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} />
              ))}
            </ScrollView>
          </Section>
        ) : null}

        <Section title="Coming up next">
          {/* The kinds as the jump-link pills (solid brand blue for the picked one), not tabs. */}
          <View className="mb-3">
            <JumpChips
              muted
              links={[{ key: "all", label: "All" }, ...kinds.map((k) => ({ key: k, label: EVENT_KIND[k].label }))]}
              active={kind}
              onPress={(k) => setKind(k as "all" | EventKind)}
            />
          </View>
          {list.length ? (
            list.map((e, i) => <EventRow key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} last={i === list.length - 1} />)
          ) : (
            <EmptyState icon="calendar-outline" title="No events match" detail="Try another date or area." />
          )}
        </Section>
      </Screen>

      <BottomSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter events"
        footer={
          <>
            <Button
              variant="outline"
              onPress={() => {
                setWhen("any");
                setArea("all");
              }}
            >
              <Text>Clear</Text>
            </Button>
            <Button onPress={() => setFiltersOpen(false)}>
              <Text>Show {list.length}</Text>
            </Button>
          </>
        }
      >
        <View className="gap-6 pb-2">
          <FieldGroup label="When">
            <PresetChoice
              options={[
                ["any", "Any date"],
                ["week", "This week"],
                ["weekend", "This weekend"],
                ["month", "This month"],
              ]}
              value={when}
              onChange={setWhen}
            />
          </FieldGroup>
          <FieldGroup label="Where">
            <PresetChoice
              options={[
                ["all", "All of NYC"],
                ["New York", "Manhattan"],
                ["Brooklyn", "Brooklyn"],
                ["Queens", "Queens"],
              ]}
              value={area}
              onChange={setArea}
            />
          </FieldGroup>
        </View>
      </BottomSheet>

      <PickerSheet
        visible={locationOpen}
        onClose={() => setLocationOpen(false)}
        title="Browsing from"
        options={AREAS.map((a) => ({ key: a.key, label: a.label }))}
        value={here.key}
        onSelect={(k) => {
          chooseArea(k);
          setLocationOpen(false);
        }}
      />
    </>
  );
}
