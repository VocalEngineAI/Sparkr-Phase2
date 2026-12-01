import React, { useState } from "react";
import { Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockBusinessPosts, mockVouchers, type BusinessPost } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  compact,
  EmptyState,
  InfoBanner,
  mix,
  Screen,
  Segmented,
  Text,
  TILE_TONES,
  toneColors,
  useHeaderButton,
} from "../../../components/business/kit";
import { MediaFrame } from "../../../components/business/marketing/MediaFrame";
import { PostComposerSheet } from "../../../components/business/marketing/PostComposerSheet";
import { ReelViewer } from "../../../components/business/marketing/ReelViewer";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Feature 8: photos/videos to the business profile and the customer discovery feed. A post
// can link to a voucher. Posting is free; sponsored top spots rotate for 1, 3 or 7 days.
// Sharing uses the system share sheet with the post's deep link (viewers sign up to open it).
//
// Laid out like an Instagram feed: Posts and Reels tabs, and every post in the same shape —
// header (avatar, name, time), the media, a stats row (views, likes, saves) with share, then
// the caption. The ⋯ menu holds Share and Sponsor.

const SPONSOR_PRICES = [
  { days: 1, price: 5 },
  { days: 3, price: 12 },
  { days: 7, price: 25 },
];

/** Deep link a viewer opens in the customer app (or the store if they don't have it yet). */
const postLink = (p: BusinessPost) => `https://sparkr.app/p/${mockBusiness.id}/${p.id}`;

type Tab = "posts" | "reels";

export default function PostsScreen({ navigation }: MarketingScreenProps<"Posts">) {
  const [posts, setPosts] = useState(mockBusinessPosts);
  const [tab, setTab] = useState<Tab>("posts");
  const [menuFor, setMenuFor] = useState<BusinessPost | null>(null); // post with its ⋯ menu open
  const [sponsoring, setSponsoring] = useState<string | null>(null); // post id with the duration sheet open
  const [composing, setComposing] = useState(false);
  const [reelAt, setReelAt] = useState<number | null>(null); // index into `reels` with the full-screen player open
  const toast = useToast();

  useHeaderButton(navigation, { label: "Post", icon: "add", onPress: () => setComposing(true) });

  const reels = posts.filter((p) => p.kind === "video");
  const shown = tab === "reels" ? reels : posts.filter((p) => p.kind === "photo");

  const applySponsor = (days: number) => {
    const price = SPONSOR_PRICES.find((p) => p.days === days)?.price ?? 0;
    setPosts((list) => list.map((x) => (x.id === sponsoring ? { ...x, sponsoredDaysLeft: days } : x)));
    setSponsoring(null);
    toast.success(`Sponsored for ${days} ${days === 1 ? "day" : "days"}`, `$${price} paid from your wallet. It rotates into the top spots now.`);
  };

  const publish = (post: BusinessPost) => {
    setPosts((list) => [post, ...list]);
    setComposing(false);
    setTab(post.kind === "video" ? "reels" : "posts");
    toast.success("Posted", "It's live on your profile and in the discovery feed.");
  };

  const share = async (p: BusinessPost) => {
    try {
      await Share.share({ message: `${p.caption}\n\n${postLink(p)}`, url: postLink(p), title: mockBusiness.name });
    } catch {
      toast.error("Couldn't open sharing");
    }
  };

  const photoCount = posts.filter((p) => p.kind === "photo").length;
  const reelCount = posts.length - photoCount;

  return (
    <Screen overlap>
      {/* Profile header, as on an Instagram profile: avatar beside the counters, then bio. It is
          pulled up over the blue band's tail, like the Google page's connect card. */}
      <Card>
        <View className="flex-row items-center gap-4">
          <Avatar name={mockBusiness.name} size={64} />
          <View className="flex-1 flex-row justify-around">
            <Counter value={String(photoCount)} label="Posts" />
            <Counter value={String(reelCount)} label="Reels" />
            <Counter value={compact(mockBusiness.memberCount)} label="Customers" />
          </View>
        </View>
        <Text className="text-[15px] font-bold mt-3">{mockBusiness.name}</Text>
        <Text className="text-xs text-textMuted mt-0.5">
          {mockBusiness.cuisine} · {mockBusiness.priceRange} · {mockBusiness.address}
        </Text>
        <Text className="text-sm leading-5 mt-2">{mockBusiness.description}</Text>
      </Card>

      <Segmented
        options={[
          ["posts", "Posts"],
          ["reels", "Reels"],
        ]}
        value={tab}
        onChange={setTab}
      />

      {shown.length ? (
        <View className="gap-5">
          {shown.map((p, i) => (
            <FeedPost
              key={p.id}
              p={p}
              index={i}
              onMenu={() => setMenuFor(p)}
              onShare={() => share(p)}
              onOpen={p.kind === "video" ? () => setReelAt(reels.indexOf(p)) : undefined}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          icon={tab === "reels" ? "videocam-outline" : "images-outline"}
          title={tab === "reels" ? "No reels yet" : "No posts yet"}
          detail={tab === "reels" ? "Post a video and it shows up here." : "Post a photo and it shows up here."}
        />
      )}

      <InfoBanner text="Customers can follow you, like and save posts, and share them outside the app by link. Only businesses post here." />

      <ReelViewer reels={reels} startIndex={reelAt ?? 0} visible={reelAt !== null} onClose={() => setReelAt(null)} />

      <PostComposerSheet
        visible={composing}
        vouchers={mockVouchers.filter((v) => v.status === "active")}
        onClose={() => setComposing(false)}
        onPost={publish}
      />

      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.kind === "video" ? "Reel" : "Post"}
        subtitle={menuFor?.caption}
        options={[
          { key: "share", label: "Share", description: "Send the link outside the app.", icon: "paper-plane-outline" as const },
          ...(menuFor && !menuFor.sponsoredDaysLeft
            ? [{ key: "sponsor", label: "Sponsor", description: "Rotate into the top spots of the discovery feed.", icon: "rocket-outline" as const, tone: "accent" as const }]
            : []),
        ]}
        onSelect={(k) => {
          const p = menuFor;
          setMenuFor(null);
          if (!p) return;
          if (k === "share") share(p);
          if (k === "sponsor") setSponsoring(p.id);
        }}
      />

      <PickerSheet
        visible={!!sponsoring}
        onClose={() => setSponsoring(null)}
        title="Sponsor this post"
        subtitle="Rotate into the top spots of the discovery feed. Paid from your wallet."
        options={SPONSOR_PRICES.map((p) => ({
          key: String(p.days),
          label: `${p.days} ${p.days === 1 ? "day" : "days"} · $${p.price}`,
          description: `About $${(p.price / p.days).toFixed(2)} per day`,
          icon: "rocket-outline" as const,
          tone: "accent" as const,
        }))}
        onSelect={(k) => applySponsor(Number(k))}
      />
    </Screen>
  );
}

function Counter({ value, label }: { value: string; label: string }) {
  return (
    <View className="items-center">
      <Text className="text-lg font-extrabold">{value}</Text>
      <Text className="text-xs text-textMuted">{label}</Text>
    </View>
  );
}

function Stat({ icon, value, label }: { icon: React.ComponentProps<typeof Ionicons>["name"]; value: number; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5" accessibilityLabel={`${value} ${label}`}>
      <Ionicons name={icon} size={20} color={colors.text} />
      <Text className="text-[13px] font-semibold">{compact(value)}</Text>
    </View>
  );
}

/** One post, always the same shape: header · media · stats row · caption. */
function FeedPost({
  p,
  index,
  onMenu,
  onShare,
  onOpen,
}: {
  p: BusinessPost;
  index: number;
  onMenu: () => void;
  onShare: () => void;
  /** Reels: tapping the media opens the full-screen player. */
  onOpen?: () => void;
}) {
  const reel = p.kind === "video";
  const tone = TILE_TONES[index % TILE_TONES.length];
  const from = toneColors(tone).fg;
  const to = mix(from, toneColors(TILE_TONES[(index + 1) % TILE_TONES.length]).fg, 0.45);

  return (
    <Card className="p-0 overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center gap-3 px-4 pt-3 pb-3">
        <Avatar name={mockBusiness.name} size={36} />
        <View className="flex-1">
          <Text className="text-[14px] font-bold">{mockBusiness.name}</Text>
          <Text className="text-xs text-textMuted">
            {p.time}
            {p.sponsoredDaysLeft ? <Text className="text-xs text-peach font-semibold"> · Sponsored · {p.sponsoredDaysLeft}d left</Text> : null}
          </Text>
        </View>
        <Button variant="ghost" size="icon" className="w-9 h-9 -mr-2" onPress={onMenu} accessibilityLabel="Post options">
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.text} />
        </Button>
      </View>

      {/* Media: square for posts, portrait for reels (tappable to play full screen) */}
      <Button
        variant="ghost"
        className="h-auto p-0 rounded-none flex-col items-stretch active:bg-transparent active:opacity-90"
        disabled={!onOpen}
        onPress={onOpen}
        accessibilityLabel={reel ? "Play reel" : undefined}
      >
      {/* Photos render through MediaFrame so the framing chosen in Adjust is what shows. Videos
          (no thumbnail without the backend) sit on the tone gradient with a play button. */}
      <MediaFrame uri={p.mediaUri} kind={p.kind} layout={p.layout}>
        {!p.mediaUri || reel ? (
          <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        ) : null}
        <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
        {reel ? (
          <Ionicons name="play-circle" size={64} color={colors.white} />
        ) : !p.mediaUri ? (
          <Ionicons name="image-outline" size={56} color="rgba(255,255,255,0.7)" />
        ) : null}
        </View>
        {reel ? (
          <View className="absolute top-3 right-3 flex-row items-center gap-1 rounded-full px-2 py-1" style={{ backgroundColor: "rgba(31,42,72,0.45)" }}>
            <Ionicons name="videocam" size={12} color={colors.white} />
            <Text className="text-white text-[11px] font-bold">Reel</Text>
          </View>
        ) : null}
      </MediaFrame>
      </Button>

      {/* Stats row: views · likes · saves, share on the right */}
      <View className="flex-row items-center px-4 pt-3">
        <View className="flex-row items-center gap-4 flex-1">
          <Stat icon="eye-outline" value={p.views} label="views" />
          <Stat icon="heart-outline" value={p.likes} label="likes" />
          <Stat icon="bookmark-outline" value={p.saves} label="saves" />
        </View>
        <Button variant="ghost" size="icon" className="w-9 h-9 -mr-2" onPress={onShare} accessibilityLabel="Share">
          <Ionicons name="paper-plane-outline" size={21} color={colors.text} />
        </Button>
      </View>

      {/* Caption */}
      <View className="px-4 pt-1.5 pb-4">
        <Text className="text-sm leading-5">
          <Text className="text-sm font-bold">{mockBusiness.name} </Text>
          {p.caption}
        </Text>
        {p.linkedVoucher ? (
          <View className="mt-2">
            <Badge label={`Links to: ${p.linkedVoucher}`} icon="gift-outline" />
          </View>
        ) : null}
      </View>
    </Card>
  );
}
