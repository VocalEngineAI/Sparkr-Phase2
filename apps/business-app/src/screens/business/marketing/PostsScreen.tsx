import React, { useState } from "react";
import { Image, Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockBusinessPosts, mockVouchers, type BusinessPost } from "@sparkr/shared";
import {
  Badge,
  Button,
  Card,
  compact,
  InfoBanner,
  Screen,
  Section,
  StatGrid,
  Text,
  useHeaderButton,
} from "../../../components/business/kit";
import { PostComposerSheet } from "../../../components/business/marketing/PostComposerSheet";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Feature 8: photos/videos to the business profile and the customer discovery feed. A post
// can link to a voucher. Posting is free; sponsored top spots rotate for 1, 3 or 7 days.
// Sharing uses the system share sheet with the post's deep link (viewers sign up to open it).

const SPONSOR_PRICES = [
  { days: 1, price: 5 },
  { days: 3, price: 12 },
  { days: 7, price: 25 },
];

/** Deep link a viewer opens in the customer app (or the store if they don't have it yet). */
const postLink = (p: BusinessPost) => `https://sparkr.app/p/${mockBusiness.id}/${p.id}`;

export default function PostsScreen({ navigation }: MarketingScreenProps<"Posts">) {
  const [posts, setPosts] = useState(mockBusinessPosts);
  const [sponsoring, setSponsoring] = useState<string | null>(null); // post id with the duration sheet open
  const [composing, setComposing] = useState(false);
  const toast = useToast();

  useHeaderButton(navigation, { label: "Post", icon: "add", onPress: () => setComposing(true) });

  const applySponsor = (days: number) => {
    const price = SPONSOR_PRICES.find((p) => p.days === days)?.price ?? 0;
    setPosts((list) => list.map((x) => (x.id === sponsoring ? { ...x, sponsoredDaysLeft: days } : x)));
    setSponsoring(null);
    toast.success(`Sponsored for ${days} ${days === 1 ? "day" : "days"}`, `$${price} paid from your wallet. It rotates into the top spots now.`);
  };

  const publish = (post: BusinessPost) => {
    setPosts((list) => [post, ...list]);
    setComposing(false);
    toast.success("Posted", "It's live on your profile and in the discovery feed.");
  };

  const share = async (p: BusinessPost) => {
    try {
      await Share.share({ message: `${p.caption}\n\n${postLink(p)}`, url: postLink(p), title: mockBusiness.name });
    } catch {
      toast.error("Couldn't open sharing");
    }
  };

  const totals = posts.reduce(
    (t, p) => ({ views: t.views + p.views, likes: t.likes + p.likes, saves: t.saves + p.saves }),
    { views: 0, likes: 0, saves: 0 }
  );

  return (
    <Screen>
      <StatGrid
        items={[
          { label: "Feed views", value: compact(totals.views), changePct: 16 },
          { label: "Likes", value: compact(totals.likes), changePct: 9 },
          { label: "Saves", value: compact(totals.saves), changePct: 12 },
          { label: "Followers", value: "2.1K", changePct: 5 },
        ]}
      />

      <Section title="Your posts">
        <View className="gap-3">
          {posts.map((p) => (
            <PostCard key={p.id} p={p} onSponsor={() => setSponsoring(p.id)} onShare={() => share(p)} />
          ))}
        </View>
      </Section>

      <InfoBanner text="Customers can follow you, like and save posts, and share them outside the app by link. Only businesses post here." />

      <PostComposerSheet
        visible={composing}
        vouchers={mockVouchers.filter((v) => v.status === "active")}
        onClose={() => setComposing(false)}
        onPost={publish}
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

function PostCard({ p, onSponsor, onShare }: { p: BusinessPost; onSponsor: () => void; onShare: () => void }) {
  return (
    <Card className="p-0 overflow-hidden">
      <View className="h-40 bg-primary items-center justify-center">
        {p.mediaUri ? (
          <Image source={{ uri: p.mediaUri }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
        ) : null}
        {!p.mediaUri || p.kind === "video" ? (
          <Ionicons name={p.kind === "video" ? "play-circle" : "image"} size={48} color={p.mediaUri ? colors.white : colors.primaryLight} />
        ) : null}
        <View className="absolute top-3 left-3 flex-row gap-2">
          {p.kind === "video" ? <Badge label="Video" icon="videocam" /> : null}
          {p.sponsoredDaysLeft ? (
            <Badge label={`Sponsored · ${p.sponsoredDaysLeft}d left`} tone="accent" icon="rocket-outline" />
          ) : null}
        </View>
      </View>
      <View className="p-4">
        <Text className="text-sm">{p.caption}</Text>
        {p.linkedVoucher ? (
          <View className="mt-2">
            <Badge label={`Links to: ${p.linkedVoucher}`} icon="gift-outline" />
          </View>
        ) : null}
        <View className="flex-row items-center justify-between mt-3">
          <Text className="text-xs text-textMuted">
            {p.time} · {compact(p.views)} views · {p.likes} likes · {p.saves} saves
          </Text>
        </View>
        <View className="flex-row justify-end gap-2 mt-3">
          <Button variant="ghost" size="sm" onPress={onShare}>
            <Ionicons name="share-outline" size={15} color={colors.text} />
            <Text>Share</Text>
          </Button>
          {!p.sponsoredDaysLeft ? (
            <Button variant="outline" size="sm" onPress={onSponsor}>
              <Ionicons name="rocket-outline" size={15} color={colors.text} />
              <Text>Sponsor</Text>
            </Button>
          ) : null}
        </View>
      </View>
    </Card>
  );
}
