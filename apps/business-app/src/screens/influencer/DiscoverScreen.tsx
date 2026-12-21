import React, { useMemo, useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { Icon } from "@sparkr/ui/components/icons";
import { colors } from "@sparkr/ui";
import { mockCreatorAreas, type CreatorCampaign, type CreatorCategory } from "@sparkr/shared";
import { Button, EmptyState, GUTTER, JumpChips, LinkButton, Screen, Section, SHADOW_ROOM, Text } from "@sparkr/ui/components/kit";
import { CampaignCard, daysUntil, eligibility, milesBetween, SearchPill } from "../../components/influencer/common";
import { activeFilterCount, DEFAULT_FILTERS, FiltersSheet, type DiscoverFilters } from "../../components/influencer/sheets";
import { netPay, useInfluencer } from "../../context/InfluencerContext";
import type { DiscoverScreenProps } from "../../navigation/influencerTypes";

// Discover (Feature 21), laid out like the customer app's Discover: the search pill and the
// filters button pinned at the top, the category pills under them, then featured campaigns
// businesses paid to pin at the top, AI recommendations ranked by the creator's title and how
// active each business is, and every open campaign. Only campaigns on platforms Sparkr
// verified for the influencer can be applied to; the rest say why.

const CATEGORIES: { key: "all" | CreatorCategory; label: string }[] = [
  { key: "all", label: "All" },
  { key: "Restaurant", label: "Restaurants" },
  { key: "Cafe", label: "Cafés" },
  { key: "Bar", label: "Bars" },
  { key: "Nail salon", label: "Nail salons" },
  { key: "Spa", label: "Spas" },
];

export default function DiscoverScreen({ navigation }: DiscoverScreenProps<"DiscoverHub">) {
  const { profile, campaigns, toggleSave } = useInfluencer();
  // Featured cards fill the row but leave the next one peeking, so the carousel reads as one.
  const featuredWidth = Math.min(useWindowDimensions().width - GUTTER * 2 - 28, 360);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<DiscoverFilters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const open = campaigns.filter((c) => !c.stage);
  const nFilters = activeFilterCount(filters);
  // Distances are measured from the filter's search centre, or the creator's own location.
  const place = filters.near ?? profile.home;
  const dist = (c: CreatorCampaign) => milesBetween(place.location, c.location);
  const searching = !!query.trim() || nFilters > 0;
  const nearLabel =
    filters.near || filters.radiusMi !== null
      ? `${filters.radiusMi !== null ? `Within ${filters.radiusMi} mi of` : "Near"} ${!filters.near ? "you" : filters.near.label === "Dropped pin" ? "your pin" : filters.near.label}`
      : `Near ${profile.city}, ${profile.region}`;

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = open.filter((c) => {
      if (q && ![c.business, c.title, c.neighborhood, c.category, c.description].some((s) => s.toLowerCase().includes(q))) return false;
      if (filters.category !== "all" && c.category !== filters.category) return false;
      if (filters.pay !== "any" && c.type !== filters.pay) return false;
      if (filters.platform !== "any" && !c.platforms.includes(filters.platform)) return false;
      if (filters.radiusMi !== null && dist(c) > filters.radiusMi) return false;
      if (filters.eligibleOnly && !eligibility(c, profile).ok) return false;
      if (filters.endingSoon && daysUntil(c.endsIso) > 30) return false;
      return true;
    });
    const by: Record<DiscoverFilters["sort"], (a: CreatorCampaign, b: CreatorCampaign) => number> = {
      match: (a, b) => Number(!!b.featured) - Number(!!a.featured) || b.match - a.match,
      pay: (a, b) => netPay(b) + b.credit - (netPay(a) + a.credit),
      distance: (a, b) => dist(a) - dist(b),
      ending: (a, b) => a.endsIso.localeCompare(b.endsIso),
    };
    return list.sort(by[filters.sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query, filters, profile]);

  const featured = open.filter((c) => c.featured);
  const recommended = open
    .filter((c) => !c.featured && eligibility(c, profile).ok)
    .sort((a, b) => b.match - a.match)
    .slice(0, 3);
  const detail = (c: CreatorCampaign) => navigation.navigate("CampaignDetail", { campaignId: c.id });
  const clear = () => {
    setQuery("");
    setFilters(DEFAULT_FILTERS);
  };

  // Pinned above the scroll: the search pill and the filters button, as on the customer Discover.
  const bar = (
    <View className="flex-row items-center gap-2 pt-1 pb-1">
      <SearchPill className="flex-1" value={query} onChangeText={setQuery} placeholder="Search places, dishes, areas" />
      <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full active:bg-muted" onPress={() => setFiltersOpen(true)} accessibilityLabel={`Filters${nFilters ? `, ${nFilters} on` : ""}`}>
        <Icon name="options-outline" size={26} color={colors.text} />
        {nFilters ? <View pointerEvents="none" className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-coral border-2 border-background" /> : null}
      </Button>
    </View>
  );

  return (
    <Screen hub sticky overlap={false} bandContent={bar}>
      <JumpChips muted links={CATEGORIES} active={filters.category} onPress={(k) => setFilters((f) => ({ ...f, category: k as DiscoverFilters["category"] }))} />

      {searching ? (
        <Section title="Results" count={results.length} subtitle={nearLabel} action={<LinkButton label="Clear" onPress={clear} />}>
          {results.length ? (
            <View className="gap-3">
              {results.map((c) => (
                <CampaignCard key={c.id} c={c} distanceMi={dist(c)} onPress={() => detail(c)} onToggleSave={() => toggleSave(c.id)} />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="search-outline"
              title="No campaigns match"
              detail="Try a wider distance or fewer filters."
              action={
                <Button variant="outline" onPress={clear}>
                  <Text>Clear search & filters</Text>
                </Button>
              }
            />
          )}
        </Section>
      ) : (
        <>
          {featured.length ? (
            <Section title="Featured">
              <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" style={{ marginBottom: -SHADOW_ROOM }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 12, paddingBottom: SHADOW_ROOM }}>
                {featured.map((c) => (
                  <View key={c.id} style={{ width: featuredWidth }}>
                    <CampaignCard c={c} hideLocation onPress={() => detail(c)} onToggleSave={() => toggleSave(c.id)} />
                  </View>
                ))}
              </ScrollView>
            </Section>
          ) : null}

          <Section title="Recommended for you">
            <View className="gap-3">
              {recommended.map((c) => (
                <CampaignCard key={c.id} c={c} hideLocation onPress={() => detail(c)} onToggleSave={() => toggleSave(c.id)} />
              ))}
            </View>
          </Section>

          <Section title="All campaigns" count={results.length} subtitle={nearLabel}>
            <View className="gap-3">
              {results.map((c) => (
                <CampaignCard key={c.id} c={c} distanceMi={dist(c)} onPress={() => detail(c)} onToggleSave={() => toggleSave(c.id)} />
              ))}
            </View>
          </Section>
        </>
      )}

      <FiltersSheet
        visible={filtersOpen}
        value={filters}
        region={`${profile.city}, ${profile.region}`}
        home={profile.home}
        areas={mockCreatorAreas}
        campaigns={open}
        onClose={() => setFiltersOpen(false)}
        onApply={(f) => {
          setFilters(f);
          setFiltersOpen(false);
        }}
      />
    </Screen>
  );
}
