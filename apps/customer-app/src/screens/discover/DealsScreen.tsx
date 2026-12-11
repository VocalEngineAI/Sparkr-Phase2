import React, { useState } from "react";
import type { DealKind, PlaceDeal } from "@sparkr/shared";
import { Chips, EmptyState, Screen, Section, Segmented } from "@sparkr/ui/components/kit";
import { DealCard, DealSheet } from "../../components/DealCards";
import { useCustomer } from "../../context/CustomerContext";
import { DEAL_KIND, distanceMi } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Every happy hour and deal across Sparkr (Feature 7), nearest first: what's on now, this week,
// or all of them, by kind. Free to use at the counter; secret menus need a membership.

type When = "now" | "week" | "all";

export default function DealsScreen() {
  const nav = useAppNavigation();
  const { deals, placeOf } = useCustomer();
  const [when, setWhen] = useState<When>("now");
  const [kind, setKind] = useState<"all" | DealKind>("all");
  const [open, setOpen] = useState<PlaceDeal | null>(null);

  const list = deals
    .filter((d) => (when === "now" ? d.liveNow : when === "week" ? d.thisWeek : true) && (kind === "all" || d.kind === kind))
    .sort((a, b) => distanceMi(placeOf(a.placeId)) - distanceMi(placeOf(b.placeId)));

  return (
    <>
      <Screen
        bandContent={
          <Segmented
            onBand
            options={[
              ["now", "On now"],
              ["week", "This week"],
              ["all", "All"],
            ]}
            value={when}
            onChange={setWhen}
          />
        }
      >
        <Chips
          options={[["all", "All kinds"], ...(Object.keys(DEAL_KIND) as DealKind[]).map((k) => [k, DEAL_KIND[k].label] as const)]}
          value={kind}
          onChange={setKind}
        />
        {list.length ? (
          <Section title="Nearest first" count={list.length}>
            {list.map((d, i) => (
              <DealCard key={d.id} deal={d} onPress={() => setOpen(d)} last={i === list.length - 1} />
            ))}
          </Section>
        ) : (
          <EmptyState icon="pricetags-outline" title="No deals here right now" detail="Try This week or All." />
        )}
      </Screen>
      <DealSheet deal={open} onClose={() => setOpen(null)} onOpenPlace={(id) => nav.navigate("Place", { placeId: id })} />
    </>
  );
}
