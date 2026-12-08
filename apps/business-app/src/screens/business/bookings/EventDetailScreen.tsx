import React, { useState } from "react";
import { Alert, Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, shadows } from "@sparkr/ui";
import {
  mockEventInfluencers,
  mockPromoCodes,
  mockTickets,
} from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  InfoBanner,
  LinkButton,
  money,
  notYet,
  ProgressBar,
  Screen,
  Section,
  StatGrid,
  SwitchRow,
  Text,
  type JumpLink,
} from "../../../components/business/kit";
import {
  countdown,
  eventPhase,
  moneyOf,
  salesState,
  soldPct,
  SPARKR_TICKET_FEE,
  timeRange,
} from "../../../components/business/events/common";
import {
  DateTile,
  StatusChip,
} from "../../../components/business/events/EventCard";
import { useToast } from "../../../components/business/Toast";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { useBookings } from "../../../context/BookingsContext";
import MapPreview from "../../../components/business/map/MapPreview";

// One event: a header card (date tile, title, time, venue, status and countdown), the action
// for where it is (publish a draft; scan tickets and share the link while it's on sale), then
// sales, where the money goes (gross → Sparkr's 10% → influencer commission → yours), the
// guest list with check-ins, location, promo codes and influencer promotion.
// A past event is a read-only record: nothing to publish, scan, add or toggle.

const GUESTS_SHOWN = 5;

export default function EventDetailScreen({
  route,
  navigation,
}: BookingsScreenProps<"EventDetail">) {
  const { events, updateEvent } = useBookings();
  const toast = useToast();
  const e = events.find((x) => x.id === route.params.eventId);
  const [promoteOpen, setPromoteOpen] = useState(
    mockEventInfluencers.some((i) => i.eventId === e?.id),
  );

  if (!e) return <EmptyState icon="ticket-outline" title="Event not found" />;

  const phase = eventPhase(e);
  const past = phase === "past";
  const draft = phase === "draft";
  const codes = mockPromoCodes.filter((p) => p.eventId === e.id);
  const influencers = mockEventInfluencers.filter((i) => i.eventId === e.id);
  const guests = mockTickets.filter((t) => t.eventId === e.id);
  const commission = influencers.reduce(
    (n, i) => n + i.ticketsSold * i.commissionPerTicket,
    0,
  );
  const m = moneyOf(e, commission);
  const left = Math.max(0, e.ticketsTotal - e.ticketsSold);
  const link = `https://sparkr.app/e/${e.id}`;

  const publish = () =>
    Alert.alert(
      "Publish event?",
      `${e.ticketsTotal} tickets at ${money(e.ticketPrice)}. Sparkr's 10% fee is ${money(e.ticketPrice * SPARKR_TICKET_FEE, true)} per ticket. The event appears in the customer app right away.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Publish",
          onPress: () => {
            updateEvent(e.id, { status: "published" });
            toast.success(
              "Event published",
              "Tickets are on sale in the customer app.",
            );
          },
        },
      ],
    );

  const share = () =>
    Share.share({
      message: `${e.title} · ${e.when} at ${e.venue}. Get tickets on Sparkr: ${link}`,
      url: link,
    }).catch(() => {});

  return (
    <Screen
      jumpLinks={(
        [
          { key: "sales", label: "Sales", icon: "stats-chart-outline" },
          { key: "money", label: "Money", icon: "cash-outline" },
          { key: "guests", label: "Guests", icon: "people-outline" },
          { key: "location", label: "Location", icon: "location-outline" },
          { key: "promos", label: "Promo codes", icon: "pricetag-outline" },
          { key: "influencers", label: "Influencers", icon: "megaphone-outline" },
        ] as JumpLink[]
      ).filter((l) => !draft || l.key === "sales" || l.key === "location" || l.key === "promos")}
    >
      {/* Header card */}
      <View style={[shadows.card, { borderRadius: radii.card }]}>
        <View
          style={{
            borderRadius: radii.card,
            overflow: "hidden",
            backgroundColor: colors.surface,
            flexDirection: "row",
          }}
        >
          <DateTile e={e} size={80} />
          <View className="flex-1 p-4">
            <View className="flex-row items-center justify-between gap-2">
              <StatusChip e={e} />
              <Text className="text-[11px] font-semibold text-textMuted">
                {countdown(e)}
              </Text>
            </View>
            <Text className="text-lg font-extrabold mt-2">{e.title}</Text>
            <View className="flex-row items-center gap-1.5 mt-1">
              <Ionicons
                name="time-outline"
                size={13}
                color={colors.textMuted}
              />
              <Text className="text-xs text-textMuted">{timeRange(e)}</Text>
            </View>
            <View className="flex-row items-center gap-1.5 mt-0.5">
              <Ionicons
                name="location-outline"
                size={13}
                color={colors.textMuted}
              />
              <Text className="text-xs text-textMuted flex-1">{e.venue}</Text>
            </View>
          </View>
        </View>
      </View>

      {e.description ? (
        <Text className="text-sm leading-5">{e.description}</Text>
      ) : null}

      {draft ? (
        <View className="gap-2">
          <Button size="lg" onPress={publish}>
            <Ionicons
              name="paper-plane-outline"
              size={18}
              color={colors.onPrimary}
            />
            <Text>Publish and start selling</Text>
          </Button>
          <Text className="text-xs text-textMuted text-center">
            Drafts are private. Customers can't see this event yet.
          </Text>
        </View>
      ) : past ? (
        <InfoBanner
          icon="lock-closed-outline"
          text="This event has ended. It's kept as a record of sales and check-ins and can't be edited."
        />
      ) : (
        <View className="flex-row gap-2">
          <Button
            size="lg"
            className="flex-1"
            onPress={() =>
              navigation.navigate("TicketScanner", { eventId: e.id })
            }
          >
            <Ionicons
              name="qr-code-outline"
              size={18}
              color={colors.onPrimary}
            />
            <Text>Scan tickets</Text>
          </Button>
          <Button
            size="lg"
            variant="secondary"
            className="px-5"
            onPress={share}
            accessibilityLabel="Share the event link"
          >
            <Ionicons
              name="share-outline"
              size={18}
              color={colors.primaryDeep}
            />
            <Text>Share</Text>
          </Button>
        </View>
      )}

      {draft ? (
        <Section id="sales" title="Tickets">
          <StatGrid
            items={[
              {
                label: "On sale",
                value: String(e.ticketsTotal),
                hint: `at ${money(e.ticketPrice)} each`,
              },
              {
                label: "If it sells out",
                value: money(
                  e.ticketsTotal * e.ticketPrice * (1 - SPARKR_TICKET_FEE),
                ),
                hint: "Yours after Sparkr's 10%",
                tone: "success",
              },
            ]}
          />
        </Section>
      ) : (
        <Section id="sales" title={past ? "How it went" : "Sales"}>
          <StatGrid
            items={[
              {
                label: "Tickets sold",
                value: String(e.ticketsSold),
                hint: `of ${e.ticketsTotal}`,
              },
              past
                ? {
                    label: "Came",
                    value: String(e.checkedIn),
                    hint: e.ticketsSold
                      ? `${Math.round((e.checkedIn / e.ticketsSold) * 100)}% showed up`
                      : undefined,
                  }
                : {
                    label: "Still to sell",
                    value: String(left),
                    hint:
                      left === 0
                        ? "Sold out"
                        : `${money(left * e.ticketPrice)} more possible`,
                  },
            ]}
          />
          {past || draft ? null : (
            <Text className="text-xs text-textMuted mt-3">
              {left === 0
                ? "Sold out. Sales stopped automatically."
                : `Sales stop automatically at ${e.ticketsTotal} tickets and the event shows Sold out.`}
            </Text>
          )}
        </Section>
      )}

      {draft ? null : (
        <Section id="money" title="Where the money goes">
          <View>
            <MoneyRow
              label={`Ticket sales (${e.ticketsSold} × ${money(e.ticketPrice)})`}
              value={money(m.gross)}
            />
            <MoneyRow
              label="Sparkr fee (10%)"
              value={`– ${money(m.fee)}`}
              muted
            />
            {commission ? (
              <MoneyRow
                label="Influencer commission"
                value={`– ${money(commission)}`}
                muted
              />
            ) : null}
            <MoneyRow
              label={past ? "You received" : "You receive"}
              value={money(m.net)}
              strong
              last
            />
          </View>
          <Text className="text-xs text-textMuted mt-2">
            Paid to your bank through Stripe Connect.
          </Text>
        </Section>
      )}

      {draft ? null : (
        <Section
          id="guests"
          title="Guest list"
          count={e.ticketsSold}
          action={
            past ? undefined : (
              <LinkButton
                label="Check in"
                onPress={() =>
                  navigation.navigate("TicketScanner", { eventId: e.id })
                }
              />
            )
          }
        >
          {past || e.checkedIn > 0 ? (
            <View className="mb-3">
              <View className="flex-row justify-between mb-1.5">
                <Text className="text-xs text-textMuted">
                  Checked in at the door
                </Text>
                <Text className="text-xs font-bold">
                  {e.checkedIn} of {e.ticketsSold}
                </Text>
              </View>
              <ProgressBar
                pct={e.ticketsSold ? (e.checkedIn / e.ticketsSold) * 100 : 0}
                tone="success"
              />
            </View>
          ) : null}
          {guests.length === 0 ? (
            <Text className="text-sm text-textMuted">
              No tickets sold yet. Buyers show up here with their ticket.
            </Text>
          ) : (
            <View>
              {guests.slice(0, GUESTS_SHOWN).map((t, i, list) => (
                <View
                  key={t.code}
                  className={`flex-row items-center py-3 ${i < list.length - 1 ? "border-b border-border" : ""}`}
                >
                  <Avatar
                    name={t.holder}
                    size={38}
                    tone={t.status === "used" ? "success" : "primary"}
                  />
                  <View className="flex-1 ml-3">
                    <Text className="text-sm font-semibold">{t.holder}</Text>
                    <Text className="text-xs text-textMuted" numberOfLines={1}>
                      {[
                        t.boughtAt ? `Bought ${t.boughtAt}` : null,
                        t.promoCode ? `code ${t.promoCode}` : null,
                        t.referredBy ? `via ${t.referredBy}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                  {t.status === "used" ? (
                    <Badge
                      label={`In ${t.usedAt ?? ""}`.trim()}
                      tone="success"
                      icon="checkmark"
                    />
                  ) : (
                    <Badge label={past ? "Didn't come" : "Not in yet"} />
                  )}
                </View>
              ))}
              {e.ticketsSold > Math.min(guests.length, GUESTS_SHOWN) ? (
                <Text className="text-xs text-textMuted mt-2">
                  Showing the latest {Math.min(guests.length, GUESTS_SHOWN)} of{" "}
                  {e.ticketsSold} tickets.
                </Text>
              ) : null}
            </View>
          )}
        </Section>
      )}

      {e.address ? (
        <Section id="location" title="Location">
          <MapPreview address={e.address} />
        </Section>
      ) : null}

      <Section
        id="promos"
        title="Promo codes"
        action={
          past ? undefined : (
            <LinkButton
              label="Add"
              onPress={() =>
                notYet(
                  "New promo code",
                  "Percent or fixed amount off, a use limit and an expiry date.",
                )
              }
            />
          )
        }
      >
        {codes.length === 0 ? (
          <Text className="text-sm text-textMuted">
            {past
              ? "No promo codes were used."
              : "No promo codes yet. Add one to reward members or early buyers."}
          </Text>
        ) : (
          <View>
            {codes.map((p) => (
              <View key={p.id} className="py-2.5">
                <View className="flex-row items-center">
                  <View className="rounded-lg px-2 py-1 bg-goldTint mr-3">
                    <Text
                      className="text-xs font-extrabold tracking-[1px]"
                      style={{ color: colors.text }}
                    >
                      {p.code}
                    </Text>
                  </View>
                  <Text
                    className="text-xs text-textMuted flex-1"
                    numberOfLines={1}
                  >
                    {p.discountType === "percent"
                      ? `${p.amount}% off`
                      : `${money(p.amount)} off`}{" "}
                    · until {p.expires}
                  </Text>
                  <Text className="text-xs font-bold">
                    {p.uses}/{p.limit}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Section>

      <Section id="influencers" title="Influencer promotion">
        {past || draft ? null : (
          <View className="mb-2">
            <SwitchRow
              icon="megaphone-outline"
              title="Open to influencers"
              description="Influencers share a unique code or link and earn commission on each ticket sold."
              value={promoteOpen}
              onValueChange={(v) => {
                setPromoteOpen(v);
                toast.info(
                  v ? "Open to influencers" : "Closed to new influencers",
                  v
                    ? "Influencers can now ask to promote this event."
                    : "Influencers already promoting keep their codes.",
                );
              }}
              last
            />
          </View>
        )}
        {draft ? (
          <Text className="text-sm text-textMuted">
            Publish the event first, then open it to influencers.
          </Text>
        ) : past && influencers.length === 0 ? (
          <Text className="text-sm text-textMuted">
            No influencers promoted this event.
          </Text>
        ) : promoteOpen || past ? (
          influencers.length === 0 ? (
            <Text className="text-sm text-textMuted">
              No influencers have joined yet.
            </Text>
          ) : (
            <View>
              {influencers.map((i, idx) => (
                <View
                  key={i.id}
                  className={`flex-row items-center py-3 ${idx < influencers.length - 1 ? "border-b border-border" : ""}`}
                >
                  <Avatar
                    name={i.handle.replace("@", "")}
                    size={38}
                    tone="accent"
                  />
                  <View className="flex-1 ml-3">
                    <Text className="text-sm font-semibold">{i.handle}</Text>
                    <Text className="text-xs text-textMuted">
                      Code {i.code} · {money(i.commissionPerTicket)} a ticket
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-sm font-bold">
                      {i.ticketsSold} sold
                    </Text>
                    <Text className="text-xs text-textMuted">
                      {money(i.ticketsSold * i.commissionPerTicket)} earned
                    </Text>
                  </View>
                </View>
              ))}
              <Text className="text-xs text-textMuted mt-2">
                {influencers.reduce((n, i) => n + i.ticketsSold, 0)} of{" "}
                {e.ticketsSold} tickets came through influencers. Their{" "}
                {money(commission)} commission comes out of your share.
              </Text>
            </View>
          )
        ) : null}
      </Section>
    </Screen>
  );
}

function MoneyRow({
  label,
  value,
  muted,
  strong,
  last,
}: {
  label: string;
  value: string;
  muted?: boolean;
  strong?: boolean;
  last?: boolean;
}) {
  return (
    <View
      className={`flex-row items-center justify-between py-2.5 ${last ? "" : "border-b border-border"}`}
    >
      <Text className={strong ? "text-sm font-bold" : "text-sm text-textMuted"}>
        {label}
      </Text>
      <Text
        className={
          strong
            ? "text-base font-extrabold"
            : muted
              ? "text-sm text-textMuted"
              : "text-sm font-semibold"
        }
        style={strong ? { color: colors.green } : undefined}
      >
        {value}
      </Text>
    </View>
  );
}
