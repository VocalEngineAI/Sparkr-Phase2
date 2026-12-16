import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";
import type { GiftCard, Membership, OwnedVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Badge, Button, EmptyState, HubStats, Icon, money, OptionCard, Screen, Section, Segmented, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../../context/CustomerContext";
import { useCardPopup } from "../../components/CardPopup";
import { MemberCard as BusinessCard } from "../../components/Sheets";
import { useAppNavigation, useParams } from "../../navigation/types";

// Wallet (Features 12, 14, 6, 17): the customer's membership cards (coins and any top-up
// balance, one per business), their vouchers and their gift cards, sent and received. Coins
// and balances only ever spend at the business they came from.

type Tab = "cards" | "vouchers" | "gifts";

/** How much of a folded card shows above the one stacked over it. */
const STRIP = 84;
const TUCK = 20;

/** A membership as a full-width wallet card: the card the business designed in its app
 *  (shared `MembershipCard`). `folded`: stacked under the next card, only its top strip
 *  (business name and coins) showing. Any tap pops the card up (CardPopup). */
function MemberCard({ m, onPress, folded }: { m: Membership; onPress: () => void; folded?: boolean }) {
  const { placeOf } = useCustomer();
  const place = placeOf(m.placeId);
  const reduce = useReducedMotion();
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
        accessibilityHint="Opens the card"
      >
        <BusinessCard membership={m} />
      </Button>
    </Animated.View>
  );
}

/** The member cards stacked like a phone wallet: every card folded to its top strip except
 *  the one in front, shown whole at the bottom of the stack. Tapping any card pops it up over
 *  a blurred screen, and it stays in front of the stack once the pop-up closes. */
function CardStack({ memberships, onOpen }: { memberships: Membership[]; onOpen: (placeId: string) => void }) {
  const popup = useCardPopup();
  const [front, setFront] = useState(memberships[0]?.placeId);
  const current = memberships.find((m) => m.placeId === front) ?? memberships[0];
  // The front card always sits last, so nothing covers it.
  const order = [...memberships.filter((m) => m !== current), current];
  return (
    <View>
      {order.map((m) => (
        <MemberCard key={m.placeId} m={m} folded={m !== current} onPress={() => {
            setFront(m.placeId);
            popup.open(m, () => onOpen(m.placeId));
          }} />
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
          <Section title="Member cards">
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
    </Screen>
  );
}
