import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import {
  mockActionRequired,
  mockBusiness,
  mockBusinessOverview,
  mockPerformanceHighlights,
  mockRecentActivity,
  mockUpcomingEvents,
  mockUpcomingReservations,
  type ActionRequiredItem,
  type ActivityKind,
  type BusinessEvent,
  type Reservation,
} from "@sparkr/shared";
import {
  ActionCircle,
  Avatar,
  Badge,
  Button,
  Card,
  GUTTER,
  IconCircle,
  IconTile,
  LinkButton,
  ListCard,
  money,
  notYet,
  ProgressBar,
  Screen,
  Section,
  Segmented,
  StatStrip,
  Text,
  tileTone,
  type IconName,
  type Tone,
  type JumpLink,
} from "../../components/business/kit";
import { useWallet } from "../../context/WalletContext";
import { cn } from "../../lib/utils";
import type { HomeScreenProps } from "../../navigation/businessTypes";

type Nav = HomeScreenProps["navigation"];

// Business home, laid out like the sample dashboard: blue band with the owner's avatar and
// greeting, a white balance card floating over its edge, an overview card of coloured
// circles, then what needs attention, shortcuts, performance, what's coming up and what
// just happened. Everything is mock data from @sparkr/shared.

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

// Deep links into a tab's stack. `initial: false` keeps the tab's hub underneath, so back
// returns to it.
const go = {
  campaigns: (n: Nav) => n.navigate("Marketing", { screen: "Campaigns", initial: false }),
  deals: (n: Nav) => n.navigate("Marketing", { screen: "Deals", initial: false }),
  sms: (n: Nav) => n.navigate("Marketing", { screen: "Messaging", initial: false }),
  scan: (n: Nav) => n.navigate("Customers", { screen: "CoinScanner", initial: false }),
  reservations: (n: Nav) => n.navigate("Bookings", { screen: "Reservations", initial: false }),
  events: (n: Nav) => n.navigate("Bookings", { screen: "Events", initial: false }),
  wallet: (n: Nav) => n.navigate("More", { screen: "Wallet", initial: false }),
};

// Jump links above the page; "attention" only shows while there is something to act on.
const HOME_LINKS: JumpLink[] = [
  { key: "attention", label: "Attention", icon: "alert-circle-outline" },
  { key: "quick", label: "Quick actions", icon: "flash-outline" },
  { key: "performance", label: "Performance", icon: "stats-chart-outline" },
  { key: "activity", label: "Activity", icon: "time-outline" },
  { key: "upcoming", label: "Coming up", icon: "calendar-outline" },
];

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const [dismissed, setDismissed] = useState(mockActionRequired);
  const { dues } = useWallet();
  // The campaign-payment nag clears itself once the payment has gone out of the wallet.
  const actions = dismissed.filter((a) => a.kind !== "campaign_payment" || dues.length > 0);

  const dismiss = (id: string) => setDismissed((list) => list.filter((a) => a.id !== id));
  const openAction = (item: ActionRequiredItem) => {
    if (item.kind === "arrival_check") go.reservations(navigation);
    // Both wallet nags are settled on the Wallet screen: top up, or pay what's due there.
    else if (item.kind === "wallet_low" || item.kind === "campaign_payment") go.wallet(navigation);
    else go.campaigns(navigation);
  };

  return (
    <Screen
      jumpLinks={HOME_LINKS.filter((l) => l.key !== "attention" || actions.length > 0)}
      hub
      eyebrow={`${greeting()},`}
      title={mockBusiness.ownerFirstName}
      headerRight={<HeaderRight alertCount={actions.length} />}
      hero={<BalanceCard onTopUp={() => go.wallet(navigation)} />}
    >
      <OverviewCard />

      {actions.length > 0 ? (
        <Section id="attention" title="Needs your attention" count={actions.length}>
          <View className="gap-3">
            {actions.map((item) => (
              <ActionCard key={item.id} item={item} onDone={() => dismiss(item.id)} onOpen={() => openAction(item)} />
            ))}
          </View>
        </Section>
      ) : null}

      <Section id="quick" title="Quick actions">
        <QuickActions navigation={navigation} />
      </Section>

      <Section id="performance" title="Performance" subtitle="Last 7 days">
        <StatStrip items={mockPerformanceHighlights} />
      </Section>

      <Upcoming navigation={navigation} />

      <Section id="activity" title="Recent activity">
        <RecentActivity />
      </Section>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Band & overview
// ---------------------------------------------------------------------------

function HeaderRight({ alertCount }: { alertCount: number }) {
  return (
    <View className="flex-row items-center gap-3 mb-1">
      <View>
        <Button
          variant="ghost"
          size="icon"
          className="w-11 h-11 bg-white/15 active:bg-white/25"
          accessibilityLabel={`Notifications, ${alertCount} need attention`}
          onPress={() => notYet("Notifications")}
        >
          <Ionicons name="notifications-outline" size={22} color={colors.white} />
        </Button>
        {alertCount > 0 ? (
          <View
            pointerEvents="none"
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-primaryDeep"
          >
            <Text className="text-[10px] font-bold text-white">{alertCount}</Text>
          </View>
        ) : null}
      </View>
      <Avatar name={mockBusiness.ownerName} size={48} tone="accent" ring />
    </View>
  );
}

function BalanceCard({ onTopUp }: { onTopUp: () => void }) {
  // Same wallet the Wallet screen spends from, so a top-up there shows up here.
  const { balance } = useWallet();
  return (
    <Card className="flex-row items-center">
      <View className="flex-1">
        <Text className="text-xs text-textMuted">Wallet balance</Text>
        <Text className="text-[28px] leading-9 font-extrabold mt-0.5">{money(balance, true)}</Text>
        <Text className="text-xs text-textMuted mt-0.5">
          {mockBusinessOverview.activeCampaigns} campaigns · {mockBusinessOverview.activeDeals} deals live
        </Text>
      </View>
      <Button size="sm" onPress={onTopUp}>
        <Ionicons name="add" size={16} color={colors.white} />
        <Text>Top up</Text>
      </Button>
    </Card>
  );
}

function OverviewCard() {
  const stats: { label: string; value: string; icon: IconName; tone: Tone }[] = [
    { label: "Members", value: mockBusiness.memberCount.toLocaleString("en-US"), icon: "people", tone: "primary" },
    { label: "Check-ins", value: String(mockBusinessOverview.checkInsToday), icon: "location", tone: "accent" },
    { label: "Bookings", value: String(mockBusinessOverview.reservationsToday), icon: "calendar", tone: "warning" },
    { label: "Rating", value: mockBusiness.googleRating.toFixed(1), icon: "star", tone: "success" },
  ];
  const top = mockPerformanceHighlights[0];

  return (
    <Card>
      <View className="flex-row items-start justify-between">
        <View>
          <Text className="font-bold text-base">Today at {mockBusiness.name}</Text>
          <Text className="text-xs text-textMuted mt-0.5">Live from your members and bookings</Text>
        </View>
        {top ? (
          <Text className={cn("text-lg font-extrabold", (top.changePct ?? 0) >= 0 ? "text-green" : "text-coral")}>
            {(top.changePct ?? 0) >= 0 ? "+" : ""}
            {top.changePct}%
          </Text>
        ) : null}
      </View>
      <View className="flex-row justify-between mt-5">
        {stats.map((s) => (
          <View key={s.label} className="items-center w-[23%]">
            <IconCircle icon={s.icon} tone={s.tone} size={50} />
            <Text className="text-base font-bold mt-2">{s.value}</Text>
            <Text className="text-[11px] text-textMuted" numberOfLines={1}>
              {s.label}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Action required
// ---------------------------------------------------------------------------

const ACTION_ICONS: Record<ActionRequiredItem["kind"], IconName> = {
  arrival_check: "time-outline",
  campaign_payment: "card-outline",
  post_review: "images-outline",
  applicants: "person-add-outline",
  wallet_low: "wallet-outline",
};

function ActionCard({ item, onDone, onOpen }: { item: ActionRequiredItem; onDone: () => void; onOpen: () => void }) {
  return (
    <Card>
      <View className="flex-row">
        <View className="mr-3">
          <IconTile icon={ACTION_ICONS[item.kind]} tone={item.urgent ? "warning" : "primary"} size={44} />
        </View>
        <View className="flex-1">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="font-semibold flex-1" numberOfLines={1}>
              {item.title}
            </Text>
            {item.deadline ? (
              <Text className={cn("text-xs font-semibold", item.urgent ? "text-coral" : "text-textMuted")}>{item.deadline}</Text>
            ) : null}
          </View>
          <Text className="text-[13px] text-textMuted mt-0.5 leading-[18px]">{item.detail}</Text>
        </View>
      </View>

      <View className="flex-row justify-end gap-2 mt-3">
        {item.kind === "arrival_check" ? (
          // Feature 16 arrival check: answer it right here.
          <>
            <Button variant="outline" size="sm" onPress={onDone}>
              <Text>No-show</Text>
            </Button>
            <Button size="sm" onPress={onDone}>
              <Text>Arrived</Text>
            </Button>
          </>
        ) : (
          <Button size="sm" onPress={onOpen}>
            <Text>{item.cta}</Text>
          </Button>
        )}
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Quick actions
// ---------------------------------------------------------------------------

function QuickActions({ navigation }: { navigation: Nav }) {
  const items: { label: string; icon: IconName; open: (n: Nav) => void }[] = [
    { label: "Campaign", icon: "megaphone", open: go.campaigns },
    { label: "Deal", icon: "pricetag", open: go.deals },
    { label: "SMS", icon: "chatbubble-ellipses", open: go.sms },
    { label: "Scan QR", icon: "qr-code", open: go.scan },
    { label: "Bookings", icon: "restaurant", open: go.reservations },
    { label: "Events", icon: "ticket", open: go.events },
  ];

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: GUTTER - 4, gap: 6 }}>
      {items.map((a, i) => (
        <View key={a.label} style={{ width: 72 }}>
          <ActionCircle icon={a.icon} label={a.label} tone={tileTone(i)} onPress={() => a.open(navigation)} />
        </View>
      ))}
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Upcoming reservations & events
// ---------------------------------------------------------------------------

function Upcoming({ navigation }: { navigation: Nav }) {
  const [tab, setTab] = useState<"reservations" | "events">("reservations");

  return (
    <Section
      id="upcoming"
      title="Coming up"
      action={<LinkButton label="See all" onPress={() => (tab === "reservations" ? go.reservations(navigation) : go.events(navigation))} />}
    >
      <Segmented
        options={[
          ["reservations", `Reservations (${mockUpcomingReservations.length})`],
          ["events", `Events (${mockUpcomingEvents.length})`],
        ]}
        value={tab}
        onChange={setTab}
        className="mb-4"
      />

      <ListCard>
        {tab === "reservations"
          ? mockUpcomingReservations.map((r, i) => <ReservationRow key={r.id} r={r} last={i === mockUpcomingReservations.length - 1} />)
          : mockUpcomingEvents.map((e, i) => <EventRow key={e.id} e={e} last={i === mockUpcomingEvents.length - 1} />)}
      </ListCard>
    </Section>
  );
}

function ReservationRow({ r, last }: { r: Reservation; last: boolean }) {
  return (
    <View className={cn("flex-row items-center py-3.5", !last && "border-b border-border")}>
      <View className="w-14 h-14 rounded-2xl bg-primaryTint items-center justify-center mr-3">
        <Text className="font-bold text-primaryDeep">{r.time.replace(/ (AM|PM)$/, "")}</Text>
        <Text className="text-[10px] text-primaryDeep">{r.time.match(/(AM|PM)$/)?.[0]}</Text>
      </View>
      <View className="flex-1">
        <View className="flex-row items-center gap-1.5 flex-wrap">
          <Text className="font-semibold">{r.guestName}</Text>
          {r.vip ? <Badge label="VIP" tone="accent" /> : null}
        </View>
        <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
          Party of {r.partySize}
          {r.note ? ` · ${r.note}` : ""}
        </Text>
      </View>
      {r.deposit ? <Text className="font-bold text-green ml-2">{money(r.deposit)}</Text> : null}
    </View>
  );
}

function EventRow({ e, last }: { e: BusinessEvent; last: boolean }) {
  const pct = Math.round((e.ticketsSold / e.ticketsTotal) * 100);
  return (
    <View className={cn("py-3.5", !last && "border-b border-border")}>
      <View className="flex-row items-center">
        <View className="mr-3">
          <IconTile icon="ticket" tone="accent" size={44} />
        </View>
        <View className="flex-1">
          <Text className="font-semibold">{e.title}</Text>
          <Text className="text-[13px] text-textMuted mt-0.5">{e.when}</Text>
        </View>
        <Text className="font-bold">{money(e.ticketsSold * e.ticketPrice)}</Text>
      </View>
      <ProgressBar pct={pct} tone="accent" className="mt-3" />
      <Text className="text-xs text-textMuted mt-1.5">
        {e.ticketsSold} of {e.ticketsTotal} tickets sold · {money(e.ticketPrice)} each
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Recent activity
// ---------------------------------------------------------------------------

const ACTIVITY: Record<ActivityKind, { icon: IconName; tone: Tone }> = {
  check_in: { icon: "location", tone: "primary" },
  voucher_sold: { icon: "gift", tone: "accent" },
  review: { icon: "star", tone: "accent" },
  member_joined: { icon: "person-add", tone: "success" },
  coins_redeemed: { icon: "cash", tone: "warning" },
  influencer_post: { icon: "camera", tone: "primary" },
  reservation: { icon: "calendar", tone: "success" },
};

function RecentActivity() {
  return (
    <ListCard>
      {mockRecentActivity.map((a, i) => {
        const k = ACTIVITY[a.kind];
        return (
          <View key={a.id} className={cn("flex-row items-center py-3.5", i < mockRecentActivity.length - 1 && "border-b border-border")}>
            <View className="mr-3">
              <IconTile icon={k.icon} tone={k.tone} size={44} />
            </View>
            <View className="flex-1">
              <Text className="font-semibold" numberOfLines={1}>
                {a.title}
              </Text>
              <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
                {a.detail}
              </Text>
            </View>
            <Text className="text-xs text-textMuted ml-2">{a.time}</Text>
          </View>
        );
      })}
    </ListCard>
  );
}
