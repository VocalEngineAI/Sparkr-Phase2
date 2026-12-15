import React, { useState } from "react";
import { View } from "react-native";
import type { BusinessCategory, PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, Card, EmptyState, Icon, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { DealCard, DealSheet } from "../../components/DealCards";
import { EventRow } from "../../components/EventCards";
import { PlaceRow } from "../../components/PlaceCards";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { CATEGORY, distanceMi } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// Search every Sparkr business, deal and event, including businesses the customer hasn't
// joined (Feature 18). With no query it lists the category's businesses, nearest first.

type Filter = "all" | BusinessCategory;

const has = (q: string, ...fields: (string | undefined)[]) => fields.some((f) => f?.toLowerCase().includes(q));

export default function SearchScreen() {
  const nav = useAppNavigation();
  const params = useParams<"Search">();
  const { places, deals, events, placeOf } = useCustomer();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>(params?.category ?? "all");
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const nFilters = filter === "all" ? 0 : 1;

  const q = query.trim().toLowerCase();
  const inFilter = (category: BusinessCategory) => filter === "all" || category === filter;
  const foundPlaces = places
    .filter((p) => inFilter(p.category) && (!q || has(q, p.name, p.tagline, p.neighborhood, p.city, ...p.menu.flatMap((s) => s.items.map((i) => i.name)))))
    .sort((a, b) => distanceMi(a) - distanceMi(b));
  const foundDeals = q ? deals.filter((d) => inFilter(placeOf(d.placeId).category) && has(q, d.title, d.offer, d.highlight, placeOf(d.placeId).name)) : [];
  const foundEvents = q ? events.filter((e) => daysUntil(e.date) >= 0 && inFilter(placeOf(e.placeId).category) && has(q, e.title, e.description, e.venue)) : [];
  const nothing = !foundPlaces.length && !foundDeals.length && !foundEvents.length;

  return (
    <>
      <Screen
        overlap={false}
        hero={
          <Card className="flex-row items-center gap-3 p-3">
            <View className="flex-1">
              <Input
                value={query}
                onChangeText={setQuery}
                placeholder="Search places, dishes, deals"
                className="pl-11 bg-muted border-transparent rounded-full"
                autoCorrect={false}
                autoFocus={!!params?.focus}
                returnKeyType="search"
              />
              <View className="absolute left-4 top-0 bottom-0 justify-center" pointerEvents="none">
                <Icon name="search" size={18} color={colors.textMuted} />
              </View>
            </View>
            <View>
              <Button variant={nFilters ? "default" : "secondary"} size="icon" className="rounded-full w-12 h-12" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
                <Icon name="options-outline" size={20} color={nFilters ? colors.onPrimary : colors.primaryDeep} />
              </Button>
              {nFilters ? (
                <View pointerEvents="none" className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-surface">
                  <Text className="text-[10px] font-bold text-white">{nFilters}</Text>
                </View>
              ) : null}
            </View>
          </Card>
        }
      >
        {nothing ? (
          <EmptyState icon="search-outline" title="No matches" detail={`Nothing on Sparkr matches "${query.trim()}" yet.`} />
        ) : null}

        {foundPlaces.length ? (
          <Section title={q ? "Places" : filter === "all" ? "All places" : CATEGORY[filter].plural} count={foundPlaces.length}>
            {foundPlaces.map((p, i) => (
              <PlaceRow key={p.id} place={p} onPress={() => nav.navigate("Place", { placeId: p.id })} last={i === foundPlaces.length - 1} />
            ))}
          </Section>
        ) : null}

        {foundDeals.length ? (
          <Section title="Deals" count={foundDeals.length}>
            {foundDeals.map((d, i) => (
              <DealCard key={d.id} deal={d} onPress={() => setDeal(d)} last={i === foundDeals.length - 1} />
            ))}
          </Section>
        ) : null}

        {foundEvents.length ? (
          <Section title="Events" count={foundEvents.length}>
            {foundEvents.map((e, i) => (
              <EventRow key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} last={i === foundEvents.length - 1} />
            ))}
          </Section>
        ) : null}

        {!q ? <Text className="text-xs text-textMuted text-center">Every Sparkr business, including ones you haven't joined.</Text> : null}
      </Screen>
      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={(id) => nav.navigate("Place", { placeId: id })} />
      <PickerSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Category"
        options={[
          { key: "all", label: "All" },
          ...(["restaurant", "nail_salon", "spa"] as const).map((c) => ({ key: c, label: CATEGORY[c].plural })),
        ]}
        value={filter}
        onSelect={(k) => {
          setFilter(k as Filter);
          setFiltersOpen(false);
        }}
      />
    </>
  );
}
