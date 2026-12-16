import React, { useEffect, useLayoutEffect, useState } from "react";
import { View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { PlacePost, PlaceDeal, PlaceVoucher, SocialPlatform } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import MapPreview from "@sparkr/ui/components/map/MapPreview";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import {
  Badge,
  Button,
  EmptyState,
  GUTTER,
  Icon,
  LinkButton,
  ListRow,
  mix,
  money,
  PlatformIcon,
  platformLabel,
  Screen,
  Section,
  Text,
  useHeaderButton,
} from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { DealSheet, VoucherCard } from "../../components/DealCards";
import { CouponCard, DealBanners, PromoGrid } from "../../components/OfferCards";
import { EventRow } from "../../components/EventCards";
import { MemoryGrid, useAddMemory } from "../../components/Memories";
import { ABS, Photo } from "../../components/Photo";
import { ActionTile, ProfileTabs, type ProfileTab } from "../../components/ProfileTabs";
import { PlaceMark } from "../../components/PlaceCards";
import { PostCard } from "../../components/PostCard";
import { PostCarousel } from "../../components/PostCarousel";
import { ReservePanel } from "../../components/ReservePanel";
import { ScratchPopup } from "../../components/ScratchCard";
import { GiftCardSheet, JoinSheet, VoucherSheet, WaitlistSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil, relDay } from "../../lib/format";
import { callPlace, CATEGORY, distanceMi, emailPlace, fmtMiles, openSocial, openWebsite, sharePlace, todayName } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// A business profile (Feature 18), open to everyone whether or not they've joined: a full-width
// cover photo (no brand band), the round logo, name and details, Member and Check in tiles, then
// tabs: Offers (deals, member promotions, vouchers and gift cards), Events, Reservations and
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
/** The round logo's size, and how far the page rides up over the cover photo. */
const LOGO = 104;
const SHEET_RISE = 28;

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
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);
  const [post, setPost] = useState<PlacePost | null>(null);
  const [tab, setTab] = useState<Tab>("offers");
  const memory = useAddMemory(placeId);

  // The header is transparent over the cover (see `overlay` in CustomerTabNavigator); once the
  // cover has scrolled up under it, it turns solid brand blue and takes the business's name.
  const insets = useSafeAreaInsets();
  const coverHeight = insets.top + 230;
  const [solid, setSolid] = useState(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const past = e.nativeEvent.contentOffset.y > coverHeight - insets.top - 56 - SHEET_RISE;
    if (past !== solid) setSolid(past);
  };
  useLayoutEffect(
    () =>
      nav.setOptions({
        title: solid ? place.name : "",
        headerStyle: {
          backgroundColor: solid ? colors.primaryDeep : "transparent",
        },
      }),
    [nav, place.name, solid],
  );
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
  const closeDeal = () => {
    setDeal(null);
    if (pendingScratch !== null) {
      const next = pendingScratch;
      setPendingScratch(null);
      setTimeout(() => setScratchAt(next), 400);
    }
  };
  const offers = c.offers.filter((o) => o.placeId === placeId);
  const vouchers = c.vouchersOnSale.filter((v) => v.placeId === placeId);
  const events = c.events.filter((e) => e.placeId === placeId && daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
  const posts = c.posts.filter((p) => p.placeId === placeId);
  const memories = c.memories.filter((m) => m.placeId === placeId);
  const bookable = place.reservations || place.waitlist;
  const upcomingSpecial = (place.specialHours ?? []).filter((d) => daysUntil(d.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));

  const checkIn = () => {
    if (!c.checkIn(placeId)) return;
    toast.success(`Checked in at ${place.name}`, `You've been ${(c.myCheckIns[placeId] ?? 0) + 1} times`);
  };

  const socials = Object.entries(place.socials) as [SocialPlatform, string][];

  return (
    <>
      {/* No brand band here: the page opens on the business's own cover photo, edge to edge
          and up under the status bar and the transparent header. The page then rides up over
          the photo's bottom edge with rounded top corners, the round logo straddling that edge
          and the name and details beside it (the client's profile reference). The dark scroll
          background is what an iOS pull-down shows above the photo. */}
      <Screen band={false} onScroll={onScroll} scrollEventThrottle={16} style={{ backgroundColor: colors.deepBlue }}>
        <View style={{ marginHorizontal: -GUTTER, marginTop: -16 }}>
          <View style={{ height: coverHeight }}>
            <Photo uri={place.cover} fill icon={CATEGORY[place.category].icon} />
            {/* Top fade so the white back arrow, Share and status bar read on any photo. */}
            <LinearGradient colors={["rgba(22,48,74,0.6)", "rgba(22,48,74,0)"]} style={[ABS, { bottom: undefined, height: insets.top + 96 }]} />
          </View>
          <View
            className="bg-background px-5 pt-3"
            style={{
              marginTop: -SHEET_RISE,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
            }}
          >
            <View className="flex-row">
              <View
                className="items-center justify-center bg-surface"
                style={[
                  shadows.card,
                  {
                    width: LOGO,
                    height: LOGO,
                    borderRadius: LOGO / 2,
                    marginTop: -LOGO / 2 - 4,
                    borderWidth: 4,
                    borderColor: colors.background,
                  },
                ]}
              >
                <PlaceMark place={place} size={LOGO - 8} />
              </View>
              <View className="flex-1 ml-4">
                <Text className="text-[22px] font-extrabold leading-[27px]" numberOfLines={2}>
                  {place.name}
                </Text>
                <View className="flex-row items-center gap-1 mt-1">
                  <Icon name="location-outline" size={14} color={colors.textMuted} />
                  <Text className="text-[13px] text-textMuted" numberOfLines={1}>
                    {place.neighborhood} · {fmtMiles(distanceMi(place))}
                  </Text>
                </View>
              </View>
            </View>
            <View className="flex-row flex-wrap gap-2 mt-3">
              <Badge label={CATEGORY[place.category].label} tone={CATEGORY[place.category].tone} icon={CATEGORY[place.category].icon} />
              {place.sponsored ? <Badge label="Featured" tone="accent" icon="star" /> : null}
            </View>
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
          </View>
          <View className="mt-5">
            <ProfileTabs tabs={TABS} value={tab} onChange={setTab} />
          </View>
        </View>

        {/* Offers: every offer kind the business runs (the mystery deals only ever pop up). */}
        {tab === "offers" && !shownDeals.length && !offers.length && !vouchers.length && !place.giftCardAmounts.length ? (
          <EmptyState icon="pricetags-outline" title="No offers right now" />
        ) : null}
        {tab === "offers" && shownDeals.length ? (
          <Section id="deals" title="Happy hours & deals">
            <DealBanners deals={[...shownDeals].sort((a, b) => Number(b.liveNow) - Number(a.liveNow))} onOpen={setDeal} />
          </Section>
        ) : null}

        {tab === "offers" && offers.length ? (
          <Section id="promos" title="Member promotions">
            <PromoGrid offers={offers} member={() => !!member} onOpen={() => (member ? nav.navigate("Membership", { placeId }) : setSheet("join"))} />
          </Section>
        ) : null}

        {tab === "offers" && (vouchers.length || place.giftCardAmounts.length) ? (
          <Section id="offers" title="Vouchers & gift cards">
            {/* Vouchers as the business app's flip tickets; the gift card coupon follows them. */}
            {vouchers.map((v, i) => (
              <VoucherCard key={v.id} voucher={v} index={i} showPlace={false} onPress={() => setVoucher(v)} />
            ))}
            {place.giftCardAmounts.length ? (
              <CouponCard
                kind="Gift card"
                color={mix(colors.gold, colors.coral, 0.45)}
                headline="Send a gift card"
                lines={[place.giftCardAmounts.map((a) => money(a)).join(" · ")]}
                right={<Icon name="chevron-forward" size={18} color={colors.textMuted} />}
                onPress={() => setSheet("gift")}
              />
            ) : null}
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
          <Section id="memories" title="Shared by guests" action={memories.length > 5 ? <LinkButton label="See all" onPress={() => nav.navigate("Memories", { placeId })} /> : undefined}>
            <MemoryGrid memories={memories.slice(0, 5)} onAdd={memory.open} columns={2} />
          </Section>
        ) : null}

        {tab === "memories" && posts.length ? (
          <Section title={`From ${place.name}`}>
            <PostCarousel posts={posts} onOpen={setPost} />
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
            <View>
              {place.hours.map((h, i) => {
                const today = h.day === todayName();
                return (
                  <View key={h.day} className={cn("flex-row justify-between py-2.5", i < place.hours.length - 1 && "border-b border-border")}>
                    <Text className={cn("text-sm", today ? "font-bold text-primaryDeep" : "text-textMuted")}>{today ? `${h.day} · Today` : h.day}</Text>
                    <Text className={cn("text-sm", today ? "font-bold text-primaryDeep" : "font-semibold")}>{h.closed ? "Closed" : `${h.open} – ${h.close}`}</Text>
                  </View>
                );
              })}
            </View>
            {upcomingSpecial.length ? (
              <View className="mt-4 gap-1.5">
                <Text className="text-xs font-semibold text-textMuted">COMING UP</Text>
                {upcomingSpecial.map((d) => (
                  <View key={d.id} className="flex-row items-center gap-1.5">
                    <Icon name="sparkles" size={13} color={colors.gold} />
                    <Text className="text-sm">
                      {d.label ? `${d.label} · ${relDay(d.date)}` : relDay(d.date)} · {d.closed ? "Closed" : `${d.open} – ${d.close}`}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </Section>
        ) : null}

        {tab === "about" ? (
          <Section title="Contact">
            <ListRow icon="call-outline" title={place.phone} subtitle="Call" onPress={() => void callPlace(place)} />
            <ListRow icon="mail-outline" title={place.email} subtitle="Email" onPress={() => void emailPlace(place)} />
            <ListRow icon="globe-outline" title={place.website} subtitle="Website" onPress={() => void openWebsite(place)} last />
          </Section>
        ) : null}

        {tab === "about" && socials.length ? (
          <Section title="Follow">
            <View className="flex-row flex-wrap gap-2">
              {socials.map(([platform, handle]) => (
                <Button
                  key={platform}
                  variant="outline"
                  size="sm"
                  className="border-0 bg-surface"
                  style={shadows.card}
                  onPress={() => void openSocial(platform, handle)}
                  accessibilityLabel={`${platformLabel(platform)}: ${handle}`}
                >
                  <PlatformIcon platform={platform} size={16} />
                  <Text className="text-text">{platformLabel(platform)}</Text>
                </Button>
              ))}
            </View>
          </Section>
        ) : null}
      </Screen>

      <JoinSheet placeId={placeId} visible={sheet === "join"} onClose={() => setSheet(null)} />
      <GiftCardSheet placeId={placeId} visible={sheet === "gift"} onClose={() => setSheet(null)} onSent={(id) => nav.navigate("GiftCard", { giftCardId: id })} />
      <WaitlistSheet placeId={placeId} visible={sheet === "waitlist"} onClose={() => setSheet(null)} />
      <DealSheet deal={deal} onClose={closeDeal} onOpenPlace={deal?.membersOnly && !member ? () => setSheet("join") : undefined} />
      <ScratchPopup key={scratch?.id} deal={scratch} placeName={place.name} onClose={nextScratch} onOpen={setDeal} />
      <VoucherSheet voucher={voucher} onClose={() => setVoucher(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />
      <BottomSheet visible={!!post} onClose={() => setPost(null)} title="Post">
        {post ? (
          <PostCard
            post={post}
            onOpenPlace={() => {}}
            onOpenVoucher={(id) => {
              setPost(null);
              setVoucher(c.vouchersOnSale.find((v) => v.id === id) ?? null);
            }}
          />
        ) : null}
      </BottomSheet>
      {memory.sheet}
    </>
  );
}
