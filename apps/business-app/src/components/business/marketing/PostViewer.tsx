import React, { useEffect, useState } from "react";
import { FlatList, Modal, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BusinessPost } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, GUTTER, Text } from "@sparkr/ui/components/kit";
import { PostCard } from "./PostCard";
import { Icon } from "@sparkr/ui/components/icons";

// Opened from a thumbnail in the Posts grid: the tapped post as a full feed card, and a swipe
// left or right moves to the neighbouring posts, so the grid stays short and a post is still
// one tap away. Sheets that act on the open post (the ⋯ menu, Sponsor) are passed as children
// so they stack inside this modal — iOS shows only one modal tree at a time.

export function PostViewer({
  posts,
  startIndex,
  visible,
  onClose,
  onMenu,
  onShare,
  children,
}: {
  posts: BusinessPost[];
  startIndex: number;
  visible: boolean;
  onClose: () => void;
  onMenu: (p: BusinessPost) => void;
  onShare: (p: BusinessPost) => void;
  children?: React.ReactNode;
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(startIndex);

  useEffect(() => {
    if (visible) setIndex(startIndex);
  }, [visible, startIndex]);

  const current = posts[index];

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Header: close, title, position */}
        <View className="flex-row items-center" style={{ paddingTop: insets.top + 6, paddingHorizontal: 8, paddingBottom: 6 }}>
          <Button variant="ghost" size="icon" onPress={onClose} accessibilityLabel="Back to posts">
            <Icon name="chevron-down" size={26} color={colors.text} />
          </Button>
          <View className="flex-1 items-center">
            <Text className="text-xs text-textMuted font-semibold uppercase tracking-wide">Posts</Text>
            <Text className="text-[15px] font-bold">{current?.time ?? ""}</Text>
          </View>
          <View className="w-11 items-end pr-2">
            <Text className="text-xs text-textMuted font-semibold">
              {Math.min(index + 1, posts.length)} / {posts.length}
            </Text>
          </View>
        </View>

        {/* Only mounted while open so `initialScrollIndex` lands on the tapped post each time. */}
        {visible && posts.length ? (
          <FlatList
            overScrollMode="never"
            alwaysBounceHorizontal={false}
            key={`${startIndex}-${width}`}
            data={posts}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(p) => p.id}
            initialScrollIndex={Math.min(startIndex, posts.length - 1)}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={(e) => {
              const i = Math.round(e.nativeEvent.contentOffset.x / width);
              if (i !== index) setIndex(i);
            }}
            renderItem={({ item, index: i }) => (
              <ScrollView
                overScrollMode="never"
                style={{ width }}
                contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: insets.bottom + 32 }}
                showsVerticalScrollIndicator={false}
              >
                <PostCard p={item} index={i} onMenu={() => onMenu(item)} onShare={() => onShare(item)} />
              </ScrollView>
            )}
          />
        ) : null}

        {children}
      </View>
    </Modal>
  );
}
