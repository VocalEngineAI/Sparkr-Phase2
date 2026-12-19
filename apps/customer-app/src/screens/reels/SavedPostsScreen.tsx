import React, { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, GUTTER, Icon, Screen } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
import { Photo } from "../../components/Photo";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// Everything the customer has saved from Reels, photos and reels together, as one grid of
// square tiles (as Instagram's saved grid), most recently saved first; a reel's tile carries a
// small play glyph. A search pill pinned under the header narrows the grid by business name.
// Tapping a tile opens that one post on its own (PostScreen).

const COLS = 3;
const GAP = 2;

export default function SavedPostsScreen() {
  const nav = useAppNavigation();
  const { width } = useWindowDimensions();
  const { posts, savedPosts, placeOf } = useCustomer();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const saved = [...savedPosts]
    .reverse()
    .flatMap((id) => posts.filter((p) => p.id === id))
    .filter((p) => !q || placeOf(p.placeId).name.toLowerCase().includes(q));
  const tile = (width - GAP * (COLS - 1)) / COLS;

  const search = (
    <View className="flex-row items-center bg-muted rounded-full pl-4 pr-1" style={{ height: 44 }}>
      <Icon name="search" size={18} color={colors.text} />
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Search by business"
        className="flex-1 h-10 px-2.5 py-0 bg-transparent border-transparent text-base"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search saved posts by business"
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
      {saved.length ? (
        <View className="flex-row flex-wrap" style={{ marginHorizontal: -GUTTER, gap: GAP }}>
          {saved.map((p) => (
            <Button
              key={p.id}
              variant="ghost"
              className="h-auto p-0 rounded-none bg-transparent active:bg-transparent active:opacity-85"
              style={{ width: tile, height: tile }}
              onPress={() => nav.navigate("Post", { postId: p.id })}
              accessibilityLabel={`${placeOf(p.placeId).name}: ${p.caption}`}
            >
              <Photo uri={p.image} style={{ width: tile, height: tile }} />
              {p.kind === "video" ? (
                // A reel: play glyph on a brand-blue square, top right.
                <View pointerEvents="none" className="absolute top-1.5 right-1.5 w-5 h-5 rounded bg-primaryDeep/90 items-center justify-center">
                  <Icon name="play" size={11} color={colors.onPrimary} />
                </View>
              ) : null}
            </Button>
          ))}
        </View>
      ) : q ? (
        <EmptyState icon="search-outline" title="No saved posts match" detail={`Nothing saved from a business called "${query.trim()}".`} />
      ) : (
        <EmptyState icon="bookmark-outline" title="Nothing saved yet" detail="Tap the bookmark on a post or reel to keep it here." />
      )}
    </Screen>
  );
}
