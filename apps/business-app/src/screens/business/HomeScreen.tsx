import React, { useState } from "react";
import { View } from "react-native";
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
  Avatar,
  Badge,
  Button,
  Card,
  HubStats,
  Icon,
  LinkButton,
  ListCard,
  ListRow,
  money,
  notYet,
  ProgressBar,
  Screen,
  Section,
  StatStrip,
  Text,
  type IconName,
} from "@sparkr/ui/components/kit";
import { ActionTile } from "@sparkr/ui/components/ProfileTabs";
import { DateTile } from "@sparkr/ui/components/DateTile";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { useWallet } from "../../context/WalletContext";
import { cn } from "@sparkr/ui/lib/utils";
import { useToast } from "@sparkr/ui/components/Toast";
import type { HomeScreenProps } from "../../navigation/businessTypes";

type Nav = HomeScreenProps["navigation"];

// Business home, laid out like the customer app's Me page: the owner's row pinned at the
// top (avatar, greeting, the bell), then the wallet balance, today in three figures, what
// needs attention, shortcuts, performance, what's coming up and what just happened. Everything
// is mock data from @sparkr/shared.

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

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const toast = useToast();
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
    <Screen hub sticky overlap={false} bandContent={<OwnerRow alertCount={actions.length} />}>
      <BalanceCard onTopUp={() => go.wallet(navigation)} />

      <OverviewCard />

      {actions.length > 0 ? (
        <Section title="Needs your attention">
          <View className="gap-3">
            {actions.map((item) => (
              <ActionCard
                key={item.id}
                item={item}
                onDone={() => dismiss(item.id)}
                onAnswer={(arrived) => {
                  dismiss(item.id);
                  if (arrived) toast.success("Seated", item.title);
                  else toast.info("Marked as no-show", "The slot is free again.");
                }}
                onOpen={() => openAction(item)}
              />
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Quick actions">
        <QuickActions navigation={navigation} />
      </Section>

      <Section title="Performance" subtitle="Last 7 days">
        <StatStrip items={mockPerformanceHighlights} />
      </Section>

      <Upcoming navigation={navigation} />

      <Section title="Recent activity">
        <RecentActivity />
      </Section>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Pinned row & overview
// ---------------------------------------------------------------------------

/** The page's pinned top, in place of a title: who's signed in, the greeting, and the bell. */
function OwnerRow({ alertCount }: { alertCount: number }) {
  return (
    <View className="flex-row items-center gap-3 py-1">
      <Avatar name={mockBusiness.ownerName} size={48} solid />
      <View className="flex-1">
        <Text className="text-[13px] text-textMuted">{greeting()},</Text>
        <Text className="text-xl font-bold" numberOfLines={1}>
          {mockBusiness.ownerFirstName}
        </Text>
      </View>
      <View>
        <Button
          variant="ghost"
          size="icon"
          className="w-11 h-11 rounded-full active:bg-muted"
          accessibilityLabel={`Notifications, ${alertCount} need attention`}
          onPress={() => notYet("Notifications")}
        >
          <Icon name="notifications-outline" size={24} color={colors.text} />
        </Button>
        {alertCount > 0 ? (
          <View pointerEvents="none" className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral items-center justify-center border-2 border-background">
            <Text className="text-[10px] font-bold text-white" style={{ lineHeight: 14 }}>
              {alertCount}
            </Text>
          </View>
        ) : null}
      </View>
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
        <Icon name="add" size={16} color={colors.white} />
        <Text>Top up</Text>
      </Button>
    </Card>
  );
}

/** Today in three figures, the same card every hub opens with. */
function OverviewCard() {
  return (
    <HubStats
      items={[
        { label: "Members", value: mockBusiness.memberCount.toLocaleString("en-US"), icon: "people", tone: "primary" },
        { label: "Check-ins\ntoday", value: String(mockBusinessOverview.checkInsToday), icon: "location", tone: "accent" },
        { label: "Bookings\ntoday", value: String(mockBusinessOverview.reservationsToday), icon: "calendar", tone: "warning" },
      ]}
    />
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

function ActionCard({ item, onDone, onAnswer, onOpen }: { item: ActionRequiredItem; onDone: () => void; onAnswer?: (arrived: boolean) => void; onOpen: () => void }) {
  return (
    <Card>
      <View className="flex-row">
        {/* A plain glyph; coral only while it's urgent, where the colour means something. */}
        <View className="mr-3 w-7 items-center pt-0.5">
          <Icon name={ACTION_ICONS[item.kind]} size={22} color={item.urgent ? colors.coral : colors.text} />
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
            <Button variant="outline" size="sm" onPress={() => (onAnswer ? onAnswer(false) : onDone())}>
              <Text>No-show</Text>
            </Button>
            <Button size="sm" onPress={() => (onAnswer ? onAnswer(true) : onDone())}>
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

/** Six shortcuts as the customer profile's action tiles, three to a row. */
function QuickActions({ navigation }: { navigation: Nav }) {
  const items: { label: string; icon: IconName; open: (n: Nav) => void }[] = [
    { label: "Campaign", icon: "megaphone-outline", open: go.campaigns },
    { label: "Deal", icon: "pricetag-outline", open: go.deals },
    { label: "Promo", icon: "chatbubble-ellipses-outline", open: go.sms },
    { label: "Scan QR", icon: "qr-code-outline", open: go.scan },
    { label: "Bookings", icon: "restaurant-outline", open: go.reservations },
    { label: "Events", icon: "ticket-outline", open: go.events },
  ];
  const rows = [items.slice(0, 3), items.slice(3)];

  return (
    <View className="gap-3">
      {rows.map((row, i) => (
        <View key={i} className="flex-row gap-3">
          {row.map((a) => (
            <ActionTile key={a.label} icon={a.icon} label={a.label} onPress={() => a.open(navigation)} />
          ))}
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Upcoming reservations & events
// ---------------------------------------------------------------------------

function Upcoming({ navigation }: { navigation: Nav }) {
  const [tab, setTab] = useState<"reservations" | "events">("reservations");

  return (
    <Section title="Coming up" action={<LinkButton label="See all" onPress={() => (tab === "reservations" ? go.reservations(navigation) : go.events(navigation))} />}>
      <SlidingTabs
        options={[
          ["reservations", `Reservations (${mockUpcomingReservations.length})`],
          ["events", `Events (${mockUpcomingEvents.length})`],
        ]}
        value={tab}
        onChange={setTab}
      />

      <ListCard className="mt-1">
        {tab === "reservations"
          ? mockUpcomingReservations.map((r, i) => <ReservationRow key={r.id} r={r} last={i === mockUpcomingReservations.length - 1} />)
          : mockUpcomingEvents.map((e, i) => <EventRow key={e.id} e={e} last={i === mockUpcomingEvents.length - 1} />)}
      </ListCard>
    </Section>
  );
}

/** The booking's time as a small block, the way an event leads with its date tile. */
function TimeTile({ time }: { time: string }) {
  const [clock, meridiem] = [time.replace(/ (AM|PM)$/, ""), time.match(/(AM|PM)$/)?.[0] ?? ""];
  return (
    <View className="items-center justify-center rounded-xl bg-muted" style={{ minWidth: 52, height: 44, paddingHorizontal: 6 }}>
      <Text className="text-[13px] font-extrabold" style={{ lineHeight: 18 }}>
        {clock}
      </Text>
      <Text className="text-[10px] font-bold tracking-[1px] text-textMuted" style={{ lineHeight: 12 }}>
        {meridiem}
      </Text>
    </View>
  );
}

function ReservationRow({ r, last }: { r: Reservation; last: boolean }) {
  return (
    <View className={cn("flex-row items-center py-3.5", !last && "border-b border-border")}>
      <View className="mr-3">
        <TimeTile time={r.time} />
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
          <DateTile date={e.date} tint />
        </View>
        <View className="flex-1">
          <Text className="font-semibold" numberOfLines={1}>
            {e.title}
          </Text>
          <Text className="text-[13px] text-textMuted mt-0.5">{e.when}</Text>
        </View>
        <Text className="font-bold">{money(e.ticketsSold * e.ticketPrice)}</Text>
      </View>
      <ProgressBar pct={pct} className="mt-3" />
      <Text className="text-xs text-textMuted mt-1.5">
        {e.ticketsSold} of {e.ticketsTotal} tickets sold · {money(e.ticketPrice)} each
      </Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Recent activity
// ---------------------------------------------------------------------------

// Plain outline glyphs: the title says what happened, the icon only helps the eye scan.
const ACTIVITY_ICON: Record<ActivityKind, IconName> = {
  check_in: "location-outline",
  voucher_sold: "gift-outline",
  review: "star-outline",
  member_joined: "person-add-outline",
  coins_redeemed: "cash-outline",
  influencer_post: "camera-outline",
  reservation: "calendar-outline",
};

function RecentActivity() {
  return (
    <ListCard>
      {mockRecentActivity.map((a, i) => (
        <ListRow
          key={a.id}
          icon={ACTIVITY_ICON[a.kind]}
          title={a.title}
          subtitle={a.detail}
          right={<Text className="text-xs text-textMuted">{a.time}</Text>}
          last={i === mockRecentActivity.length - 1}
        />
      ))}
    </ListCard>
  );
}
