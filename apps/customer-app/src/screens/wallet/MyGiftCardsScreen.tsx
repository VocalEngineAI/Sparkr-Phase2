import React, { useState } from "react";
import { View } from "react-native";
import { GiftCardArt } from "@sparkr/ui/components/GiftCardArt";
import { Button, EmptyState, ListRow, money, Screen, Text } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "../../components/SlidingTabs";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// Every gift card the customer has (Feature 6), behind Activity's "View all": Received (to
// claim, or in the wallet to spend) and Sent (waiting on the friend, or claimed by them). The
// ones still needing action (to claim, or waiting on a friend) are the same wrapped-present card
// Activity shows; the done ones (in the wallet, or already claimed) drop to a compact row so the
// list doesn't stay as tall once there's nothing left to do.

const TABS = [
  ["received", "Received"],
  ["sent", "Sent"],
] as const;

export default function MyGiftCardsScreen() {
  const nav = useAppNavigation();
  const { giftCards, placeOf } = useCustomer();
  const [tab, setTab] = useState<"received" | "sent">("received");
  const list = giftCards.filter((g) => g.direction === tab).sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const pending = list.filter((g) => g.status === "pending");
  const done = list.filter((g) => g.status !== "pending");
  return (
    <Screen flat sticky bandContent={<SlidingTabs bleed options={TABS} value={tab} onChange={setTab} />}>
      {list.length ? (
        <View className="pt-3">
          {pending.length ? (
            <View className="gap-5">
              {pending.map((g) => {
                const received = g.direction === "received";
                const status = received ? "Tap to claim" : "Not claimed yet";
                return (
                  <Button
                    key={g.id}
                    variant="ghost"
                    className="h-auto flex-col items-stretch px-0 py-0 gap-2 active:bg-transparent active:opacity-90"
                    onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })}
                    accessibilityLabel={`${g.amount} gift card for ${placeOf(g.placeId).name}, ${received ? `from ${g.person}, ${status}` : `sent to ${g.person}, ${status}`}`}
                  >
                    <GiftCardArt amount={g.amount} name={placeOf(g.placeId).name} logoUri={placeOf(g.placeId).logo} />
                    <Text className="text-[13px] font-semibold text-text text-center" numberOfLines={1}>
                      {received ? `From ${g.person}` : `To ${g.person}`}
                      <Text className="text-[13px] font-normal text-textMuted"> · {status}</Text>
                    </Text>
                  </Button>
                );
              })}
            </View>
          ) : null}

          {done.length ? (
            <View className={pending.length ? "mt-5" : undefined}>
              {done.map((g, i) => (
                <ListRow
                  key={g.id}
                  icon="gift-outline"
                  iconTone={g.status === "redeemed" ? "neutral" : "primary"}
                  title={`${money(g.amount)} · ${placeOf(g.placeId).name}`}
                  onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })}
                  last={i === done.length - 1}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : (
        <EmptyState icon="gift-outline" title={tab === "received" ? "No gift cards yet" : "Nothing sent yet"} detail={tab === "received" ? "Gift cards friends send you land here." : "Send one from any business's page."} />
      )}
    </Screen>
  );
}
