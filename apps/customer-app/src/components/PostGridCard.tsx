import React from "react";
import { Pressable, View } from "react-native";
import type { PlacePost } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, compact, Icon, money, Text } from "@sparkr/ui/components/kit";
import { Photo } from "./Photo";
import { useCustomer } from "../context/CustomerContext";

// One tile in the Posts discover grid (two columns, Pinterest-style): the photo in a 3:4
// portrait frame (a sponsored tile marks its lower-right corner), then like / repost counts,
// the business + caption, its voucher if it sells one, and the timestamp — all outside the
// frame, so only the photo itself holds the 3:4 ratio.

export function PostGridCard({
  post,
  width,
  onPress,
  onOpenPlace,
  onOpenVoucher,
}: {
  post: PlacePost;
  width: number;
  onPress: (postId: string) => void;
  onOpenPlace: (placeId: string) => void;
  onOpenVoucher: (voucherId: string) => void;
}) {
  const { placeOf, likedPosts, toggleLike, vouchersOnSale } = useCustomer();
  const place = placeOf(post.placeId);
  const liked = likedPosts.includes(post.id);
  const likes = compact(post.likes + (liked ? 1 : 0));
  const voucher = post.voucherId ? vouchersOnSale.find((v) => v.id === post.voucherId) : undefined;

  return (
    <View style={{ width }}>
      <Pressable onPress={() => onPress(post.id)} accessibilityLabel={`${place.name}: ${post.caption}`}>
        <Photo uri={post.image} style={{ width: "100%", aspectRatio: 3 / 4, borderRadius: 14 }} />
        {post.kind === "video" ? (
          <View pointerEvents="none" className="absolute top-2 right-2 w-7 h-7 rounded-full bg-primaryDeep/90 items-center justify-center">
            <Icon name="play" size={14} color={colors.onPrimary} />
          </View>
        ) : null}
        {post.sponsored ? (
          <View pointerEvents="none" className="absolute bottom-2 right-2 rounded bg-black/55 px-1.5 py-0.5">
            <Text className="text-[10px] font-bold text-white">Sponsored</Text>
          </View>
        ) : null}
      </Pressable>

      <View className="flex-row items-center gap-3 pt-1.5">
        <Button variant="ghost" className="h-auto px-0 py-0 gap-1 active:bg-transparent active:opacity-70" onPress={() => toggleLike(post.id)} accessibilityLabel={liked ? "Unlike" : "Like"} accessibilityState={{ selected: liked }}>
          <Icon name={liked ? "heart" : "heart-outline"} size={16} color={liked ? colors.cherry : colors.text} />
          <Text className="text-xs font-bold text-text">{likes}</Text>
        </Button>
        <View className="flex-row items-center gap-1">
          <Icon name="repeat-outline" size={16} color={colors.text} />
          <Text className="text-xs font-bold text-text">{compact(post.reposts)}</Text>
        </View>
      </View>

      <Pressable onPress={() => onOpenPlace(place.id)} accessibilityLabel={place.name}>
        <Text className="text-xs leading-4 pt-1" numberOfLines={3}>
          <Text className="text-xs font-bold">{place.name}</Text> {post.caption}
        </Text>
      </Pressable>

      {voucher ? (
        <Button variant="ghost" className="h-auto px-0 py-0 justify-start pt-1 active:bg-transparent active:opacity-70" onPress={() => onOpenVoucher(voucher.id)}>
          <Text className="text-xs font-bold text-primaryDeep" numberOfLines={1}>
            {voucher.title} · {voucher.price ? money(voucher.price) : "Free"}
          </Text>
        </Button>
      ) : null}

      <Text className="text-[11px] text-textMuted pt-0.5">{post.time}</Text>
    </View>
  );
}
