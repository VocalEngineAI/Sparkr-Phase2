import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, shadows } from "@sparkr/ui";
import { type Customer, type CustomerActivity, type CustomerCoinEntry } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  IconTile,
  ListCard,
  ListRow,
  money,
  Screen,
  Section,
  Text,
  type IconName,
  type Tone,
} from "../../../components/business/kit";
import { Coin } from "../../../components/business/Coin";
import { useCustomers } from "../../../context/CustomersContext";
import { cn } from "../../../lib/utils";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// One member's record: contact details, birthday, SMS consent, then their coins: a
// gradient balance card (in the style of the Wallet's balance card) with lifetime earned /
// redeemed / expired, and the coin history as a month-by-month timeline with a running
// balance on every entry. Visits and other activity are listed separately below. SMS / MMS
// isn't sent per member: messages go to a whole segment (Customer Segments); the consent
// badge here just shows whether this member will receive them.

const SOURCE = {
  app: "Joined in the Sparkr app",
  nfc: "Joined by NFC tap",
  import: "Imported from CSV",
  influencer: "Joined via an influencer link",
} as const;

const COIN_KIND: Record<CustomerCoinEntry["kind"], { icon: IconName; tone: Tone; sign: 1 | -1 }> = {
  earn: { icon: "add", tone: "success", sign: 1 },
  bonus: { icon: "gift", tone: "accent", sign: 1 },
  redeem: { icon: "receipt", tone: "primary", sign: -1 },
  expire: { icon: "hourglass", tone: "warning", sign: -1 },
};

/** The activity kinds shown on a member's page (coin movements live in Coin history), with their icons. */
const ACTIVITY_ICON: Partial<Record<CustomerActivity["kind"], { icon: IconName; tone: Tone }>> = {
  visit: { icon: "location", tone: "primary" },
  joined: { icon: "person-add", tone: "success" },
  voucher: { icon: "ticket", tone: "accent" },
};


export default function CustomerDetailScreen({ route }: CustomersScreenProps<"CustomerDetail">) {
  const { customers, coinHistory, activity: allActivity } = useCustomers();
  const c = customers.find((x) => x.id === route.params.customerId);

  if (!c) return <EmptyState icon="person-outline" title="Member not found" />;

  // Coin movements are shown in the coin history, so only the rest goes under Activity.
  const activity = allActivity.filter((a) => a.customer === c.name && ACTIVITY_ICON[a.kind]);
  const coins = coinHistory.filter((e) => e.customerId === c.id);
  const totals = {
    earned: coins.filter((e) => COIN_KIND[e.kind].sign > 0).reduce((n, e) => n + e.coins, 0),
    redeemed: coins.filter((e) => e.kind === "redeem").reduce((n, e) => n + e.coins, 0),
    expired: coins.filter((e) => e.kind === "expire").reduce((n, e) => n + e.coins, 0),
  };
  const months = groupByMonth(coins);

  const initials = c.name
    .split(" ")
    .map((w) => w[0])
    .join("");

  return (
    // A bare band tail with the initials circle overlapping its edge; name, consent and join
    // date centred under it on the cream, then the coin card, then the jump links.
    <Screen
      overlap
      jumpLinks={[{ key: "contact", label: "Contact", icon: "call-outline" }, { key: "coins", label: "Coins", icon: "star-outline" }, { key: "activity", label: "Activity", icon: "time-outline" }]}
    >
      {/* First block (the chips follow it). */}
      <View>
        <View className="items-center">
          <View style={shadows.card}>
            <Avatar name={c.name} size={80} tone="neutral" ring />
          </View>
          <Text className="text-2xl font-extrabold mt-3">{c.name}</Text>
          <View className="mt-2">
            <Badge label={c.smsOptIn ? "SMS opted in" : "No SMS consent"} tone={c.smsOptIn ? "success" : "neutral"} />
          </View>
          <Text className="text-xs text-textMuted mt-2">
            {SOURCE[c.source]} · member since {c.joined}
          </Text>
        </View>
        <View className="mt-5">
          <CoinCard balance={c.coins} {...totals} />
        </View>
      </View>

      <Section id="contact" title="Contact">
        <ListCard>
          <ListRow icon="call-outline" title={c.phone || "No phone"} subtitle="Used for SMS only, never shown on the card" chevron={false} />
          <ListRow icon="mail-outline" title={c.email || "No email"} chevron={false} />
          <ListRow icon="gift-outline" title={c.birthday && c.birthday !== "—" ? c.birthday : "No birthday"} subtitle="Birthday" chevron={false} last />
        </ListCard>
      </Section>

      <Section id="coins" title="Coin history">
        {/* Simple ledger: a month label, then that month's movements grouped in one white
            card, each with its kind's tinted tile (earned, bonus, paid, expired). */}
        {coins.length === 0 ? (
          <EmptyState icon="star-outline" title="No coins yet" detail="Coins they earn and spend at the counter show here." />
        ) : (
          <View className="gap-5">
            {months.map(([month, entries]) => (
              <View key={month}>
                <Text className="text-xs font-bold text-textMuted uppercase tracking-[1px] mb-2 px-1">{month}</Text>
                <Card className="py-1">
                {entries.map((e) => {
                  const k = COIN_KIND[e.kind];
                  const inward = k.sign > 0;
                  return (
                    <View key={e.id} className="flex-row items-center py-2.5">
                      <View className="mr-3">
                        <IconTile icon={k.icon} tone={k.tone} size={40} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
                          {entryTitle(e)}
                        </Text>
                        <Text className="text-xs text-textMuted leading-4">{e.date}</Text>
                      </View>
                      {/* Coins in green with a plus; coins out in plain ink, like spend in the Wallet. */}
                      <View className="ml-3 flex-row items-center gap-1">
                        <Text className={cn("text-[15px] font-bold", inward ? "text-green" : "text-text")}>
                          {inward ? "+" : "−"}
                          {e.coins}
                        </Text>
                        <Coin size={14} />
                      </View>
                    </View>
                  );
                })}
                </Card>
              </View>
            ))}
          </View>
        )}
      </Section>

      <Section id="activity" title="Visits & activity">
        {activity.length === 0 ? (
          <EmptyState icon="time-outline" title="No visits yet" detail="Visits, joins and vouchers they use show here." />
        ) : (
          <ListCard>
            {activity.map((a, i) => {
              const k = ACTIVITY_ICON[a.kind]!;
              return <ListRow key={a.id} icon={k.icon} iconTone={k.tone} title={a.detail} right={<Text className="text-xs text-textMuted">{a.time}</Text>} chevron={false} last={i === activity.length - 1} />;
            })}
          </ListCard>
        )}
      </Section>
    </Screen>
  );
}

function groupByMonth(entries: CustomerCoinEntry[]) {
  const groups: [string, CustomerCoinEntry[]][] = [];
  for (const e of entries) {
    const g = groups[groups.length - 1];
    if (g && g[0] === e.month) g[1].push(e);
    else groups.push([e.month, [e]]);
  }
  return groups;
}

function entryTitle(e: CustomerCoinEntry) {
  switch (e.kind) {
    case "earn":
      return e.bill ? `Earned on a ${money(e.bill)} bill` : "Earned coins";
    case "redeem":
      return e.bill ? `Paid ${money(e.coins)} of a ${money(e.bill)} bill` : `Paid ${money(e.coins)} with coins`;
    case "expire":
      return "Coins expired";
    case "bonus":
      return e.note ?? "Bonus coins";
  }
}

/** Balance card: the same gradient-card language as the Wallet, in the coin colours. */
function CoinCard({ balance, earned, redeemed, expired }: { balance: number; earned: number; redeemed: number; expired: number }) {
  return (
    <LinearGradient
      colors={[colors.peach, colors.coral]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: 24, padding: 20, overflow: "hidden" }, shadows.raised]}
    >
      <View style={{ position: "absolute", right: -40, top: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.18)" }} />
      <View style={{ position: "absolute", right: 70, bottom: -70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.1)" }} />

      <View className="flex-row items-start justify-between">
        <View>
          <Text className="text-xs text-white/80">Coin balance</Text>
          <View className="flex-row items-baseline mt-1">
            <Text className="text-[38px] leading-[44px] font-extrabold text-white">{balance}</Text>
            <Text className="text-base font-semibold text-white/80 ml-1.5">coins</Text>
          </View>
        </View>
        <Coin size={44} />
      </View>

      <View className="flex-row mt-5 rounded-2xl bg-white/15 py-3">
        {[
          { label: "Earned", value: `+${earned}` },
          { label: "Redeemed", value: `−${redeemed}` },
          { label: "Expired", value: expired ? `−${expired}` : "0" },
        ].map((s, i) => (
          <View key={s.label} className={cn("flex-1 items-center", i > 0 && "border-l border-white/20")}>
            <Text className="text-base font-bold text-white">{s.value}</Text>
            <Text className="text-[11px] text-white/75 mt-0.5">{s.label}</Text>
          </View>
        ))}
      </View>
    </LinearGradient>
  );
}
