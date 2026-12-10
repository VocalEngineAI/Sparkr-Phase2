import React, { useState } from "react";
import { Alert, Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockBusinessPosts, type BusinessPost } from "@sparkr/shared";
import {
  Avatar,
  Button,
  Card,
  compact,
  EmptyState,
  InfoBanner,
  Screen,
  Segmented,
  Text,
  useHeaderButton,
  money,
} from "../../../components/business/kit";
import { MediaFrame, REEL_ASPECT } from "../../../components/business/marketing/MediaFrame";
import { postGradient } from "../../../components/business/marketing/PostCard";
import { PostComposerSheet } from "../../../components/business/marketing/PostComposerSheet";
import { PostViewer } from "../../../components/business/marketing/PostViewer";
import { ReelViewer } from "../../../components/business/marketing/ReelViewer";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { samplePhoto, sampleReel } from "../../../lib/sampleMedia";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";
import { useMarketing } from "../../../context/MarketingContext";
import { useWallet } from "../../../context/WalletContext";

// Feature 8: photos/videos to the business profile and the customer discovery feed. A post
// can link to a voucher. Posting is free; sponsored top spots rotate for 1, 3 or 7 days.
// Sharing uses the system share sheet with the post's deep link (viewers sign up to open it).
//
// Laid out like an Instagram profile: the header card, Posts and Reels tabs, then a three-
// column grid of thumbnails so the whole catalogue fits in a screen or two. Tapping a photo
// opens it as a full feed card (swipe sideways for the neighbours); tapping a reel opens the
// full-screen player. The ⋯ menu on an open post holds Edit, Sponsor and Delete (share has
// its own button in the stats row).

const SPONSOR_PRICES = [
  { days: 1, price: 5 },
  { days: 3, price: 12 },
  { days: 7, price: 25 },
];

/** Deep link a viewer opens in the customer app (or the store if they don't have it yet). */
const postLink = (p: BusinessPost) => `https://sparkr.app/p/${mockBusiness.id}/${p.id}`;

type Tab = "posts" | "reels";

export default function PostsScreen({ navigation }: MarketingScreenProps<"Posts">) {
  const { vouchers } = useMarketing();
  const { balance, spend } = useWallet();
  const [posts, setPosts] = useState(mockBusinessPosts);
  const [tab, setTab] = useState<Tab>("posts");
  const [menuFor, setMenuFor] = useState<BusinessPost | null>(null); // post with its ⋯ menu open
  const [sponsoring, setSponsoring] = useState<string | null>(null); // post id with the duration sheet open
  const [composing, setComposing] = useState(false);
  const [editing, setEditing] = useState<BusinessPost | null>(null); // post open in the composer
  const [photoAt, setPhotoAt] = useState<number | null>(null); // index into `photos` open in the viewer
  const [reelAt, setReelAt] = useState<number | null>(null); // index into `reels` with the full-screen player open
  const toast = useToast();

  useHeaderButton(navigation, { label: "Post", icon: "add", onPress: () => setComposing(true) });

  const photos = posts.filter((p) => p.kind === "photo");
  const reels = posts.filter((p) => p.kind === "video");
  const shown = tab === "reels" ? reels : photos;

  const applySponsor = (days: number) => {
    const price = SPONSOR_PRICES.find((p) => p.days === days)?.price ?? 0;
    const id = sponsoring;
    const span = `${days} ${days === 1 ? "day" : "days"}`;
    setSponsoring(null);
    // Paid from the wallet (slide 46), confirmed like an SMS bundle; a short balance sends them to top up instead.
    if (price > balance) {
      toast.error("Top up your wallet", `Sponsoring for ${span} costs ${money(price)}. Your balance is ${money(balance)}.`);
      return;
    }
    Alert.alert(`Sponsor for ${span}?`, `${money(price)} is paid from your business wallet. The post rotates into the top spots right away.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: `Pay ${money(price)}`,
        onPress: () => {
          if (!spend(price, `Sponsored post · ${span}`)) return;
          setPosts((list) => list.map((x) => (x.id === id ? { ...x, sponsoredDaysLeft: days } : x)));
          toast.success(`Sponsored for ${span}`, `${money(price)} paid from your wallet. It rotates into the top spots now.`);
        },
      },
    ]);
  };

  const publish = (post: BusinessPost) => {
    setComposing(false);
    if (editing) {
      setPosts((list) => list.map((x) => (x.id === post.id ? post : x)));
      setEditing(null);
      toast.success("Post updated");
      return;
    }
    setPosts((list) => [post, ...list]);
    setTab(post.kind === "video" ? "reels" : "posts");
    toast.success("Posted", "It's live on your profile and in the discovery feed.");
  };

  const edit = (p: BusinessPost) => {
    setEditing(p);
    setComposing(true);
  };

  const remove = (p: BusinessPost) => {
    Alert.alert("Delete this post?", "It comes off your profile and the discovery feed. Likes and saves go with it.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const i = photos.indexOf(p);
          const remaining = photos.length - 1;
          setPosts((list) => list.filter((x) => x.id !== p.id));
          // Keep the viewer on a neighbour; close it when nothing is left.
          if (photoAt !== null) setPhotoAt(remaining ? Math.min(i, remaining - 1) : null);
          toast.success("Post deleted");
        },
      },
    ]);
  };

  const share = async (p: BusinessPost) => {
    try {
      await Share.share({ message: `${p.caption}\n\n${postLink(p)}`, url: postLink(p), title: mockBusiness.name });
    } catch {
      toast.error("Couldn't open sharing");
    }
  };

  // The composer is one sheet that serves both the + button and Edit. Modals must nest on
  // iOS, so it mounts inside the viewer while a post is open and on the page otherwise.
  const composer = (
    <PostComposerSheet
      visible={composing}
      editing={editing}
      vouchers={vouchers.filter((v) => v.status === "active")}
      onClose={() => {
        setComposing(false);
        setEditing(null);
      }}
      onPost={publish}
    />
  );

  const open = (p: BusinessPost) => {
    if (p.kind === "video") setReelAt(reels.indexOf(p));
    else setPhotoAt(photos.indexOf(p));
  };

  // The ⋯ menu and the Sponsor sheet: shown inside the open viewer, or on the screen itself.
  const menus = (
    <>
      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.kind === "video" ? "Reel" : "Post"}
        subtitle={menuFor?.caption}
        options={[
          { key: "edit", label: "Edit", icon: "create-outline" as const },
          ...(menuFor && !menuFor.sponsoredDaysLeft ? [{ key: "sponsor", label: "Sponsor", icon: "rocket-outline" as const, tone: "accent" as const }] : []),
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = menuFor;
          setMenuFor(null);
          if (!p) return;
          if (k === "edit") edit(p);
          if (k === "sponsor") setSponsoring(p.id);
          if (k === "delete") remove(p);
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
          icon: "rocket-outline" as const,
          tone: "accent" as const,
        }))}
        onSelect={(k) => applySponsor(Number(k))}
      />
    </>
  );


  return (
    <Screen overlap>
      {/* Profile header, as on an Instagram profile: avatar beside the counters, then bio. It is
          pulled up over the blue band's tail, like the Google page's connect card. */}
      <Card>
        <View className="flex-row items-center gap-4">
          <Avatar name={mockBusiness.name} size={64} />
          <View className="flex-1 flex-row justify-around">
            <Counter value={String(photos.length)} label="Posts" />
            <Counter value={String(reels.length)} label="Reels" />
            <Counter value={compact(mockBusiness.memberCount)} label="Customers" />
          </View>
        </View>
        <Text className="text-[15px] font-bold mt-3">{mockBusiness.name}</Text>
        <Text className="text-xs text-textMuted mt-0.5">
          {mockBusiness.cuisine} · {mockBusiness.priceRange} · {mockBusiness.address}
        </Text>
        <Text className="text-sm leading-5 mt-2">{mockBusiness.description}</Text>
      </Card>

      <View className="gap-3">
        <Segmented
          options={[
            ["posts", "Posts"],
            ["reels", "Reels"],
          ]}
          value={tab}
          onChange={setTab}
        />

        {shown.length ? (
          <PostGrid posts={shown} reels={tab === "reels"} onOpen={open} />
        ) : (
          <EmptyState
            icon={tab === "reels" ? "videocam-outline" : "images-outline"}
            title={tab === "reels" ? "No reels yet" : "No posts yet"}
            detail={tab === "reels" ? "Post a video and it shows up here." : "Post a photo and it shows up here."}
          />
        )}
      </View>

      <InfoBanner text="Customers can follow you, like and save posts, and share them outside the app by link. Only businesses post here." />

      {/* The ⋯ menu, the Sponsor sheet and (while editing) the composer live inside the viewer:
          that is the only place a post shows its menu, and nested modals share one tree on iOS. */}
      <PostViewer
        posts={photos}
        startIndex={photoAt ?? 0}
        visible={photoAt !== null}
        onClose={() => setPhotoAt(null)}
        onMenu={setMenuFor}
        onShare={share}
      >
        {photoAt !== null ? menus : null}
        {photoAt !== null ? composer : null}
      </PostViewer>

      <ReelViewer reels={reels} startIndex={reelAt ?? 0} visible={reelAt !== null} onClose={() => setReelAt(null)} onMenu={setMenuFor} onShare={share}>
        {reelAt !== null ? menus : null}
        {reelAt !== null ? composer : null}
      </ReelViewer>

      {photoAt === null && reelAt === null ? menus : null}
      {photoAt === null && reelAt === null ? composer : null}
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

// ---------------------------------------------------------------------------
// Thumbnail grid
// ---------------------------------------------------------------------------

const COLS = 3;
const GAP = 2;

/** Instagram-style grid: three square tiles a row (taller for reels), hairline gaps. */
function PostGrid({ posts, reels, onOpen }: { posts: BusinessPost[]; reels: boolean; onOpen: (p: BusinessPost) => void }) {
  const [width, setWidth] = useState(0);
  const tile = Math.floor((width - GAP * (COLS - 1)) / COLS);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {tile > 0 ? (
        <View className="rounded-2xl overflow-hidden self-start" style={{ flexDirection: "row", flexWrap: "wrap", gap: GAP, width: tile * COLS + GAP * (COLS - 1) }}>
          {posts.map((p, i) => (
            <Thumb key={p.id} p={p} index={i} size={tile} reel={reels} onPress={() => onOpen(p)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Thumb({ p, index, size, reel, onPress }: { p: BusinessPost; index: number; size: number; reel: boolean; onPress: () => void }) {
  const [from, to] = postGradient(index);
  const image = samplePhoto(p);
  const clip = sampleReel(p);
  // Gradient only for media we genuinely can't show (a reel picked on the device has no still).
  const placeholder = reel ? !clip : !p.mediaUri && !image;
  return (
    <Button
      variant="ghost"
      className="h-auto p-0 rounded-none active:bg-transparent active:opacity-80"
      style={{ width: size }}
      onPress={onPress}
      accessibilityLabel={`${reel ? "Reel" : "Post"}: ${p.caption}`}
    >
      <MediaFrame uri={p.mediaUri} image={image} clip={clip} kind={p.kind} layout={p.layout} aspect={reel ? REEL_ASPECT : 1} fit={reel ? "cover" : "contain"} style={{ width: size, backgroundColor: colors.muted }}>
        {placeholder ? (
          <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
        ) : null}

        {/* Reels: play glyph and view count, bottom-left, like Instagram's reel tiles. */}
        {reel ? (
          <View className="absolute left-2 bottom-2 flex-row items-center gap-1" pointerEvents="none">
            <Ionicons name="play" size={14} color={colors.white} />
            <Text className="text-white text-xs font-bold" style={{ textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 4 }}>
              {compact(p.views)}
            </Text>
          </View>
        ) : null}

        {/* Sponsored posts carry the rocket, top-right. */}
        {p.sponsoredDaysLeft ? (
          <View className="absolute top-2 right-2 w-6 h-6 rounded-full items-center justify-center" style={{ backgroundColor: "rgba(31,42,72,0.45)" }} pointerEvents="none">
            <Ionicons name="rocket" size={13} color={colors.white} />
          </View>
        ) : null}
      </MediaFrame>
    </Button>
  );
}
