import React, { useEffect, useState } from "react";
import { Alert, ScrollView, View } from "react-native";
import type { Memory, PlaceDeal, PlaceOffer, PlaceVoucher, SocialPlatform } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import MapPreview from "@sparkr/ui/components/map/MapPreview";
import { GiftCardArt } from "@sparkr/ui/components/GiftCardArt";
import { SocialLogo } from "@sparkr/ui/components/SocialLogo";
import {
  Badge,
  Button,
  EmptyState,
  GUTTER,
  Icon,
  LinkButton,
  ListRow,
  money,
  platformLabel,
  Screen,
  Section,
  Text,
  useHeaderButton,
} from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { DealSheet, OfferSheet, VoucherCard } from "../../components/DealCards";
import { DealBanners, PromoGrid } from "../../components/OfferCards";
import { EventRow } from "../../components/EventCards";
import { MemoryGrid, useAddMemory } from "../../components/Memories";
import { PhotoViewer } from "../../components/PhotoViewer";
import { CoverTop, COVER_SCREEN_STYLE, useCoverHeader } from "../../components/CoverTop";
import { DetailRows } from "../../components/DetailRows";
import { ActionTile, ProfileTabs, type ProfileTab } from "../../components/ProfileTabs";
import { PostCarousel } from "../../components/PostCarousel";
import { ReservePanel } from "../../components/ReservePanel";
import { ScratchPopup } from "../../components/ScratchCard";
import { GiftCardSheet, JoinSheet, VoucherSheet, WaitlistSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { callPlace, distanceMi, emailPlace, fmtMiles, openSocial, openWebsite, sharePlace } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// A business profile (Feature 18), open to everyone whether or not they've joined: a full-width
// cover photo (no brand band), the round logo, name and details, Member and Check in tiles, then
// tabs: Offers (happy hours, promotions and deals, vouchers and gift cards), Events, Reservations and
// Memories (with the business's posts) and About (description, map with directions, hours,
// call, email, website, socials). Share is in the header. Offers and vouchers are visible to all and
// usable once you're a member (free, one tap).

type Sheet = "join" | "gift" | "waitlist" | null;
type Tab = "offers" | "events" | "reservations" | "memories" | "about";
const TABS: ProfileTab<Tab>[] = [
  { key: "offers", label: "Offers" },
  { key: "events", label: "Events" },
  { key: "reservations", label: "Reservations" },
  { key: "memories", label: "Memories" },
  { key: "about", label: "About" },
];

export default function PlaceScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"Place">();
  const c = useCustomer();
  const toast = useToast();
  const place = c.placeOf(placeId);
  const member = c.membershipOf(placeId);
  const checkedIn = c.checkedInToday(placeId);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [offer, setOffer] = useState<PlaceOffer | null>(null);
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);
  const [giftAmount, setGiftAmount] = useState<number | undefined>();
  const [tab, setTab] = useState<Tab>("offers");
  const memory = useAddMemory(placeId);
  /** The memory open big in the viewer, same as Activity. */
  const [viewingMemory, setViewingMemory] = useState<Memory | null>(null);

  // Transparent header over the cover; solid with the name once the cover has scrolled away.
  const { coverHeight, onScroll } = useCoverHeader(nav, place.name);
  useHeaderButton(nav, {
    label: "Share",
    icon: "share-outline",
    onPress: () => void sharePlace(place),
  });

  const deals = c.deals.filter((d) => d.placeId === placeId);
  // Scratch-to-reveal deals (flash and secret menu only) are never listed on the page: they
  // only come up as the scratch card, which pops up every time the profile opens, a moment
  // after the push settles. With more than one, closing a card brings up the next.
  const hidden = deals.filter((d) => d.scratch && (d.kind === "flash" || d.kind === "secret_menu"));
  const shownDeals = deals.filter((d) => !hidden.includes(d));
  const [scratchAt, setScratchAt] = useState<number | null>(null);
  const scratch = scratchAt === null ? null : (hidden[scratchAt] ?? null);
  useEffect(() => {
    if (!hidden.length) return;
    const t = setTimeout(() => setScratchAt(0), 450);
    return () => clearTimeout(t);
    // Only on opening the profile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId]);
  // The next card waits while the customer reads the deal they just opened from this one.
  const [pendingScratch, setPendingScratch] = useState<number | null>(null);
  const nextScratch = (_revealed: boolean, opening: boolean) => {
    const next = (scratchAt ?? 0) + 1;
    setScratchAt(null);
    if (next >= hidden.length) return;
    if (opening) setPendingScratch(next);
    // Let this card's modal fade out before the next one is presented.
    else setTimeout(() => setScratchAt(next), 400);
  };
  // `leaving`: they tapped Redeem or Become a member, so no more scratch cards over what opens next.
  const closeDeal = (leaving?: boolean) => {
    setDeal(null);
    if (leaving) return setPendingScratch(null);
    if (pendingScratch !== null) {
      const next = pendingScratch;
      setPendingScratch(null);
      setTimeout(() => setScratchAt(next), 400);
    }
  };
  const liveFirst = (list: PlaceDeal[]) => [...list].sort((a, b) => Number(b.liveNow) - Number(a.liveNow));
  const happyHours = liveFirst(shownDeals.filter((d) => d.kind === "happy_hour"));
  const otherDeals = liveFirst(shownDeals.filter((d) => d.kind !== "happy_hour"));
  const offers = c.offers.filter((o) => o.placeId === placeId);
  const vouchers = c.vouchersOnSale.filter((v) => v.placeId === placeId);
  const events = c.events.filter((e) => e.placeId === placeId && daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
  const posts = c.posts.filter((p) => p.placeId === placeId);
  const memories = c.memories.filter((m) => m.placeId === placeId);
  const bookable = place.reservations || place.waitlist;

  const checkIn = () => {
    if (!c.checkIn(placeId)) return;
    toast.success(`Checked in at ${place.name}`, `You've been ${(c.myCheckIns[placeId] ?? 0) + 1} times`);
  };

  // Taking a photo off the wall, the same confirmation as My Memories and Activity.
  const removeMemory = (m: Memory) =>
    Alert.alert("Remove this photo?", "It comes off the wall for everyone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          c.removeMemory(m.id);
          setViewingMemory((v) => (v?.id === m.id ? null : v));
          toast.info("Photo removed");
        },
      },
    ]);

  const socials = Object.entries(place.socials) as [SocialPlatform, string][];

  return (
    <>
      {/* No brand band here: the page opens on the business's own cover photo (`CoverTop`, the
          client's profile reference), with the badges and member / check-in tiles on its sheet. */}
      <Screen band={false} onScroll={onScroll} scrollEventThrottle={16} style={COVER_SCREEN_STYLE}>
        <CoverTop
          place={place}
          coverHeight={coverHeight}
          subtitle={
            <View className="flex-row items-center gap-1 mt-1">
              <Icon name="location-outline" size={14} color={colors.textMuted} />
              <Text className="text-[13px] text-textMuted" numberOfLines={1}>
                {place.neighborhood} · {fmtMiles(distanceMi(place))}
              </Text>
            </View>
          }
          below={
            <View className="mt-5">
              <ProfileTabs tabs={TABS} value={tab} onChange={setTab} />
            </View>
          }
        >
          {place.sponsored ? (
            <View className="flex-row mt-3">
              <Badge label="Featured" tone="accent" icon="star" />
            </View>
          ) : null}
          {/* Member status in place of Follow: a member opens their card, anyone else joins (free). */}
          <View className="flex-row gap-3 mt-5">
            <ActionTile
              icon={member ? "checkmark-circle" : "person-add-outline"}
              label={member ? "Member" : "Become a member"}
              highlight
              onPress={() => (member ? nav.navigate("Membership", { placeId }) : setSheet("join"))}
              accessibilityLabel={member ? "Member, open your card" : "Become a member"}
            />
            <ActionTile icon={checkedIn ? "checkmark-circle" : "location-outline"} label={checkedIn ? "Checked in" : "Check in"} onPress={checkIn} disabled={checkedIn} />
          </View>
        </CoverTop>

        {/* Offers: every offer kind the business runs (the mystery deals only ever pop up). */}
        {tab === "offers" && !shownDeals.length && !offers.length && !vouchers.length && !place.giftCardAmounts.length ? (
          <EmptyState icon="pricetags-outline" title="No offers right now" />
        ) : null}
        {tab === "offers" && happyHours.length ? (
          <Section id="deals" title="Happy hours">
            <DealBanners deals={happyHours} onOpen={setDeal} />
          </Section>
        ) : null}

        {tab === "offers" && (otherDeals.length || offers.length) ? (
          <Section id="promos" title="Promotions and deals">
            <PromoGrid deals={otherDeals} onOpenDeal={setDeal} offers={offers} onOpen={setOffer} />
          </Section>
        ) : null}

        {tab === "offers" && vouchers.length ? (
          <Section id="offers" title="Grab your vouchers">
            {/* The same coupons as on Activity and Hot Deals. */}
            {vouchers.map((v, i) => (
              <VoucherCard key={v.id} voucher={v} index={i} showPlace={false} last={i === vouchers.length - 1} onPress={() => setVoucher(v)} />
            ))}
          </Section>
        ) : null}

        {tab === "offers" && place.giftCardAmounts.length ? (
          <Section id="gift-cards" title="Send a gift card">
            {/* One wrapped-present card per amount, as in the business app; tap to send that amount. */}
            <ScrollView
              horizontal
              overScrollMode="never"
              alwaysBounceHorizontal={false}
              showsHorizontalScrollIndicator={false}
              // Room for the cards' shadows is padding, not overflow: "visible", which stops a row scrolling on web.
              style={{ marginHorizontal: -GUTTER, marginTop: -6, marginBottom: -14 }}
              contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 6, paddingBottom: 20, gap: 12 }}
            >
              {place.giftCardAmounts.map((a) => (
                <Button
                  key={a}
                  variant="ghost"
                  className="h-auto p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90"
                  style={{ width: 260 }}
                  onPress={() => {
                    setGiftAmount(a);
                    setSheet("gift");
                  }}
                  accessibilityLabel={`Send a ${money(a)} gift card`}
                >
                  <View style={{ width: 260 }}>
                    <GiftCardArt amount={a} name={place.name} logoUri={place.logo} />
                  </View>
                </Button>
              ))}
            </ScrollView>
          </Section>
        ) : null}

        {tab === "reservations" && !bookable ? <EmptyState icon="walk-outline" title="Walk-ins only" detail={`${place.name} doesn't take bookings in the app.`} /> : null}
        {tab === "reservations" && bookable ? (
          <ReservePanel
            place={place}
            onBooked={(id) => nav.navigate("Booking", { bookingId: id })}
            onWaitlist={() => setSheet("waitlist")}
            onOpenBooking={(id) => nav.navigate("Booking", { bookingId: id })}
            onChat={() => nav.navigate("Chat", { placeId })}
          />
        ) : null}

        {tab === "events" && !events.length ? <EmptyState icon="ticket-outline" title="No upcoming events" /> : null}
        {tab === "events" && events.length ? (
          <Section id="events" title="Upcoming events">
            {events.map((e, i) => (
              <EventRow key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} last={i === events.length - 1} />
            ))}
          </Section>
        ) : null}

        {tab === "memories" ? (
          <Section id="memories" title="Shared by guests" action={<LinkButton label="View all" onPress={() => nav.navigate("Memories", { placeId })} />}>
            <MemoryGrid memories={memories.slice(0, 5)} onAdd={memory.open} onOpen={setViewingMemory} onRemove={removeMemory} />
          </Section>
        ) : null}

        {tab === "memories" && posts.length ? (
          <Section title={`From ${place.name}`}>
            <PostCarousel posts={posts} onOpen={(p) => nav.navigate("Post", { postId: p.id })} />
          </Section>
        ) : null}

        {/* About: the description, map, hours, contact and socials, on its own tab. */}

        {tab === "about" ? <Text className="text-[15px] leading-6">{place.description}</Text> : null}

        {tab === "about" ? (
          <Section id="info" title="Location">
            <MapPreview address={place.address} />
          </Section>
        ) : null}

        {tab === "about" ? (
          <Section title="Opening hours">
            <DetailRows rows={place.hours.map((h) => [h.day, h.closed ? "Closed" : `${h.open} – ${h.close}`] as const)} />
          </Section>
        ) : null}

        {tab === "about" ? (
          <Section title="Contact">
            <ListRow tile={<Icon name="call-outline" size={22} color={colors.text} />} title={place.phone} subtitle="Call" onPress={() => void callPlace(place)} />
            <ListRow tile={<Icon name="mail-outline" size={22} color={colors.text} />} title={place.email} subtitle="Email" onPress={() => void emailPlace(place)} />
            <ListRow tile={<Icon name="globe-outline" size={22} color={colors.text} />} title={place.website} subtitle="Website" onPress={() => void openWebsite(place)} last />
          </Section>
        ) : null}

        {tab === "about" && socials.length ? (
          <Section title="Follow">
            {/* Each platform's own app tile, its name under it. */}
            <View className="flex-row flex-wrap gap-4">
              {socials.map(([platform, handle]) => (
                <Button
                  key={platform}
                  variant="ghost"
                  className="h-auto flex-col items-center px-0 py-1 gap-1.5 active:bg-transparent active:opacity-80"
                  style={{ width: 64 }}
                  onPress={() => void openSocial(platform, handle)}
                  accessibilityLabel={`${platformLabel(platform)}: ${handle}`}
                >
                  <View style={shadows.card}>
                    <SocialLogo platform={platform} size={52} />
                  </View>
                  <Text className="text-[11px] font-semibold text-text" numberOfLines={1}>
                    {platformLabel(platform)}
                  </Text>
                </Button>
              ))}
            </View>
          </Section>
        ) : null}
      </Screen>

      <JoinSheet placeId={placeId} visible={sheet === "join"} onClose={() => setSheet(null)} />
      <GiftCardSheet placeId={placeId} amount={giftAmount} visible={sheet === "gift"} onClose={() => setSheet(null)} onSent={(id) => nav.navigate("GiftCard", { giftCardId: id })} />
      <WaitlistSheet placeId={placeId} visible={sheet === "waitlist"} onClose={() => setSheet(null)} />
      <OfferSheet offer={offer} onClose={() => setOffer(null)} />
      <DealSheet deal={deal} onClose={closeDeal} />
      <ScratchPopup key={scratch?.id} deal={scratch} placeName={place.name} onClose={nextScratch} onOpen={setDeal} />
      <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />
      {memory.sheet}
      <PhotoViewer
        uri={viewingMemory?.uri}
        caption={viewingMemory ? (viewingMemory.mine ? "You" : viewingMemory.by) : undefined}
        detail={viewingMemory?.date}
        onClose={() => setViewingMemory(null)}
        onRemove={viewingMemory?.mine ? () => removeMemory(viewingMemory) : undefined}
      />
    </>
  );
}
