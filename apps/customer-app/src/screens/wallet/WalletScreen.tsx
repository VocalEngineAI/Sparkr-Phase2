import React, { useEffect, useState } from "react";
import { View } from "react-native";
import type { GiftCard, OwnedVoucher } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, EmptyState, Icon, ListRow, money, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { NavCircles } from "../../components/CategoryNav";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// Activity (the "Wallet" route in the navigator; Features 14, 6, 17): the customer's vouchers
// and their gift cards, sent and received (the member cards themselves live at the top of Me),
// then the rest of what the customer holds: bookings, tickets, saved deals and memories.
// Vouchers and gift cards only ever spend at the business they came from.

type Tab = "vouchers" | "gifts";

function VoucherRow({ v, onPress, last }: { v: OwnedVoucher; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  const active = v.status === "active";
  return (
    <OptionCard className={cn(!last && "mb-3")} onPress={onPress} accessibilityLabel={v.title}>
      <View className={cn("w-14 h-14 rounded-2xl items-center justify-center mr-3", active ? "bg-primaryTint" : "bg-muted")}>
        <Text className={cn("text-sm font-extrabold", active ? "text-primaryDeep" : "text-textMuted")}>{money(v.value)}</Text>
      </View>
      <View className="flex-1">
        <Text className={cn("font-bold text-[15px]", !active && "text-textMuted")} numberOfLines={1}>
          {v.title}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {placeOf(v.placeId).name}
          {active ? ` · until ${v.validUntil}` : ""}
        </Text>
      </View>
      <View className="self-stretch justify-center ml-2">
        {active ? <Icon name="qr-code-outline" size={22} color={colors.text} /> : <Badge label={v.status === "redeemed" ? "Used" : "Expired"} tone="neutral" />}
      </View>
    </OptionCard>
  );
}

function GiftRow({ g, onPress, last }: { g: GiftCard; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  const received = g.direction === "received";
  return (
    <OptionCard className={cn(!last && "mb-3")} onPress={onPress} accessibilityLabel={`${money(g.amount)} gift card`}>
      <View className="mr-3">
        <Icon name="gift-outline" size={22} color={colors.text} />
      </View>
      <View className="flex-1">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {money(g.amount)} · {placeOf(g.placeId).name}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {received ? `From ${g.person}` : `To ${g.person}`} · {g.date}
        </Text>
      </View>
      <View className="self-stretch justify-center ml-2">
        <Badge label={received ? (g.status === "pending" ? "Claim" : "In wallet") : g.status === "pending" ? "Sent" : "Claimed"} tone={received && g.status === "pending" ? "accent" : g.status === "claimed" ? "success" : "neutral"} />
      </View>
    </OptionCard>
  );
}

export default function WalletScreen() {
  const nav = useAppNavigation();
  const params = useParams<"WalletHub">();
  const { ownedVouchers, giftCards } = useCustomer();
  const [tab, setTab] = useState<Tab>(params?.tab ?? "vouchers");
  useEffect(() => {
    if (params?.tab) setTab(params.tab);
  }, [params?.tab]);

  const received = giftCards.filter((g) => g.direction === "received");
  const sent = giftCards.filter((g) => g.direction === "sent");

  return (
    // The same flat page as Discover, Events and Me: the pinned title, then the round picture
    // shortcuts (Discover's category row), which work as the page's two tabs here.
    <Screen flat hub sticky title="Activity" overlap={false}>
      <NavCircles
        selected={tab}
        items={[
          { key: "vouchers", label: "Vouchers", image: require("../../../assets/categories/vouchers.png"), onPress: () => setTab("vouchers") },
          { key: "gifts", label: "Gift cards", image: require("../../../assets/categories/gift-cards.png"), onPress: () => setTab("gifts") },
        ]}
      />

      {tab === "vouchers" ? (
        ownedVouchers.length ? (
          <Section title="Your vouchers">
            {[...ownedVouchers]
              .sort((a, b) => Number(b.status === "active") - Number(a.status === "active"))
              .map((v, i) => (
                <VoucherRow key={v.id} v={v} onPress={() => nav.navigate("Voucher", { voucherId: v.id })} last={i === ownedVouchers.length - 1} />
              ))}
          </Section>
        ) : (
          <EmptyState icon="pricetags-outline" title="No vouchers yet" detail="Vouchers you buy or claim at a business land here." />
        )
      ) : null}

      {tab === "gifts" ? (
        giftCards.length ? (
          <>
            {received.length ? (
              <Section title="Received">
                {received.map((g, i) => (
                  <GiftRow key={g.id} g={g} onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })} last={i === received.length - 1} />
                ))}
              </Section>
            ) : null}
            {sent.length ? (
              <Section title="Sent">
                {sent.map((g, i) => (
                  <GiftRow key={g.id} g={g} onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })} last={i === sent.length - 1} />
                ))}
              </Section>
            ) : null}
          </>
        ) : (
          <EmptyState icon="gift-outline" title="No gift cards yet" detail="Send one from any business's page." />
        )
      ) : null}

      {/* Everything else the customer holds, as plain rows (the same as Me's "More"). */}
      <Section title="More">
        <ListRow tile={<Icon name="calendar-outline" size={22} color={colors.text} />} title="Bookings" onPress={() => nav.navigate("Bookings")} />
        <ListRow tile={<Icon name="ticket-outline" size={22} color={colors.text} />} title="My Tickets" onPress={() => nav.navigate("Tickets")} />
        <ListRow tile={<Icon name="bookmark-outline" size={22} color={colors.text} />} title="Saved" onPress={() => nav.navigate("Saved")} />
        <ListRow tile={<Icon name="images-outline" size={22} color={colors.text} />} title="Memories" onPress={() => nav.navigate("MyMemories")} last />
      </Section>
    </Screen>
  );
}
