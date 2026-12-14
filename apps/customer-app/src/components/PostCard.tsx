import React from "react";
import { Share, View } from "react-native";
import type { PlacePost } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, Button, Card, compact, Icon, money, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { Photo } from "./Photo";
import { PlaceMark } from "./PlaceCards";
import { placeLink } from "../lib/places";
import { useCustomer } from "../context/CustomerContext";

// A business post (Feature 8) as a card, in Reels → Posts, on a business page and in Saved:
// the business, the photo (a reel's cover, marked with a play badge), the caption, like / save /
// share (a Sparkr link, so whoever opens it signs up first) and, when the post links one, the
// voucher it sells. No comments: Sparkr has none.

export function PostCard({ post, onOpenPlace, onOpenVoucher }: { post: PlacePost; onOpenPlace: (placeId: string) => void; onOpenVoucher?: (voucherId: string) => void }) {
  const { placeOf, likedPosts, toggleLike, savedPosts, toggleSavePost, vouchersOnSale } = useCustomer();
  const toast = useToast();
  const place = placeOf(post.placeId);
  const liked = likedPosts.includes(post.id);
  const saved = savedPosts.includes(post.id);
  const voucher = post.voucherId ? vouchersOnSale.find((v) => v.id === post.voucherId) : undefined;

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
      <View>
        <Photo uri={post.image} style={{ width: "100%", aspectRatio: 1 }} />
        {post.kind === "video" ? (
          // A reel shows its cover here; it plays in the Reels tab.
          <View pointerEvents="none" className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/40 items-center justify-center">
            <Icon name="play" size={18} color={colors.white} />
          </View>
        ) : null}
      </View>
      <View className="px-4 pt-3">
        <Text className="text-sm leading-5">{post.caption}</Text>
      </View>
      {voucher && onOpenVoucher ? (
        <View className="px-4 pt-3">
          <Button variant="secondary" size="sm" className="self-start" onPress={() => onOpenVoucher(voucher.id)}>
            <Icon name="pricetag-outline" size={15} color={colors.primaryDeep} />
            <Text>
              {voucher.title} · {voucher.price ? money(voucher.price) : "Free"}
            </Text>
          </Button>
        </View>
      ) : null}
      <View className="flex-row items-center px-2 py-1.5">
        <Button variant="ghost" size="sm" onPress={() => toggleLike(post.id)} accessibilityLabel={liked ? "Unlike" : "Like"} accessibilityState={{ selected: liked }}>
          <Icon name={liked ? "heart" : "heart-outline"} size={20} color={liked ? colors.coral : colors.text} />
          <Text className="text-[13px] text-text">{compact(post.likes + (liked ? 1 : 0))}</Text>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onPress={() => {
            const on = toggleSavePost(post.id);
            toast.success(on ? "Post saved" : "Removed from saved");
          }}
          accessibilityLabel={saved ? "Unsave" : "Save"}
        >
          <Icon name={saved ? "bookmark" : "bookmark-outline"} size={19} color={saved ? colors.primaryDeep : colors.text} />
        </Button>
        <View className="flex-1" />
        <Button variant="ghost" size="sm" onPress={() => Share.share({ message: `${place.name}: ${post.caption} ${placeLink(place)}` })} accessibilityLabel="Share">
          <Icon name="share-outline" size={19} color={colors.text} />
        </Button>
      </View>
    </Card>
  );
}
