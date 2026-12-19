import React, { useState } from "react";
import { Alert, View } from "react-native";
import type { Memory } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, Screen, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { Input } from "@sparkr/ui/components/ui/input";
import { MemoryGrid } from "../../components/Memories";
import { Photo } from "../../components/Photo";
import { PhotoViewer } from "../../components/PhotoViewer";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Every photo the customer has added to a Memories wall, grouped by business: the business's
// logo and name (in ink) head each group (tap for the business's page), its photos three to a
// row under it (bare, the date in small type under each), newest group first. A tap opens the
// photo big in the viewer, as on Activity.
// The pinned search pill (the same one Events and Saved use) narrows the groups by business.
// Any photo can be removed from its ✕.

export default function MyMemoriesScreen() {
  const nav = useAppNavigation();
  const { memories, placeOf, removeMemory } = useCustomer();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  /** The photo open big in the viewer. */
  const [viewing, setViewing] = useState<Memory | null>(null);
  const mine = memories.filter((m) => m.mine);

  // One group per business, in the order the photos appear (newest first), narrowed by the search.
  const groups = mine
    .reduce<{ placeId: string; items: Memory[] }[]>((acc, m) => {
      const g = acc.find((x) => x.placeId === m.placeId);
      if (g) g.items.push(m);
      else acc.push({ placeId: m.placeId, items: [m] });
      return acc;
    }, [])
    .filter((g) => !q || placeOf(g.placeId).name.toLowerCase().includes(q));

  const remove = (m: Memory) =>
    Alert.alert("Remove this photo?", `It comes off ${placeOf(m.placeId).name}'s wall.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          removeMemory(m.id);
          setViewing((v) => (v?.id === m.id ? null : v));
          toast.info("Photo removed");
        },
      },
    ]);

  const search = (
    <View className="flex-row items-center bg-muted rounded-full pl-4 pr-1" style={{ height: 44 }}>
      <Icon name="search" size={18} color={colors.text} />
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search by business"
        placeholderTextColor={colors.text}
        className="flex-1 h-10 px-2.5 py-0 bg-transparent border-transparent text-base"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search your photos by business"
      />
      {query ? (
        <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full" onPress={() => setQuery("")} accessibilityLabel="Clear search">
          <Icon name="close-circle" size={18} color={colors.textMuted} />
        </Button>
      ) : null}
    </View>
  );

  return (
    <Screen flat sticky bandContent={search}>
      {groups.length ? (
        // No page heading: the business logos and names are the headings.
        <View className="gap-6">
          {groups.map(({ placeId, items }) => {
            const place = placeOf(placeId);
            return (
              <View key={placeId}>
                {/* The business's round logo and its name head the group; the row is the way to its page. */}
                <Button
                  variant="ghost"
                  className="h-auto self-start px-0 py-0 mb-2.5 flex-row items-center gap-2.5 active:bg-transparent active:opacity-70"
                  onPress={() => nav.navigate("Place", { placeId })}
                  accessibilityLabel={place.name}
                  accessibilityHint="Opens the business"
                >
                  <Photo uri={place.logo} icon={CATEGORY[place.category].icon} style={{ width: 32, height: 32, borderRadius: 16 }} />
                  <Text className="text-[15px] font-bold text-text" numberOfLines={1}>
                    {place.name}
                  </Text>
                </Button>
                <MemoryGrid memories={items} dateBelow onRemove={remove} onOpen={setViewing} />
              </View>
            );
          })}
        </View>
      ) : q ? (
        <EmptyState icon="search-outline" title="No photos match" detail={`Nothing you've added at a business called "${query.trim()}".`} />
      ) : (
        <EmptyState icon="images-outline" title="No photos yet" detail="Add a photo on any business's Memories wall after a visit." />
      )}

      {/* A tapped photo, big, with where and when and Remove, as on Activity. */}
      <PhotoViewer
        uri={viewing?.uri}
        caption={viewing ? placeOf(viewing.placeId).name : undefined}
        detail={viewing?.date}
        onClose={() => setViewing(null)}
        onRemove={viewing ? () => remove(viewing) : undefined}
      />
    </Screen>
  );
}
