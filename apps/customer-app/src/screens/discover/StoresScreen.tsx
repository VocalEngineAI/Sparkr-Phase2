import React, { useLayoutEffect } from "react";
import type { BusinessCategory } from "@sparkr/shared";
import { EmptyState, Screen, Section } from "@sparkr/ui/components/kit";
import { PlaceRow } from "../../components/PlaceCards";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// The store list behind Discover's category row. With no category (All Stores) it lists every
// Sparkr business, a section per category; with one (Restaurants, Salons) only that
// category. Nearest first throughout; a tap opens the business.

/** Header titles; Salons is the nail-salon category. */
const TITLE: Record<BusinessCategory, string> = { restaurant: "Restaurants", nail_salon: "Salons", spa: "Spas" };

export default function StoresScreen() {
  const nav = useAppNavigation();
  const category = useParams<"Stores">()?.category;
  const { places } = useCustomer();

  useLayoutEffect(() => {
    nav.setOptions({ title: category ? TITLE[category] : "All Stores" });
  }, [nav, category]);

  const sorted = [...places].sort((a, b) => distanceMi(a) - distanceMi(b));
  const groups = (category ? [category] : (Object.keys(CATEGORY) as BusinessCategory[]))
    .map((c) => ({ c, list: sorted.filter((p) => p.category === c) }))
    .filter((g) => g.list.length);
  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });

  return (
    <Screen flat>
      {groups.length ? (
        groups.map(({ c, list }) => (
          <Section key={c} title={category ? "Nearest first" : CATEGORY[c].plural}>
            {list.map((p, i) => (
              <PlaceRow key={p.id} place={p} brief onPress={() => openPlace(p.id)} last={i === list.length - 1} />
            ))}
          </Section>
        ))
      ) : (
        <EmptyState icon="storefront-outline" title="No businesses here yet" />
      )}
    </Screen>
  );
}
