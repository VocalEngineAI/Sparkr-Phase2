import React, { useRef, useState } from "react";
import { Pressable, Share, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import type { PlacePost } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, Button, Card, compact, Icon, money, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { HeartBurst } from "./HeartBurst";
import { ABS, Photo } from "./Photo";
import { PlaceMark } from "./PlaceCards";
import { placeLink } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// A business post (Feature 8): the business, the photo (a reel's cover, marked with a play
// badge), the caption, like / save / share (a Sparkr link, so whoever opens it signs up first)
// and, when the post links one, the voucher it sells. No comments: Sparkr has none.
// As a white card on a business page and in Saved; with `feed`, as an Instagram-style post in
// Reels → Posts: no card, the photo edge to edge, actions under it, likes and caption below,
// a hairline to the next post.

const DOUBLE_TAP_MS = 280;

type Props = {
  post: PlacePost;
  onOpenPlace: (placeId: string) => void;
  onOpenVoucher?: (voucherId: string) => void;
  /** Instagram-style, for the Posts feed. */
  feed?: boolean;
  /** Last in a feed: no hairline under it. */
  last?: boolean;
};

export function PostCard({ post, onOpenPlace, onOpenVoucher, feed, last }: Props) {
  const { placeOf, likedPosts, toggleLike, savedPosts, toggleSavePost, vouchersOnSale } = useCustomer();
  const toast = useToast();
  const place = placeOf(post.placeId);
  const liked = likedPosts.includes(post.id);
  const saved = savedPosts.includes(post.id);
  const voucher = post.voucherId ? vouchersOnSale.find((v) => v.id === post.voucherId) : undefined;
  const likes = compact(post.likes + (liked ? 1 : 0));

  // The heart pops when a like lands (not when it's taken back).
  const reduce = useReducedMotion();
  const pop = useSharedValue(1);
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const like = () => {
    // One clean pulse: up and back, no spring wobble.
    if (!liked && !reduce) pop.value = withSequence(withTiming(1.3, { duration: 110 }), withTiming(1, { duration: 150 }));
    toggleLike(post.id);
  };
  const save = () => {
    const on = toggleSavePost(post.id);
    toast.success(on ? "Post saved" : "Removed from saved");
  };
  // Double-tapping the photo likes it (never un-likes), with the big heart, as on Instagram.
  const [burst, setBurst] = useState(0);
  const lastTap = useRef(0);
  const onPhotoTap = () => {
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      lastTap.current = 0;
      if (!liked) like();
      setBurst((b) => b + 1);
      return;
    }
    lastTap.current = now;
  };
  const share = () => Share.share({ message: `${place.name}: ${post.caption} ${placeLink(place)}` });

  const photo = (
    <View>
      <Photo uri={post.image} style={{ width: "100%", aspectRatio: 1 }} />
      {post.kind === "video" ? (
        // A reel shows its cover here; it plays in the Reels tab.
        <View pointerEvents="none" className="absolute top-3 right-3 w-9 h-9 rounded-full bg-primaryDeep/90 items-center justify-center">
          <Icon name="play" size={18} color={colors.onPrimary} />
        </View>
      ) : null}
      {/* Raw Pressable on purpose: the whole photo is the double-tap surface, with no look of its own. */}
      <Pressable style={ABS} onPress={onPhotoTap} accessibilityLabel="Photo" accessibilityHint="Double-tap to like" />
      <HeartBurst burst={burst} />
    </View>
  );

  const voucherButton =
    voucher && onOpenVoucher ? (
      <Button variant="secondary" size="sm" className="self-start" onPress={() => onOpenVoucher(voucher.id)}>
        <Icon name="pricetag-outline" size={15} color={colors.primaryDeep} />
        <Text>
          {voucher.title} · {voucher.price ? money(voucher.price) : "Free"}
        </Text>
      </Button>
    ) : null;

  if (feed) {
    return (
      <View className={cn(!last && "border-b border-border pb-2 mb-2")}>
        <Button variant="ghost" className="h-auto flex-row justify-start items-center gap-2.5 px-4 py-2.5 rounded-none active:bg-muted" onPress={() => onOpenPlace(place.id)} accessibilityLabel={place.name}>
          <PlaceMark place={place} size={32} />
          <Text className="flex-1 font-bold text-sm" numberOfLines={1}>
            {place.name}
          </Text>
          {post.sponsored ? <Badge label="Sponsored" tone="accent" /> : null}
        </Button>
        {photo}
        <View className="flex-row items-center px-2 pt-1">
          <Button variant="ghost" size="sm" className="h-10 px-2 gap-1.5 active:bg-transparent active:opacity-70" onPress={like} accessibilityLabel={liked ? "Unlike" : "Like"} accessibilityState={{ selected: liked }}>
            <Animated.View style={heartStyle}>
              <Icon name={liked ? "heart" : "heart-outline"} size={24} color={liked ? colors.cherry : colors.text} />
            </Animated.View>
            <Text className="text-sm font-bold text-text">{likes}</Text>
          </Button>
          <Button variant="ghost" size="icon" className="w-10 h-10 active:bg-transparent active:opacity-70" onPress={share} accessibilityLabel="Share">
            <Icon name="paper-plane-outline" size={22} color={colors.text} />
          </Button>
          <View className="flex-1" />
          <Button variant="ghost" size="icon" className="w-10 h-10 active:bg-transparent active:opacity-70" onPress={save} accessibilityLabel={saved ? "Unsave" : "Save"}>
            <Icon name={saved ? "bookmark" : "bookmark-outline"} size={22} color={saved ? colors.primaryDeep : colors.text} />
          </Button>
        </View>
        <View className="px-4 gap-1">
          <Text className="text-sm leading-5">
            <Text className="text-sm font-bold">{place.name}</Text> {post.caption}
          </Text>
          {voucherButton ? <View className="pt-1">{voucherButton}</View> : null}
          <Text className="text-[11px] text-textMuted pt-0.5">{post.time}</Text>
        </View>
      </View>
    );
  }

  return (
    <Card className="p-0 overflow-hidden">
      <Button variant="ghost" className="h-auto flex-row justify-start items-center gap-3 p-3 rounded-none active:bg-muted" onPress={() => onOpenPlace(place.id)} accessibilityLabel={place.name}>
        <PlaceMark place={place} size={36} />
        <View className="flex-1">
          <Text className="font-bold text-sm" numberOfLines={1}>
            {place.name}
          </Text>
          <Text className="text-xs text-textMuted">{post.time}</Text>
        </View>
        {post.sponsored ? <Badge label="Sponsored" tone="accent" /> : null}
      </Button>
      {photo}
      <View className="px-4 pt-3">
        <Text className="text-sm leading-5">{post.caption}</Text>
      </View>
      {voucherButton ? <View className="px-4 pt-3">{voucherButton}</View> : null}
      <View className="flex-row items-center px-2 py-1.5">
        <Button variant="ghost" size="sm" onPress={like} accessibilityLabel={liked ? "Unlike" : "Like"} accessibilityState={{ selected: liked }}>
          <Animated.View style={heartStyle}>
            <Icon name={liked ? "heart" : "heart-outline"} size={20} color={liked ? colors.cherry : colors.text} />
          </Animated.View>
          <Text className="text-[13px] text-text">{likes}</Text>
        </Button>
        <Button variant="ghost" size="sm" onPress={save} accessibilityLabel={saved ? "Unsave" : "Save"}>
          <Icon name={saved ? "bookmark" : "bookmark-outline"} size={19} color={saved ? colors.primaryDeep : colors.text} />
        </Button>
        <View className="flex-1" />
        <Button variant="ghost" size="sm" onPress={share} accessibilityLabel="Share">
          <Icon name="share-outline" size={19} color={colors.text} />
        </Button>
      </View>
    </Card>
  );
}
