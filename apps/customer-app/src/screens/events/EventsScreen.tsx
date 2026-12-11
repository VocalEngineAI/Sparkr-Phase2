import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import type { EventKind } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Button, Chips, EmptyState, FieldGroup, GUTTER, HubStats, Icon, PresetChoice, Screen, Section, Segmented, Text } from "@sparkr/ui/components/kit";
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
  const { events, placeOf, tickets, eventOf } = useCustomer();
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
  const myUpcoming = tickets.filter((t) => t.status === "valid" && (eventOf(t.eventId) ? daysUntil(eventOf(t.eventId)!.date) >= 0 : false));
  const nFilters = (when !== "any" ? 1 : 0) + (area !== "all" ? 1 : 0);
  const kinds = (Object.keys(EVENT_KIND) as EventKind[]).filter((k) => upcoming.some((e) => e.kind === k));

  return (
    <>
      <Screen
        hub
        title="Events"
        hero={
          <HubStats
            items={[
              { label: "Coming up", value: String(upcoming.length), icon: "calendar", tone: "primary" },
              { label: "This week", value: String(upcoming.filter((e) => daysUntil(e.date) <= 7).length), icon: "flash", tone: "warning" },
              { label: "My tickets", value: String(myUpcoming.reduce((n, t) => n + t.qty, 0)), icon: "ticket", tone: "accent" },
            ]}
          />
        }
      >
        <Segmented
          options={[
            ["browse", "Browse"],
            ["tickets", "My tickets"],
          ]}
          value={tab}
          onChange={setTab}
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
              count={list.length}
              action={
                <View>
                  <Button variant={nFilters ? "default" : "secondary"} size="sm" className="h-8" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
                    <Icon name="options-outline" size={15} color={nFilters ? colors.onPrimary : colors.primaryDeep} />
                    <Text>{nFilters ? `Filters · ${nFilters}` : "Filters"}</Text>
                  </Button>
                </View>
              }
            >
              <View className="mb-4">
                <Chips options={[["all", "All"], ...kinds.map((k) => [k, EVENT_KIND[k].label] as const)]} value={kind} onChange={setKind} />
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
