import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { GiftCard, Membership, OwnedVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { CARD_COLORS } from "@sparkr/ui/components/MembershipCard";
import { Coin } from "@sparkr/ui/components/Coin";
import { Badge, Button, EmptyState, HubStats, Icon, money, OptionCard, Screen, Section, Segmented, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// Wallet (Features 12, 14, 6, 17): the customer's membership cards (coins and any top-up
// balance, one per business), their vouchers and their gift cards, sent and received. Coins
// and balances only ever spend at the business they came from.

type Tab = "cards" | "vouchers" | "gifts";

/** A membership as a slim card in the business's colour. */
function CardStrip({ m, onPress, last }: { m: Membership; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  const place = placeOf(m.placeId);
  return (
    <View className={cn(!last && "mb-3")} style={[shadows.card, { borderRadius: 22 }]}>
      <Button variant="ghost" className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90" style={{ borderRadius: 22, overflow: "hidden" }} onPress={onPress} accessibilityLabel={`${place.name} member card`}>
        <LinearGradient colors={CARD_COLORS[place.cardColor].gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 18, minHeight: 118 }}>
          <View style={{ position: "absolute", right: -30, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: "rgba(255,255,255,0.14)" }} />
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-3">
              <Text className="text-[11px] font-bold tracking-[1.5px] text-white/75">MEMBER</Text>
              <Text className="text-lg font-extrabold text-white" numberOfLines={1}>
                {place.name}
              </Text>
            </View>
            <Icon name="qr-code" size={22} color={colors.white} />
          </View>
          <View className="flex-row items-end justify-between mt-4">
            <View className="flex-row items-center gap-1.5">
              <Coin size={20} />
              <Text className="text-xl font-extrabold text-white">{m.coins}</Text>
              <Text className="text-xs text-white/80">coins</Text>
            </View>
            {m.wallet ? <Text className="text-sm font-bold text-white">{money(m.wallet)} wallet</Text> : <Text className="text-xs text-white/75">No. {m.memberNo}</Text>}
          </View>
        </LinearGradient>
      </Button>
    </View>
  );
}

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
          {placeOf(v.placeId).name} · {active ? `until ${v.validUntil}` : v.status === "redeemed" ? "Used" : "Expired"}
        </Text>
      </View>
      {active ? <Icon name="qr-code-outline" size={22} color={colors.primaryDeep} /> : <Badge label={v.status === "redeemed" ? "Used" : "Expired"} tone="neutral" />}
    </OptionCard>
  );
}

function GiftRow({ g, onPress, last }: { g: GiftCard; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  const received = g.direction === "received";
  return (
    <OptionCard className={cn(!last && "mb-3")} onPress={onPress} accessibilityLabel={`${money(g.amount)} gift card`}>
      <View className="w-14 h-14 rounded-2xl bg-peachTint items-center justify-center mr-3">
        <Icon name="gift" size={24} color={colors.peach} />
      </View>
      <View className="flex-1">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {money(g.amount)} · {placeOf(g.placeId).name}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {received ? `From ${g.person}` : `To ${g.person}`} · {g.date}
        </Text>
      </View>
      <Badge label={received ? (g.status === "pending" ? "Claim" : "In wallet") : g.status === "pending" ? "Sent" : "Claimed"} tone={received && g.status === "pending" ? "accent" : g.status === "claimed" ? "success" : "neutral"} />
    </OptionCard>
  );
}

export default function WalletScreen() {
  const nav = useAppNavigation();
  const params = useParams<"WalletHub">();
  const { memberships, ownedVouchers, giftCards, placeOf } = useCustomer();
  const [tab, setTab] = useState<Tab>(params?.tab ?? "cards");
  useEffect(() => {
    if (params?.tab) setTab(params.tab);
  }, [params?.tab]);

  const coins = memberships.reduce((n, m) => n + m.coins, 0);
  const balance = memberships.reduce((n, m) => n + m.wallet, 0);
  const activeVouchers = ownedVouchers.filter((v) => v.status === "active");
  const expiring = memberships.filter((m) => m.expiring);
  const received = giftCards.filter((g) => g.direction === "received");
  const sent = giftCards.filter((g) => g.direction === "sent");

  return (
    <Screen
      hub
      title="Wallet"
      hero={
        <HubStats
          items={[
            { label: "Coins", value: String(coins), icon: "logo-bitcoin", tone: "accent" },
            { label: "Wallet balance", value: money(balance), icon: "wallet", tone: "primary" },
            { label: "Vouchers", value: String(activeVouchers.length), icon: "pricetags", tone: "success" },
          ]}
        />
      }
    >
      <Segmented
        options={[
          ["cards", "Cards"],
          ["vouchers", "Vouchers"],
          ["gifts", "Gift cards"],
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "cards" ? (
        memberships.length ? (
          <>
            {expiring.length ? (
              <View className="gap-2">
                {expiring.map((m) => (
                  <OptionCard key={m.placeId} flat className="bg-peachTint" pad="px-4 py-3" onPress={() => nav.navigate("Membership", { placeId: m.placeId })}>
                    <Icon name="time-outline" size={18} color={colors.text} />
                    <Text className="text-[13px] flex-1 ml-2.5">
                      {m.expiring!.coins} coins at {placeOf(m.placeId).name} expire {m.expiring!.on}
                    </Text>
                  </OptionCard>
                ))}
              </View>
            ) : null}
            <Section title="Member cards" count={memberships.length}>
              {memberships.map((m, i) => (
                <CardStrip key={m.placeId} m={m} onPress={() => nav.navigate("Membership", { placeId: m.placeId })} last={i === memberships.length - 1} />
              ))}
            </Section>
          </>
        ) : (
          <EmptyState
            icon="card-outline"
            title="No member cards yet"
            detail="Join a business for free to collect coins there."
            action={
              <Button onPress={() => nav.navigate("Discover", { screen: "Search" })}>
                <Text>Find a business</Text>
              </Button>
            }
          />
        )
      ) : null}

      {tab === "vouchers" ? (
        ownedVouchers.length ? (
          <Section title="Your vouchers" count={activeVouchers.length || undefined}>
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
              <Section title="Received" count={received.length}>
                {received.map((g, i) => (
                  <GiftRow key={g.id} g={g} onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })} last={i === received.length - 1} />
                ))}
              </Section>
            ) : null}
            {sent.length ? (
              <Section title="Sent" count={sent.length}>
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
    </Screen>
  );
}
