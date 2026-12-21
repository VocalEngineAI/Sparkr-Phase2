import React from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { type CustomerActivity, type CustomerCoinEntry } from "@sparkr/shared";
import { Avatar, Badge, Card, EmptyState, ListCard, ListRow, money, Screen, Section, Text, type IconName, type Tone } from "@sparkr/ui/components/kit";
import { DetailRows } from "@sparkr/ui/components/DetailRows";
import { Coin } from "@sparkr/ui/components/Coin";
import { useCustomers } from "../../../context/CustomersContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// One member's record: the avatar and name, their facts as a details table (contact,
// birthday, how and when they joined, SMS consent), then their coins: a white balance card
// with lifetime earned / redeemed / expired, and the coin history as flat rows by month with
// a plain glyph each (green only where coins came in). Visits and other activity are listed
// separately below. SMS / MMS isn't sent per member: messages go to a whole segment
// (Customer Segments); the consent line here just shows whether this member receives them.

const SOURCE = {
  app: "Sparkr app",
  nfc: "NFC tap",
  import: "CSV import",
  influencer: "Influencer link",
} as const;

const COIN_KIND: Record<CustomerCoinEntry["kind"], { icon: IconName; tone?: Tone; sign: 1 | -1 }> = {
  earn: { icon: "add-circle-outline", tone: "success", sign: 1 },
  bonus: { icon: "gift-outline", tone: "success", sign: 1 },
  redeem: { icon: "receipt-outline", sign: -1 },
  expire: { icon: "hourglass-outline", sign: -1 },
};

/** The activity kinds shown on a member's page (coin movements live in Coin history), with their glyphs. */
const ACTIVITY_ICON: Partial<Record<CustomerActivity["kind"], IconName>> = {
  visit: "location-outline",
  joined: "person-add-outline",
  voucher: "ticket-outline",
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

  return (
    <Screen jumpLinks={[{ key: "details", label: "Details", icon: "person-outline" }, { key: "coins", label: "Coins", icon: "star-outline" }, { key: "activity", label: "Activity", icon: "time-outline" }]}>
      <View className="items-center">
        <Avatar name={c.name} size={80} />
        <Text className="text-2xl font-extrabold mt-3">{c.name}</Text>
        <View className="mt-2">
          <Badge label={c.smsOptIn ? "SMS opted in" : "No SMS consent"} tone={c.smsOptIn ? "success" : "neutral"} />
        </View>
      </View>

      <Section id="details" title="Details">
        <DetailRows
          rows={[
            ["Phone", c.phone || "–"],
            ["Email", c.email || "–"],
            ["Birthday", c.birthday && c.birthday !== "—" ? c.birthday : "–"],
            ["Member since", c.joined],
            ["Joined via", SOURCE[c.source]],
            ["Visits", String(c.visits)],
            ["Last visit", c.lastVisit && c.lastVisit !== "—" ? c.lastVisit : "–"],
          ]}
        />
      </Section>

      <Section id="coins" title="Coins">
        <CoinCard balance={c.coins} {...totals} />
        {coins.length === 0 ? (
          <EmptyState icon="star-outline" title="No coins yet" />
        ) : (
          <View className="gap-5 mt-5">
            {months.map(([month, entries]) => (
              <View key={month}>
                <Text className="text-xs font-bold text-textMuted uppercase tracking-[1px]">{month}</Text>
                <ListCard>
                  {entries.map((e, i) => {
                    const k = COIN_KIND[e.kind];
                    const inward = k.sign > 0;
                    return (
                      <ListRow
                        key={e.id}
                        icon={k.icon}
                        iconTone={k.tone}
                        title={entryTitle(e)}
                        subtitle={e.date}
                        chevron={false}
                        last={i === entries.length - 1}
                        right={
                          // Coins in green with a plus; coins out in plain ink, like spend in the Wallet.
                          <View className="flex-row items-center gap-1">
                            <Text className={cn("text-[15px] font-bold", inward ? "text-green" : "text-text")}>
                              {inward ? "+" : "−"}
                              {e.coins}
                            </Text>
                            <Coin size={14} />
                          </View>
                        }
                      />
                    );
                  })}
                </ListCard>
              </View>
            ))}
          </View>
        )}
      </Section>

      <Section id="activity" title="Visits & activity">
        {activity.length === 0 ? (
          <EmptyState icon="time-outline" title="No visits yet" />
        ) : (
          <ListCard>
            {activity.map((a, i) => (
              <ListRow key={a.id} icon={ACTIVITY_ICON[a.kind]!} title={a.detail} right={<Text className="text-xs text-textMuted">{a.time}</Text>} chevron={false} last={i === activity.length - 1} />
            ))}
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

/** The member's balance as the one highlight card, with lifetime totals in a row beneath. */
function CoinCard({ balance, earned, redeemed, expired }: { balance: number; earned: number; redeemed: number; expired: number }) {
  return (
    <Card>
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xs text-textMuted">Coin balance</Text>
          <View className="flex-row items-baseline mt-0.5">
            <Text className="text-[34px] leading-[42px] font-extrabold">{balance}</Text>
            <Text className="text-base font-semibold text-textMuted ml-1.5">coins</Text>
          </View>
        </View>
        <Coin size={44} />
      </View>
      <View className="flex-row mt-4 pt-3 border-t border-border">
        {[
          { label: "Earned", value: `+${earned}`, color: colors.green },
          { label: "Redeemed", value: `−${redeemed}`, color: colors.text },
          { label: "Expired", value: expired ? `−${expired}` : "0", color: colors.text },
        ].map((s) => (
          <View key={s.label} className="flex-1 items-center">
            <Text className="text-base font-bold" style={{ color: s.color }}>
              {s.value}
            </Text>
            <Text className="text-[11px] text-textMuted mt-0.5">{s.label}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}
