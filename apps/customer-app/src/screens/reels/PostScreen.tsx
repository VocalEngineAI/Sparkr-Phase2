import React, { useLayoutEffect, useState } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "@react-navigation/native";
import type { PlaceVoucher } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { EmptyState, Screen } from "@sparkr/ui/components/kit";
import { PostCard } from "../../components/PostCard";
import { Reel } from "../../components/Reel";
import { VoucherSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// One post on its own, opened from the saved grid: a photo post as the full-bleed feed post,
// a reel as the full-screen player (with the back button floating over it).

export default function PostScreen() {
  const nav = useAppNavigation();
  const { postId } = useParams<"Post">();
  const { posts, placeOf, vouchersOnSale } = useCustomer();
  const focused = useIsFocused();
  const post = posts.find((p) => p.id === postId);
  const video = !!post && post.kind === "video" && !!post.video;
  const [height, setHeight] = useState(0);
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);

  useLayoutEffect(() => {
    if (!post) return;
    nav.setOptions(
      video
        ? { title: "", headerTransparent: true, headerStyle: { backgroundColor: "transparent" }, headerTintColor: colors.onPrimary }
        : { title: placeOf(post.placeId).name }
    );
  }, [nav, post, video, placeOf]);

  if (!post) return <EmptyState icon="images-outline" title="This post isn't available" />;

  const openPlace = (placeId: string) => nav.navigate("Place", { placeId });
  const openVoucher = (id: string) => setVoucher(vouchersOnSale.find((v) => v.id === id) ?? null);
  const sheet = <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />;

  if (video) {
    return (
      <View className="flex-1" style={{ backgroundColor: colors.text }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        <StatusBar style="light" />
        {height ? <Reel post={post} height={height} active={focused} onOpenPlace={openPlace} onOpenVoucher={openVoucher} /> : null}
        {sheet}
      </View>
    );
  }

  return (
    <>
      <Screen flat>
        <View className="-mx-5">
          <PostCard post={post} feed last onOpenPlace={openPlace} onOpenVoucher={openVoucher} />
        </View>
      </Screen>
      {sheet}
    </>
  );
}
