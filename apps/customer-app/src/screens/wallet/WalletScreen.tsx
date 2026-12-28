import React, { useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import type { Memory, PlaceDeal } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { GiftCardArt } from "@sparkr/ui/components/GiftCardArt";
import { Button, GUTTER, Icon, LinkButton, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { WaitlistRow } from "../../components/ActivityRows";
import { ActivityResults, ActivitySearchBar } from "../../components/ActivitySearch";
import { BookingTimeline } from "../../components/BookingTimeline";
import { DealPoster, DealSheet } from "../../components/DealCards";
import { Photo } from "../../components/Photo";
import { PhotoViewer } from "../../components/PhotoViewer";
import { TicketStrip } from "../../components/TicketFrame";
import { OwnedVoucherCard, TicketStub } from "../../components/Tickets";
import { SavedVoucherList, useSavedVouchers } from "../../components/SavedVouchers";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil, venueNow } from "../../lib/format";
import { useAppNavigation } from "../../navigation/types";

// Activity (the "Wallet" route in the navigator; Features 6, 14, 16, 17 and docs/07): everything
// the customer holds, laid out like Discover: one section per kind, showing what's current (the
// next bookings and any waitlist spot, upcoming tickets, vouchers still good, gift cards not yet
// claimed, saved deals, the customer's own Memories photos), each with "View all" beside its title opening the
// full list, where the past ones live too (Bookings and Tickets split Upcoming / Past, Vouchers
// Active / Past, Gift cards Received / Sent). The member cards themselves live on Me. Every
// section stays on the page even when empty, with one line on where that thing comes from, so
// the whole of what Sparkr keeps for you is always in view. A search bar is pinned on top; while
// it has a query, the matches (past things too) take the sections' place.

/** Bookings on the timeline before "View all". */
const BOOKING_PEEK = 3;

/** Vouchers: stacked full width, so only a few before "View all". */
const VOUCHER_PEEK = 3;

/** Memories: two rows of three before "View all". */
const MEMORY_PEEK = 6;
const MEMORY_GAP = 8;

const scroller = { paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 };

/** The one-line note a section shows while there's nothing current in it. */
function Nothing({ children }: { children: string }) {
  return <Text className="text-sm text-textMuted">{children}</Text>;
}

export default function WalletScreen() {
  const nav = useAppNavigation();
  const { bookings, waitlist, tickets, eventOf, ownedVouchers, giftCards, deals, savedDeals, memories, placeOf, removeMemory } = useCustomer();
  const toast = useToast();
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [query, setQuery] = useState("");
  /** The memory open big in the viewer. */
  const [viewing, setViewing] = useState<Memory | null>(null);

  // Taking a photo off a wall, the same confirmation as on My Memories.
  const remove = (m: Memory) =>
    Alert.alert("Remove this photo?", `It comes off ${placeOf(m.placeId).name}'s wall.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          removeMemory(m.id);
          setViewing((v) => (v?.id === m.id ? null : v));
          toast.info("Photo removed");
        },
      },
    ]);

  // Still ahead on the venue's own clock, soonest first.
  const upcomingBookings = bookings
    .filter((b) => b.status === "upcoming" && `${b.date}T${b.time}` >= venueNow(placeOf(b.placeId).timeZone))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, BOOKING_PEEK);
  const upcomingTickets = tickets
    .filter((t) => {
      const e = eventOf(t.eventId);
      return !!e && daysUntil(e.date) >= 0 && t.status !== "used";
    })
    .sort((a, b) => (eventOf(a.eventId)?.date ?? "").localeCompare(eventOf(b.eventId)?.date ?? ""));
  const activeVouchers = ownedVouchers.filter((v) => v.status === "active").slice(0, VOUCHER_PEEK);
  // Only the gift cards still to be claimed: one sent to you that you haven't opened, or one you
  // sent that your friend hasn't yet. Claimed ones are under View all.
  const pendingCards = giftCards.filter((g) => g.status === "pending").sort((a, b) => Number(b.direction === "received") - Number(a.direction === "received"));
  const saved = deals.filter((d) => savedDeals.includes(d.id));
  const { vouchers: savedVouchers, open: openVoucher, sheets: voucherSheets } = useSavedVouchers();
  const mine = memories.filter((m) => m.mine);

  // Only the customer's own photos, as a grid of bare 3:4 tiles three to a row
  // (nothing written under them, no sideways swiping; the first six, View all for the
  // rest). A tap opens the picture big in the viewer, with where and when, and Remove;
  // the ✕ on the tile takes the photo off without opening it.
  const memoryGrid = (list: Memory[]) => (
    <View className="flex-row flex-wrap" style={{ marginHorizontal: -MEMORY_GAP / 2 }}>
      {list.map((m) => (
        <View key={m.id} style={{ width: "33.333%", padding: MEMORY_GAP / 2 }}>
          <Button
            variant="ghost"
            className="h-auto p-0 rounded-2xl active:bg-transparent active:opacity-80"
            style={{ aspectRatio: 3 / 4 }}
            onPress={() => setViewing(m)}
            accessibilityLabel={`Your photo at ${placeOf(m.placeId).name}, ${m.date}`}
            accessibilityHint="Opens the photo"
          >
            <Photo uri={m.uri} fill style={{ borderRadius: 16 }} />
            {/* The business and the day along the bottom, the same strip My Memories draws. */}
            <View pointerEvents="none" className="absolute left-0 right-0 bottom-0 px-2 py-1.5" style={{ backgroundColor: "rgba(22,48,74,0.55)", borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }}>
              <Text className="text-[10px] font-semibold text-white" numberOfLines={1}>
                {placeOf(m.placeId).name}
              </Text>
              <Text className="text-[9px] text-white/75">{m.date}</Text>
            </View>
          </Button>
          <Button variant="ghost" size="icon" className="absolute w-7 h-7 rounded-full bg-text/50 active:bg-text/70" style={{ top: MEMORY_GAP / 2 + 4, right: MEMORY_GAP / 2 + 4 }} onPress={() => remove(m)} accessibilityLabel="Remove photo">
            <Icon name="close" size={14} color={colors.white} />
          </Button>
        </View>
      ))}
    </View>
  );

  return (
    <>
      <Screen flat hub sticky overlap={false} bandContent={<ActivitySearchBar value={query} onChange={setQuery} />}>
        {query.trim() ? (
          <ActivityResults query={query} savedVouchers={savedVouchers} onOpenDeal={setDeal} onOpenVoucher={openVoucher} renderMemories={memoryGrid} />
        ) : (
          <>
            <Section
              title="Reservations"
              action={
                // 44px to tap; the negative margin keeps the header row its usual height.
                <Button variant="link" className="h-11 -my-2 px-0" onPress={() => nav.navigate("Bookings")} accessibilityLabel="View all bookings">
                  <Text className="text-sm font-semibold text-primaryDeep">View all</Text>
                </Button>
              }
            >
              {/* 8px under the header rather than a section's usual 12. */}
              <View className="-mt-1">
                {/* Waitlist spots are happening now, so they come first, as rows. */}
                {waitlist.map((w, i) => (
                  <WaitlistRow key={w.id} w={w} last={i === waitlist.length - 1} />
                ))}
                {waitlist.length && upcomingBookings.length ? <View className="h-3" /> : null}
                {upcomingBookings.length ? (
                  <BookingTimeline bookings={upcomingBookings} onOpen={(b) => nav.navigate("Booking", { bookingId: b.id })} />
                ) : waitlist.length ? null : (
                  <Nothing>No bookings yet</Nothing>
                )}
              </View>
            </Section>

            <Section title="Tickets" action={<LinkButton label="View all" onPress={() => nav.navigate("Tickets")} />}>
              {upcomingTickets.length ? (
                // Each purchase as a portrait event ticket; a tap opens it with its door QR.
                <TicketStrip>
                  {upcomingTickets.map((t) => (
                    <TicketStub key={t.id} t={t} onOpen={() => nav.navigate("Ticket", { ticketId: t.id })} />
                  ))}
                </TicketStrip>
              ) : (
                <Nothing>No upcoming events. See what's on in Events.</Nothing>
              )}
            </Section>

            <Section title="Vouchers" action={<LinkButton label="View all" onPress={() => nav.navigate("Vouchers")} />}>
              {activeVouchers.length ? (
                // The same coupons as on a business's page; a tap opens the voucher, QR first.
                <View>
                  {activeVouchers.map((v, i) => (
                    <OwnedVoucherCard key={v.id} v={v} index={i} last={i === activeVouchers.length - 1} onOpen={() => nav.navigate("Voucher", { voucherId: v.id })} />
                  ))}
                </View>
              ) : (
                <Nothing>No vouchers to use. Find them under Hot Deals or on a business's page.</Nothing>
              )}
            </Section>

            <Section title="Gift cards" action={<LinkButton label="View all" onPress={() => nav.navigate("MyGiftCards")} />}>
              {pendingCards.length ? (
                // The same wrapped-present card as on a business's page, one per unclaimed gift card,
                // with who it's from or to under it; a tap opens the card to claim or resend.
                <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
                  {pendingCards.map((g) => {
                    const received = g.direction === "received";
                    return (
                      <Button
                        key={g.id}
                        variant="ghost"
                        className="h-auto flex-col items-center px-0 py-0 gap-2 active:bg-transparent active:opacity-90"
                        style={{ width: 260 }}
                        onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })}
                        accessibilityLabel={`${money(g.amount)} gift card for ${placeOf(g.placeId).name}, ${received ? `from ${g.person}, tap to claim` : `sent to ${g.person}, not claimed yet`}`}
                      >
                        <View style={{ width: 260 }}>
                          <GiftCardArt amount={g.amount} name={placeOf(g.placeId).name} logoUri={placeOf(g.placeId).logo} />
                        </View>
                        {/* Who it's from or to, centred under the card. */}
                        <Text className="text-[13px] font-semibold text-text text-center" numberOfLines={1}>
                          {received ? `From ${g.person}` : `To ${g.person}`}
                          <Text className="text-[13px] font-normal text-textMuted">{received ? " · Tap to claim" : " · Not claimed yet"}</Text>
                        </Text>
                      </Button>
                    );
                  })}
                </ScrollView>
              ) : giftCards.length ? (
                <Nothing>Nothing waiting to be claimed. Everything you've received or sent is under View all.</Nothing>
              ) : (
                <Nothing>No gift cards yet. Send one from any business's page.</Nothing>
              )}
            </Section>

            <Section title="Saved deals" action={<LinkButton label="View all" onPress={() => nav.navigate("Saved")} />}>
              {saved.length ? (
                <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={scroller}>
                  {saved.map((d) => (
                    <DealPoster key={d.id} deal={d} onPress={() => setDeal(d)} />
                  ))}
                </ScrollView>
              ) : null}
              {/* Vouchers saved for later, still to be bought or claimed, under the deals. */}
              {savedVouchers.length ? (
                <View className={saved.length ? "mt-3" : undefined}>
                  <SavedVoucherList vouchers={savedVouchers.slice(0, VOUCHER_PEEK)} onOpen={openVoucher} />
                </View>
              ) : null}
              {!saved.length && !savedVouchers.length ? <Nothing>Nothing saved. Tap Save on a deal or voucher to keep it here.</Nothing> : null}
            </Section>

            <Section title="Memories you added" action={<LinkButton label="View all" onPress={() => nav.navigate("MyMemories")} />}>
              {mine.length ? (
                memoryGrid(mine.slice(0, MEMORY_PEEK))
              ) : (
                <Nothing>No photos yet. Add one on a business's Memories wall after a visit.</Nothing>
              )}
            </Section>
          </>
        )}
      </Screen>

      {/* A poster already shows the photo, headline and description, so its tap opens just the terms. */}
      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={(placeId) => nav.navigate("Place", { placeId })} />
      {voucherSheets}
      <PhotoViewer
        uri={viewing?.uri}
        caption={viewing ? placeOf(viewing.placeId).name : undefined}
        detail={viewing?.date}
        onClose={() => setViewing(null)}
        onRemove={viewing ? () => remove(viewing) : undefined}
      />
    </>
  );
}
