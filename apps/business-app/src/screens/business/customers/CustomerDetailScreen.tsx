import React, { useState } from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, shadows } from "@sparkr/ui";
import {
  mockCustomerActivity,
  mockCustomerCoinHistory,
  mockCustomers,
  type Customer,
  type CustomerActivity,
  type CustomerCoinEntry,
} from "@sparkr/shared";
import {
  Badge,
  Card,
  EmptyState,
  IconCircle,
  ListCard,
  ListRow,
  money,
  Screen,
  Section,
  Segmented,
  StatGrid,
  Text,
  toneColors,
  type IconName,
  type Tone,
} from "../../../components/business/kit";
import { Coin } from "../../../components/business/Coin";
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

const ACTIVITY_ICON: Partial<Record<CustomerActivity["kind"], { icon: IconName; tone: Tone }>> = {
  visit: { icon: "location", tone: "primary" },
  joined: { icon: "person-add", tone: "success" },
  voucher: { icon: "ticket", tone: "accent" },
};

type Filter = "all" | "in" | "out";

export default function CustomerDetailScreen({ route }: CustomersScreenProps<"CustomerDetail">) {
  const c = mockCustomers.find((x) => x.id === route.params.customerId);
  const [filter, setFilter] = useState<Filter>("all");
  if (!c) return <EmptyState icon="person-outline" title="Member not found" />;

  // Coin movements are shown in the coin timeline, so only the rest goes under Activity.
  const activity = mockCustomerActivity.filter((a) => a.customer === c.name && ACTIVITY_ICON[a.kind]);
  const coins = withBalances(c, mockCustomerCoinHistory.filter((e) => e.customerId === c.id));
  const totals = {
    earned: coins.filter((e) => COIN_KIND[e.kind].sign > 0).reduce((n, e) => n + e.coins, 0),
    redeemed: coins.filter((e) => e.kind === "redeem").reduce((n, e) => n + e.coins, 0),
    expired: coins.filter((e) => e.kind === "expire").reduce((n, e) => n + e.coins, 0),
  };
  const shown = coins.filter((e) => (filter === "all" ? true : filter === "in" ? COIN_KIND[e.kind].sign > 0 : COIN_KIND[e.kind].sign < 0));
  const months = groupByMonth(shown);

  const initials = c.name
    .split(" ")
    .map((w) => w[0])
    .join("");

  return (
    <Screen jumpLinks={[{ key: "coins", label: "Coins", icon: "star-outline" }, { key: "contact", label: "Contact", icon: "call-outline" }, { key: "notes", label: "Notes", icon: "create-outline" }, { key: "activity", label: "Activity", icon: "time-outline" }]}>
      <View className="items-center">
        <View className="w-20 h-20 rounded-full bg-primaryDeep items-center justify-center">
          <Text className="text-2xl font-bold text-white">{initials}</Text>
        </View>
        <Text className="text-2xl font-extrabold mt-3">{c.name}</Text>
        <View className="flex-row items-center gap-2 mt-1.5">
          <Badge label={c.smsOptIn ? "SMS opted in" : "No SMS consent"} tone={c.smsOptIn ? "success" : "neutral"} />
        </View>
        <Text className="text-xs text-textMuted mt-2">
          {SOURCE[c.source]} · member since {c.joined}
        </Text>
      </View>

      <CoinCard balance={c.coins} {...totals} />

<<<<<<< HEAD
      <Button onPress={() => notYet("Adjust coins", "Add or remove coins with a reason; every change is logged.")}>
        <Ionicons name="swap-vertical" size={16} color={colors.onPrimary} />
        <Text>Adjust coins</Text>
      </Button>

      <Section id="coins" title="Coin history">
=======
      <Section title="Coin history">
>>>>>>> b5ed81bcc303e9312950be883d2085922d8b7268
        {coins.length === 0 ? (
          <Text className="text-sm text-textMuted">No coin activity yet.</Text>
        ) : (
          <>
            <Segmented
              options={[
                ["all", "All"],
                ["in", "Earned"],
                ["out", "Used & expired"],
              ]}
              value={filter}
              onChange={setFilter}
              className="mb-4"
            />
            {months.length === 0 ? (
              <Text className="text-sm text-textMuted">Nothing here yet.</Text>
            ) : (
              <View className="gap-5">
                {months.map(([month, entries]) => (
                  <View key={month}>
                    <View className="flex-row items-center justify-between mb-2 px-1">
                      <Text className="text-xs font-bold text-textMuted uppercase tracking-[1px]">{month}</Text>
                      <MonthNet entries={entries} />
                    </View>
                    <Card className="py-1.5">
                      {entries.map((e, i) => (
                        <CoinRow key={e.id} e={e} last={i === entries.length - 1} />
                      ))}
                    </Card>
                  </View>
                ))}
              </View>
            )}
            <Text className="text-xs text-textMuted mt-3 leading-4">
              1 coin = $1 at Tang Sushie. Coins expire 12 months after they're earned, with an SMS reminder first.
            </Text>
          </>
        )}
      </Section>

      <StatGrid
        items={[
          { label: "Visits", value: String(c.visits), hint: `Last: ${c.lastVisit}` },
          { label: "12-month spend", value: money(c.spend12m) },
          { label: "Average visit", value: money(c.visits ? c.spend12m / c.visits : 0) },
          { label: "Birthday", value: c.birthday },
        ]}
      />

      <Section id="contact" title="Contact">
        <ListCard>
          <ListRow icon="call-outline" title={c.phone} subtitle="Used for SMS only, never shown on the card" chevron={false} />
          <ListRow icon="mail-outline" title={c.email} chevron={false} last />
        </ListCard>
      </Section>

<<<<<<< HEAD
      {c.notes ? (
        <Section id="notes" title="Notes">
          <Text className="text-sm leading-5">{c.notes}</Text>
        </Section>
      ) : null}

=======
>>>>>>> b5ed81bcc303e9312950be883d2085922d8b7268
      {activity.length ? (
        <Section id="activity" title="Visits & activity">
          <ListCard>
            {activity.map((a, i) => {
              const k = ACTIVITY_ICON[a.kind]!;
              return <ListRow key={a.id} icon={k.icon} iconTone={k.tone} title={a.detail} subtitle={a.time} chevron={false} last={i === activity.length - 1} />;
            })}
          </ListCard>
        </Section>
      ) : null}
    </Screen>
  );
}

type CoinEntryWithBalance = CustomerCoinEntry & { balance: number };

/** Running balance after each entry, walking back from today's balance (entries are newest first). */
function withBalances(c: Customer, entries: CustomerCoinEntry[]): CoinEntryWithBalance[] {
  let balance = c.coins;
  return entries.map((e) => {
    const row = { ...e, balance };
    balance -= COIN_KIND[e.kind].sign * e.coins;
    return row;
  });
}

function groupByMonth(entries: CoinEntryWithBalance[]) {
  const groups: [string, CoinEntryWithBalance[]][] = [];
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

/** Balance card: same gradient-card language as the Wallet, in brand blue with a peach coin. */
function CoinCard({ balance, earned, redeemed, expired }: { balance: number; earned: number; redeemed: number; expired: number }) {
  return (
    <LinearGradient
      colors={[colors.primary, colors.deepBlue]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: 24, padding: 20, overflow: "hidden" }, shadows.raised]}
    >
      <View style={{ position: "absolute", right: -40, top: -50, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(255,255,255,0.14)" }} />
      <View style={{ position: "absolute", right: 70, bottom: -70, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.08)" }} />
      <View style={{ position: "absolute", left: "46%", top: 18, width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: colors.peach }} />

      <View className="flex-row items-start justify-between">
        <View>
          <Text className="text-xs text-white/80">Coin balance</Text>
          <View className="flex-row items-baseline mt-1">
            <Text className="text-[38px] leading-[44px] font-extrabold text-white">{balance}</Text>
            <Text className="text-base font-semibold text-white/80 ml-1.5">coins</Text>
          </View>
          <Text className="text-xs text-white/80">Worth {money(balance)} at Tang Sushie</Text>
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

/** "+18 net" chip beside each month heading. */
function MonthNet({ entries }: { entries: CustomerCoinEntry[] }) {
  const net = entries.reduce((n, e) => n + COIN_KIND[e.kind].sign * e.coins, 0);
  if (net === 0) return null;
  return (
    <Text className={cn("text-xs font-semibold", net > 0 ? "text-green" : "text-coral")}>
      {net > 0 ? "+" : "−"}
      {Math.abs(net)} net
    </Text>
  );
}

/** One timeline entry: tinted icon on a connecting line, what happened, amount pill and balance after. */
function CoinRow({ e, last }: { e: CoinEntryWithBalance; last: boolean }) {
  const k = COIN_KIND[e.kind];
  const tone = toneColors(k.tone);
  const detail = [e.date, e.branch, e.kind !== "bonus" ? e.note : undefined].filter(Boolean).join(" · ");
  return (
    <View className="flex-row">
      <View className="items-center w-10 mr-3">
        <View className="py-2.5">
          <IconCircle icon={k.icon} tone={k.tone} size={36} />
        </View>
        {last ? null : <View className="flex-1 w-0.5 -my-1 bg-border rounded-full" />}
      </View>
      <View className={cn("flex-1 flex-row items-center py-3", !last && "border-b border-border")}>
        <View className="flex-1 pr-3">
          <Text className="font-semibold text-[15px]" numberOfLines={1}>
            {entryTitle(e)}
          </Text>
          <Text className="text-xs text-textMuted mt-0.5" numberOfLines={2}>
            {detail}
          </Text>
        </View>
        <View className="items-end">
          <View className="flex-row items-center gap-1 rounded-full px-2.5 py-1" style={{ backgroundColor: tone.bg }}>
            <Text className="text-[13px] font-bold" style={{ color: tone.fg }}>
              {k.sign > 0 ? "+" : "−"}
              {e.coins}
            </Text>
            <Coin size={13} />
          </View>
          <Text className="text-[11px] text-textMuted mt-1">Balance {e.balance}</Text>
        </View>
      </View>
    </View>
  );
}
