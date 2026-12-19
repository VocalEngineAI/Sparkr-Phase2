import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import type { EventKind, PlaceEvent } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Button, EmptyState, FieldGroup, GUTTER, Icon, PresetChoice, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
import { ProfileTabs } from "../../components/ProfileTabs";
import { EventPoster, EventRow } from "../../components/EventCards";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil, parseDay } from "../../lib/format";
import { distanceMi, EVENT_KIND } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Events & Tickets (docs/07): its own section, apart from deals. Browse what's coming up at
// Sparkr businesses (by type, date and area; nearest first within a day); My Tickets opens
// from the button beside the heading.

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
  const { events, placeOf } = useCustomer();
  const [kind, setKind] = useState<"all" | EventKind>("all");
  const [when, setWhen] = useState<When>("any");
  const [area, setArea] = useState<Area>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  // The pinned search: narrows Selling fast and Upcoming by name, venue, description or business.
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = (e: PlaceEvent) => !q || [e.title, e.venue, e.description, placeOf(e.placeId).name].some((f) => f?.toLowerCase().includes(q));

  const upcoming = events.filter((e) => daysUntil(e.date) >= 0);
  const list = useMemo(
    () =>
      upcoming
        .filter((e) => (kind === "all" || e.kind === kind) && inWindow(e.date, when) && (area === "all" || placeOf(e.placeId).city === area) && matches(e))
        .sort((a, b) => a.date.localeCompare(b.date) || distanceMi(placeOf(a.placeId)) - distanceMi(placeOf(b.placeId))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [upcoming, kind, when, area, placeOf, q]
  );
  const popular = [...upcoming].filter((e) => e.ticketsLeft > 0 && matches(e)).sort((a, b) => a.ticketsLeft / a.ticketsTotal - b.ticketsLeft / b.ticketsTotal).slice(0, 4);
  const nFilters = (when !== "any" ? 1 : 0) + (area !== "all" ? 1 : 0);
  const kinds = (Object.keys(EVENT_KIND) as EventKind[]).filter((k) => upcoming.some((e) => e.kind === k));

  // The pinned top row in place of an "Events" title: Discover's search pill, and My tickets beside it.
  const top = (
    <View className="flex-row items-center gap-2">
      <View className="flex-1 flex-row items-center bg-muted rounded-full pl-4 pr-1" style={{ height: 44 }}>
        <Icon name="search" size={18} color={colors.text} />
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Search events"
          placeholderTextColor={colors.text}
          className="flex-1 h-10 px-2.5 py-0 bg-transparent border-transparent text-base"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search events"
        />
        {query ? (
          <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full" onPress={() => setQuery("")} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={18} color={colors.textMuted} />
          </Button>
        ) : null}
      </View>
    </View>
  );

  return (
    <>
      <Screen flat hub sticky overlap={false} bandContent={top}>
        {popular.length ? (
          <Section title="Selling fast">
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 }}>
              {popular.map((e) => (
                <EventPoster key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} />
              ))}
            </ScrollView>
          </Section>
        ) : null}

        <Section
          title="Upcoming"
          action={
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full active:bg-muted" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
              <Icon name="options-outline" size={22} color={colors.primaryDeep} />
              {nFilters ? <View className="absolute top-1 right-1 w-2 h-2 rounded-full bg-coral" /> : null}
            </Button>
          }
        >
          {/* The business profile's underlined tab bar, run edge to edge. */}
          <View className="mb-4" style={{ marginHorizontal: -GUTTER }}>
            <ProfileTabs
              scroll
              tabs={[{ key: "all" as const, label: "All" }, ...kinds.map((k) => ({ key: k, label: EVENT_KIND[k].label }))]}
              value={kind}
              onChange={setKind}
            />
          </View>
          {list.length ? (
            list.map((e, i) => <EventRow key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} last={i === list.length - 1} />)
          ) : (
            <EmptyState icon="calendar-outline" title="No events match" detail={q ? `Nothing matches "${query.trim()}".` : "Try another date or area."} />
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
    </>
  );
}
