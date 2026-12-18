import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import type { EventKind } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Button, EmptyState, FieldGroup, GUTTER, Icon, PresetChoice, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { NavCircles } from "../../components/CategoryNav";
import { ProfileTabs } from "../../components/ProfileTabs";
import { EventPoster, EventRow } from "../../components/EventCards";
import { TicketList } from "../../components/TicketList";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil, parseDay } from "../../lib/format";
import { distanceMi, EVENT_KIND } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// Events & Tickets (docs/07): its own section, apart from deals. Browse what's coming up at
// Sparkr businesses (by type, date and area; nearest first within a day) or open My Tickets.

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
  const params = useParams<"EventsHub">();
  const { events, placeOf } = useCustomer();
  const [tab, setTab] = useState<"browse" | "tickets">(params?.tab ?? "browse");
  const [kind, setKind] = useState<"all" | EventKind>("all");
  const [when, setWhen] = useState<When>("any");
  const [area, setArea] = useState<Area>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    if (params?.tab) setTab(params.tab);
  }, [params?.tab]);

  const upcoming = events.filter((e) => daysUntil(e.date) >= 0);
  const list = useMemo(
    () =>
      upcoming
        .filter((e) => (kind === "all" || e.kind === kind) && inWindow(e.date, when) && (area === "all" || placeOf(e.placeId).city === area))
        .sort((a, b) => a.date.localeCompare(b.date) || distanceMi(placeOf(a.placeId)) - distanceMi(placeOf(b.placeId))),
    [upcoming, kind, when, area, placeOf]
  );
  const popular = [...upcoming].filter((e) => e.ticketsLeft > 0).sort((a, b) => a.ticketsLeft / a.ticketsTotal - b.ticketsLeft / b.ticketsTotal).slice(0, 4);
  const nFilters = (when !== "any" ? 1 : 0) + (area !== "all" ? 1 : 0);
  const kinds = (Object.keys(EVENT_KIND) as EventKind[]).filter((k) => upcoming.some((e) => e.kind === k));

  return (
    <>
      {/* Laid out like Discover: the short brand band with just the title, then Browse and
          My tickets as the same round picture shortcuts as Discover's category row (they work
          as the page's two tabs here). */}
      <Screen hub title="Events" overlap={false}>
        <NavCircles
          selected={tab}
          items={[
            { key: "browse", label: "Browse", image: require("../../../assets/categories/browse-events.png"), onPress: () => setTab("browse") },
            { key: "tickets", label: "My tickets", image: require("../../../assets/categories/my-tickets.png"), onPress: () => setTab("tickets") },
          ]}
        />

        {tab === "tickets" ? (
          <TicketList onOpen={(id) => nav.navigate("Ticket", { ticketId: id })} />
        ) : (
          <>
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
                <View>
                  <Button variant={nFilters ? "default" : "secondary"} size="sm" className="h-8" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
                    <Icon name="options-outline" size={15} color={nFilters ? colors.onPrimary : colors.primaryDeep} />
                    <Text>Filters</Text>
                  </Button>
                </View>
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
                <EmptyState icon="calendar-outline" title="No events match" detail="Try another date or area." />
              )}
            </Section>
          </>
        )}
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
