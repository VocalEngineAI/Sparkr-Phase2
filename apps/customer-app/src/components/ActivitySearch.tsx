import React from "react";
import { View } from "react-native";
import type { Memory, PlaceDeal, PlaceVoucher } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, ListRow, money, Section } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
import { BookingCard } from "./BookingCard";
import { DealCard } from "./DealCards";
import { SavedVoucherList } from "./SavedVouchers";
import { TicketStrip } from "./TicketFrame";
import { OwnedVoucherCard, TicketStub } from "./Tickets";
import { useCustomer } from "../context/CustomerContext";
import { clock, dayLabel } from "../lib/format";
import { useAppNavigation } from "../navigation/types";

// Search on Activity: the pinned pill, and what replaces the sections while there's a query.
// It looks through everything the customer holds, past things included, by business, title,
// person, code, date, status, or the kind of thing it is ("voucher", "tang gift card").

/** The search pill, the same one Search and My Memories pin. */
export function ActivitySearchBar({ value, onChange }: { value: string; onChange: (q: string) => void }) {
  return (
    <View className="flex-row items-center bg-muted rounded-full pl-4 pr-1" style={{ height: 44 }}>
      <Icon name="search" size={18} color={colors.text} />
      <Input
        value={value}
        onChangeText={onChange}
        placeholder="Search your activity"
        placeholderTextColor={colors.text}
        className="flex-1 h-10 px-2.5 py-0 bg-transparent border-transparent text-base web:outline-none web:focus-visible:border-transparent web:focus-visible:ring-0"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search your activity"
      />
      {value ? (
        <Button variant="ghost" size="icon" className="w-9 h-9 rounded-full" onPress={() => onChange("")} accessibilityLabel="Clear search">
          <Icon name="close-circle" size={18} color={colors.textMuted} />
        </Button>
      ) : null}
    </View>
  );
}

export function ActivityResults({
  query,
  savedVouchers,
  onOpenDeal,
  onOpenVoucher,
  renderMemories,
}: {
  query: string;
  savedVouchers: PlaceVoucher[];
  onOpenDeal: (d: PlaceDeal) => void;
  onOpenVoucher: (v: PlaceVoucher) => void;
  renderMemories: (list: Memory[]) => React.ReactNode;
}) {
  const nav = useAppNavigation();
  const { bookings, tickets, eventOf, ownedVouchers, giftCards, deals, savedDeals, memories, placeOf } = useCustomer();

  // Every word typed has to turn up somewhere in the item, in any order.
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = (...fields: (string | undefined)[]) => {
    const text = fields.filter(Boolean).join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  };
  const name = (placeId: string) => placeOf(placeId).name;

  const foundBookings = bookings
    .filter((b) => hit("reservations bookings", name(b.placeId), dayLabel(b.date), clock(b.time), b.request, b.confirmation, b.status === "upcoming" ? (b.pending ? "upcoming pending" : "upcoming confirmed") : b.status))
    .sort((a, b) => Number(b.status === "upcoming") - Number(a.status === "upcoming") || (a.date + a.time).localeCompare(b.date + b.time));
  const foundTickets = tickets.filter((t) => {
    const e = eventOf(t.eventId);
    return hit("tickets events", e?.title, e?.venue, e && name(e.placeId), e && dayLabel(e.date), t.status === "used" ? "used" : undefined, ...t.codes);
  });
  const foundVouchers = ownedVouchers
    .filter((v) => hit("vouchers coupons", v.title, name(v.placeId), v.code, v.status, v.status === "redeemed" ? "used" : undefined))
    .sort((a, b) => Number(b.status === "active") - Number(a.status === "active"));
  const foundCards = giftCards.filter((g) => hit("gift cards", name(g.placeId), g.person, g.code, money(g.amount), g.direction, g.message, g.status));
  const foundDeals = deals.filter((d) => savedDeals.includes(d.id) && hit("saved deals", d.title, d.highlight, d.offer, name(d.placeId)));
  const foundSaved = savedVouchers.filter((v) => hit("saved vouchers coupons", v.title, name(v.placeId)));
  const foundMemories = memories.filter((m) => m.mine && hit("memories photos", name(m.placeId), m.date));

  if (![foundBookings, foundTickets, foundVouchers, foundCards, foundDeals, foundSaved, foundMemories].some((l) => l.length)) {
    return <EmptyState icon="search-outline" title="No matches" detail={`Nothing in your activity matches "${query.trim()}".`} />;
  }

  return (
    <>
      {foundBookings.length ? (
        <Section title="Reservations">
          <View className="gap-3">
            {foundBookings.map((b) => (
              <BookingCard key={b.id} b={b} onOpen={() => nav.navigate("Booking", { bookingId: b.id })} />
            ))}
          </View>
        </Section>
      ) : null}

      {foundTickets.length ? (
        <Section title="Tickets">
          <TicketStrip>
            {foundTickets.map((t) => (
              <TicketStub key={t.id} t={t} onOpen={() => nav.navigate("Ticket", { ticketId: t.id })} />
            ))}
          </TicketStrip>
        </Section>
      ) : null}

      {foundVouchers.length ? (
        <Section title="Vouchers">
          {foundVouchers.map((v, i) => (
            <OwnedVoucherCard key={v.id} v={v} index={i} last={i === foundVouchers.length - 1} onOpen={() => nav.navigate("Voucher", { voucherId: v.id })} />
          ))}
        </Section>
      ) : null}

      {foundCards.length ? (
        <Section title="Gift cards">
          {foundCards.map((g, i) => {
            const received = g.direction === "received";
            const status = g.status === "redeemed" ? "Used" : g.status === "claimed" ? "Claimed" : received ? "Tap to claim" : "Not claimed yet";
            return (
              <ListRow
                key={g.id}
                icon="gift-outline"
                title={`${money(g.amount)} · ${name(g.placeId)}`}
                subtitle={`${received ? "From" : "To"} ${g.person} · ${status}`}
                onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })}
                last={i === foundCards.length - 1}
              />
            );
          })}
        </Section>
      ) : null}

      {foundDeals.length || foundSaved.length ? (
        <Section title="Saved">
          {foundDeals.map((d, i) => (
            <DealCard key={d.id} deal={d} onPress={() => onOpenDeal(d)} last={i === foundDeals.length - 1 && !foundSaved.length} />
          ))}
          <SavedVoucherList vouchers={foundSaved} onOpen={onOpenVoucher} />
        </Section>
      ) : null}

      {foundMemories.length ? <Section title="Memories you added">{renderMemories(foundMemories)}</Section> : null}
    </>
  );
}
