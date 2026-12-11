import React, { useState } from "react";
import { View } from "react-native";
import type { BusinessCategory, PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Card, Chips, EmptyState, Icon, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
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
        hero={
          <Card className="p-3">
            <View>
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
          </Card>
        }
      >
        <Chips
          options={[
            ["all", "All"],
            ...(["restaurant", "nail_salon", "spa"] as const).map((c) => [c, CATEGORY[c].plural] as const),
          ]}
          value={filter}
          onChange={setFilter}
        />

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
    </>
  );
}
