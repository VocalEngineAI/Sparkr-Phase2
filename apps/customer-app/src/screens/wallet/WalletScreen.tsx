import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";
import type { GiftCard, Membership, OwnedVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { CARD_COLORS } from "@sparkr/ui/components/MembershipCard";
import { Coin } from "@sparkr/ui/components/Coin";
import { Badge, Button, EmptyState, HubStats, Icon, money, OptionCard, Screen, Section, Segmented, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// Wallet (Features 12, 14, 6, 17): the customer's membership cards (coins and any top-up
// balance, one per business), their vouchers and their gift cards, sent and received. Coins
// and balances only ever spend at the business they came from.

type Tab = "cards" | "vouchers" | "gifts";

/** How much of a folded card shows above the one stacked over it. */
const STRIP = 84;
const TUCK = 20;

/** A membership as a full-width wallet card in the business's colour: name and member
 *  number on top, coins and top-up balance along the bottom, and coins about to lapse.
 *  `folded`: stacked under the next card, only the top strip showing (coins move up there). */
function MemberCard({ m, onPress, folded }: { m: Membership; onPress: () => void; folded?: boolean }) {
  const { placeOf } = useCustomer();
  const place = placeOf(m.placeId);
  const reduce = useReducedMotion();
  const initials = place.name.replace(/^The /, "").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <Animated.View
      layout={reduce ? undefined : LinearTransition.duration(260)}
      style={[shadows.card, { borderRadius: 22 }, folded ? { height: STRIP, marginBottom: -TUCK, overflow: "hidden" } : null]}
    >
      <Button
        variant="ghost"
        className="h-auto p-0 flex-col items-stretch justify-start bg-transparent active:bg-transparent active:opacity-90"
        style={{ borderRadius: 22, overflow: "hidden" }}
        onPress={onPress}
        accessibilityLabel={`${place.name} member card, ${m.coins} coins`}
        accessibilityHint={folded ? "Brings this card to the front" : "Opens the membership"}
      >
        <LinearGradient colors={CARD_COLORS[place.cardColor].gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: "100%", aspectRatio: 1.7, padding: 18 }}>
          <View pointerEvents="none" style={{ position: "absolute", right: -40, top: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.14)" }} />

          <View className="flex-row items-center">
            <View className="w-11 h-11 rounded-full bg-white/25 items-center justify-center">
              <Text className="text-[15px] font-extrabold text-white">{initials}</Text>
            </View>
            <View className="flex-1 ml-3">
              <Text className="text-[17px] font-extrabold text-white" numberOfLines={1}>
                {place.name}
              </Text>
              <Text className="text-xs text-white/80" numberOfLines={1}>
                {CATEGORY[place.category].label} · Member since {m.since}
              </Text>
            </View>
            {folded ? (
              <View className="flex-row items-center gap-1.5">
                <Coin size={18} />
                <Text className="text-lg font-extrabold text-white">{m.coins}</Text>
              </View>
            ) : (
              <View className="w-10 h-10 rounded-xl bg-white/25 items-center justify-center">
                <Icon name="qr-code" size={20} color={colors.white} />
              </View>
            )}
          </View>

          <View className="flex-1" />

          <View className="flex-row items-end">
            <View className="flex-1">
              <Text className="text-[10px] font-bold tracking-[1.2px] text-white/75">COINS</Text>
              <View className="flex-row items-center gap-1.5 mt-0.5">
                <Coin size={20} />
                <Text className="text-2xl font-extrabold text-white">{m.coins}</Text>
              </View>
            </View>
            <View className="flex-1 items-end">
              <Text className="text-[10px] font-bold tracking-[1.2px] text-white/75">{m.wallet ? "BALANCE" : "MEMBER NO."}</Text>
              <Text className={cn("font-extrabold text-white mt-0.5", m.wallet ? "text-2xl" : "text-[15px] leading-8")}>{m.wallet ? money(m.wallet) : m.memberNo}</Text>
            </View>
          </View>

          {m.expiring ? (
            <View className="flex-row items-center self-start gap-1.5 mt-3 rounded-full bg-black/20 px-2.5 py-1">
              <Icon name="time-outline" size={13} color={colors.white} />
              <Text className="text-[11px] font-semibold text-white">
                {m.expiring.coins} coins expire {m.expiring.on}
              </Text>
            </View>
          ) : null}
        </LinearGradient>
      </Button>
    </Animated.View>
  );
}

/** The member cards stacked like a phone wallet: every card folded to its top strip except
 *  the one in front, shown whole at the bottom of the stack. Tap a strip to bring that card
 *  forward; tap the front card to open its membership. */
function CardStack({ memberships, onOpen }: { memberships: Membership[]; onOpen: (placeId: string) => void }) {
  const [front, setFront] = useState(memberships[0]?.placeId);
  const current = memberships.find((m) => m.placeId === front) ?? memberships[0];
  // The front card always sits last, so nothing covers it.
  const order = [...memberships.filter((m) => m !== current), current];
  return (
    <View>
      {order.map((m) => (
        <MemberCard key={m.placeId} m={m} folded={m !== current} onPress={() => (m === current ? onOpen(m.placeId) : setFront(m.placeId))} />
      ))}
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
          {placeOf(v.placeId).name}
          {active ? ` · until ${v.validUntil}` : ""}
        </Text>
      </View>
      <View className="self-stretch justify-center ml-2">
        {active ? <Icon name="qr-code-outline" size={22} color={colors.primaryDeep} /> : <Badge label={v.status === "redeemed" ? "Used" : "Expired"} tone="neutral" />}
      </View>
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
      <View className="self-stretch justify-center ml-2">
        <Badge label={received ? (g.status === "pending" ? "Claim" : "In wallet") : g.status === "pending" ? "Sent" : "Claimed"} tone={received && g.status === "pending" ? "accent" : g.status === "claimed" ? "success" : "neutral"} />
      </View>
    </OptionCard>
  );
}

export default function WalletScreen() {
  const nav = useAppNavigation();
  const params = useParams<"WalletHub">();
  const { memberships, ownedVouchers, giftCards } = useCustomer();
  const [tab, setTab] = useState<Tab>(params?.tab ?? "cards");
  useEffect(() => {
    if (params?.tab) setTab(params.tab);
  }, [params?.tab]);

  const coins = memberships.reduce((n, m) => n + m.coins, 0);
  const balance = memberships.reduce((n, m) => n + m.wallet, 0);
  const activeVouchers = ownedVouchers.filter((v) => v.status === "active");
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
          <Section title="Member cards" count={memberships.length}>
            <CardStack memberships={memberships} onOpen={(placeId) => nav.navigate("Membership", { placeId })} />
          </Section>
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
