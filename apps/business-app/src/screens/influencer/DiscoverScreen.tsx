import React, { useMemo, useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { Icon, type IconName } from "../../components/business/icons";
import { colors } from "@sparkr/ui";
import { mockCreatorAreas, type CreatorCampaign } from "@sparkr/shared";
import { Button, Card, Chips, EmptyState, FeatureCard, GUTTER, LinkButton, Screen, Section, SHADOW_ROOM, Text } from "../../components/business/kit";
import { Input } from "../../components/ui/input";
import { CampaignCard, daysUntil, eligibility, milesBetween } from "../../components/influencer/common";
import { activeFilterCount, DEFAULT_FILTERS, FiltersSheet, type DiscoverFilters } from "../../components/influencer/sheets";
import { netPay, useInfluencer } from "../../context/InfluencerContext";
import type { DiscoverScreenProps } from "../../navigation/influencerTypes";

// Discover (Feature 21): search and filters (location, category, compensation, platform,
// follower requirements, dates), featured campaigns businesses paid to pin at the top, AI
// recommendations ranked by the creator's title and how active each business is, then
// every open campaign. Only campaigns on platforms Sparkr verified for the influencer can be
// applied to; the rest say why.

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

  return (
    <Screen
      hub
      title="Discover"
      subtitle={
        filters.near || filters.radiusMi !== null
          ? `Campaigns ${filters.radiusMi !== null ? `within ${filters.radiusMi} mi of` : "near"} ${!filters.near ? "you" : filters.near.label === "Dropped pin" ? "your pin" : filters.near.label}`
          : `Campaigns near ${profile.city}, ${profile.region}`
      }
    >
      {/* First block on a hub floats over the band edge, like the sample's balance card. */}
      <View className="gap-4">
        <Card className="flex-row items-center gap-3 p-3">
          <View className="flex-1">
            <Input value={query} onChangeText={setQuery} placeholder="Search places, dishes, areas" className="pl-11 bg-muted border-transparent rounded-full" autoCorrect={false} returnKeyType="search" />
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

        <Chips
          options={[
            ["all", "All"],
            ["Restaurant", "Restaurants"],
            ["Cafe", "Cafés"],
            ["Bar", "Bars"],
            ["Nail salon", "Nail salons"],
            ["Spa", "Spas"],
          ]}
          value={filters.category}
          onChange={(category) => setFilters((f) => ({ ...f, category }))}
        />
      </View>

      {searching ? (
        <Section
          title="Results"
          count={results.length}
          action={
            <LinkButton
              label="Clear"
              onPress={() => {
                setQuery("");
                setFilters(DEFAULT_FILTERS);
              }}
            />
          }
        >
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
                <Button
                  variant="outline"
                  onPress={() => {
                    setQuery("");
                    setFilters(DEFAULT_FILTERS);
                  }}
                >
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

          <FeatureCard
            icon="ticket"
            tone="accent"
            title="Events to promote"
            description="Share a code for upcoming events and earn commission on every ticket sold."
            onPress={() => navigation.navigate("More", { screen: "Events", initial: false })}
            last
          />

          <Section title="All campaigns" count={results.length}>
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
