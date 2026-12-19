import React, { useState } from "react";
import { View } from "react-native";
import type { BusinessCategory, PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, Screen, Section, Text } from "@sparkr/ui/components/kit";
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
// joined (Feature 18). With no query it lists the category's businesses, nearest first. The
// field is the same pinned search pill as Events and Saved, with the category filter beside it.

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
  const foundDeals = q ? deals.filter((d) => !d.scratch && inFilter(placeOf(d.placeId).category) && has(q, d.title, d.offer, d.highlight, placeOf(d.placeId).name)) : [];
  const foundEvents = q ? events.filter((e) => daysUntil(e.date) >= 0 && inFilter(placeOf(e.placeId).category) && has(q, e.title, e.description, e.venue)) : [];
  const nothing = !foundPlaces.length && !foundDeals.length && !foundEvents.length;

  // The pinned search pill (as on Events), with the category filter beside it: the filter icon
  // carries a coral dot while a category is picked, as Events' and Near you's filter buttons do.
  const top = (
    <View className="flex-row items-center gap-2">
      <View className="flex-1 flex-row items-center bg-muted rounded-full pl-4 pr-1" style={{ height: 44 }}>
        <Icon name="search" size={18} color={colors.text} />
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Search places, dishes, deals"
          placeholderTextColor={colors.text}
          className="flex-1 h-10 px-2.5 py-0 bg-transparent border-transparent text-base"
          autoCorrect={false}
          autoFocus={!!params?.focus}
          returnKeyType="search"
          accessibilityLabel="Search places, dishes, deals"
        />
        {query ? (
          <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full" onPress={() => setQuery("")} accessibilityLabel="Clear search">
            <Icon name="close-circle" size={18} color={colors.textMuted} />
          </Button>
        ) : null}
      </View>
      <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full active:bg-muted" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
        <Icon name="options-outline" size={22} color={colors.primaryDeep} />
        {nFilters ? <View className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-coral" /> : null}
      </Button>
    </View>
  );

  return (
    <>
      <Screen flat sticky bandContent={top}>
        {nothing ? (
          <EmptyState icon="search-outline" title="No matches" detail={`Nothing on Sparkr matches "${query.trim()}" yet.`} />
        ) : null}

        {foundPlaces.length ? (
          <Section title={q ? "Places" : filter === "all" ? "All places" : CATEGORY[filter].plural}>
            {foundPlaces.map((p, i) => (
              <PlaceRow key={p.id} place={p} onPress={() => nav.navigate("Place", { placeId: p.id })} last={i === foundPlaces.length - 1} />
            ))}
          </Section>
        ) : null}

        {foundDeals.length ? (
          <Section title="Deals">
            {foundDeals.map((d, i) => (
              <DealCard key={d.id} deal={d} onPress={() => setDeal(d)} last={i === foundDeals.length - 1} />
            ))}
          </Section>
        ) : null}

        {foundEvents.length ? (
          <Section title="Events">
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
