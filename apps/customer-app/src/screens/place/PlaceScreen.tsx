import React, { useLayoutEffect, useState } from "react";
import { View } from "react-native";
import type { PlacePost, PlaceDeal, PlaceVoucher, SocialPlatform } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import MapPreview from "@sparkr/ui/components/map/MapPreview";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import {
  Badge,
  Button,
  Card,
  compact,
  Icon,
  IconCircle,
  LinkButton,
  ListRow,
  mix,
  money,
  OptionCard,
  PlatformIcon,
  platformLabel,
  Screen,
  Section,
  Text,
  useHeaderButton,
  type JumpLink,
} from "@sparkr/ui/components/kit";
import { CoinPill } from "@sparkr/ui/components/Coin";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { DealSheet } from "../../components/DealCards";
import { CouponCard, DealBanners } from "../../components/OfferCards";
import { EventRow } from "../../components/EventCards";
import { MemoryGrid, useAddMemory } from "../../components/Memories";
import { Photo } from "../../components/Photo";
import { placeLine, PlaceMark } from "../../components/PlaceCards";
import { PostCard } from "../../components/PostCard";
import { GiftCardSheet, JoinSheet, ReserveSheet, VoucherSheet, WaitlistSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { clock, daysUntil, relDay } from "../../lib/format";
import { callPlace, CATEGORY, emailPlace, openSocial, openState, openWebsite, sharePlace, todayName } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// A business profile (Feature 18), open to everyone whether or not they've joined: the cover and
// the essentials floating over the band (follow, check in), membership, then the business's
// deals, member offers, vouchers and gift cards, bookings, events, posts, Memories wall, menu
// and info (map with directions, call, email, website). Share is in the header. Offers and vouchers are visible
// to all and usable once you're a member (free, one tap).

type Sheet = "join" | "gift" | "reserve" | "waitlist" | null;

export default function PlaceScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"Place">();
  const c = useCustomer();
  const toast = useToast();
  const place = c.placeOf(placeId);
  const member = c.membershipOf(placeId);
  const following = c.isFollowing(placeId);
  const checkedIn = c.checkedInToday(placeId);
  const open = openState(place);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [deal, setDeal] = useState<PlaceDeal | null>(null);
  const [voucher, setVoucher] = useState<PlaceVoucher | null>(null);
  const [post, setPost] = useState<PlacePost | null>(null);
  const memory = useAddMemory(placeId);

  useLayoutEffect(() => nav.setOptions({ title: place.name }), [nav, place.name]);
  useHeaderButton(nav, { label: "Share", icon: "share-outline", onPress: () => void sharePlace(place) });

  const deals = c.deals.filter((d) => d.placeId === placeId);
  const offers = c.offers.filter((o) => o.placeId === placeId);
  const vouchers = c.vouchersOnSale.filter((v) => v.placeId === placeId);
  const events = c.events.filter((e) => e.placeId === placeId && daysUntil(e.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));
  const posts = c.posts.filter((p) => p.placeId === placeId);
  const memories = c.memories.filter((m) => m.placeId === placeId);
  const myBooking = c.bookings.filter((b) => b.placeId === placeId && b.status === "upcoming").sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const bookable = place.reservations || place.waitlist;
  const restaurant = place.category === "restaurant";
  const upcomingSpecial = (place.specialHours ?? []).filter((d) => daysUntil(d.date) >= 0).sort((a, b) => a.date.localeCompare(b.date));

  const links: JumpLink[] = [
    ...(deals.length ? [{ key: "deals", label: "Deals", icon: "flash-outline" as const }] : []),
    ...(offers.length || vouchers.length || place.giftCardAmounts.length ? [{ key: "offers", label: "Offers", icon: "pricetags-outline" as const }] : []),
    ...(events.length ? [{ key: "events", label: "Events", icon: "ticket-outline" as const }] : []),
    { key: "memories", label: "Memories", icon: "images-outline" },
    { key: "menu", label: restaurant ? "Menu" : "Services", icon: "list-outline" },
    { key: "info", label: "Info", icon: "information-circle-outline" },
  ];

  const toggleFollow = () => {
    const on = c.toggleFollow(placeId);
    toast.success(on ? `Following ${place.name}` : `Unfollowed ${place.name}`);
  };

  const checkIn = () => {
    if (!c.checkIn(placeId)) return;
    toast.success(`Checked in at ${place.name}`, `You've been ${(c.myCheckIns[placeId] ?? 0) + 1} times`);
  };

  const socials = Object.entries(place.socials) as [SocialPlatform, string][];

  return (
    <>
      <Screen
        jumpLinks={links}
        hero={
          // Compact, like the business app's own profile card: a shallow cover, the mark
          // overlapping its bottom edge, name and a single meta line — no stat box.
          <Card className="p-0 overflow-hidden">
            <View style={{ height: 110 }}>
              <Photo uri={place.cover} fill icon={CATEGORY[place.category].icon} />
              <View className="absolute top-3 left-3 flex-row gap-2">
                <Badge label={CATEGORY[place.category].label} tone={CATEGORY[place.category].tone} icon={CATEGORY[place.category].icon} />
              </View>
            </View>
            <View className="px-4 pb-4">
              <View className="flex-row items-end -mt-7">
                <View className="w-16 h-16 rounded-full bg-surface items-center justify-center" style={{ borderWidth: 3, borderColor: colors.surface }}>
                  <PlaceMark place={place} size={56} />
                </View>
              </View>
              <View className="flex-row items-start gap-2 mt-2">
                <Text className="text-xl font-extrabold flex-1">{place.name}</Text>
                {place.sponsored ? (
                  <View className="mt-1">
                    <Badge label="Featured" tone="accent" icon="star" />
                  </View>
                ) : null}
              </View>
              <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
                {placeLine(place)} · {place.neighborhood}
              </Text>
              <View className="flex-row items-center gap-1.5 mt-1.5">
                <View className={cn("w-1.5 h-1.5 rounded-full", open.open ? "bg-green" : "bg-coral")} />
                <Text className={cn("text-xs font-semibold", open.open ? "text-green" : "text-textMuted")}>{open.label}</Text>
                <Text className="text-xs text-textMuted"> · {compact(c.followersOf(placeId))} followers</Text>
              </View>
              <View className="flex-row gap-2.5 mt-3">
                <Button className="flex-1" size="sm" variant={following ? "secondary" : "default"} onPress={toggleFollow} accessibilityState={{ selected: following }}>
                  <Icon name={following ? "checkmark" : "add"} size={16} color={following ? colors.primaryDeep : colors.white} />
                  <Text>{following ? "Following" : "Follow"}</Text>
                </Button>
                <Button className="flex-1" size="sm" variant="outline" onPress={checkIn} disabled={checkedIn}>
                  <Icon name={checkedIn ? "checkmark-circle" : "location-outline"} size={16} color={colors.primaryDeep} />
                  <Text>{checkedIn ? "Checked in" : "Check in"}</Text>
                </Button>
              </View>
            </View>
          </Card>
        }
      >
        {member ? (
          <OptionCard onPress={() => nav.navigate("Membership", { placeId })} accessibilityLabel="Your member card">
            <IconCircle icon="card" tone="primary" size={46} filled />
            <View className="flex-1 ml-3">
              <Text className="font-bold text-[15px]">You're a member</Text>
              <Text className="text-xs text-textMuted mt-0.5">
                No. {member.memberNo}
                {member.wallet ? ` · ${money(member.wallet)} wallet` : ""}
              </Text>
            </View>
            <CoinPill coins={member.coins} />
            <Icon name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
          </OptionCard>
        ) : (
          <Card tone="tint">
            <View className="flex-row items-center">
              <IconCircle icon="sparkles" tone="primary" size={46} filled />
              <View className="flex-1 ml-3">
                <Text className="font-bold text-[15px]">Become a member</Text>
                <Text className="text-xs text-textMuted mt-0.5">Free · {place.coinRatePct}% back in coins on every bill</Text>
              </View>
            </View>
            <Button className="mt-4" onPress={() => setSheet("join")}>
              <Text>Join free</Text>
            </Button>
          </Card>
        )}

        {deals.length ? (
          <Section id="deals" title="Happy hours & deals">
            <DealBanners deals={[...deals].sort((a, b) => Number(b.liveNow) - Number(a.liveNow))} onOpen={setDeal} />
          </Section>
        ) : null}

        {offers.length || vouchers.length || place.giftCardAmounts.length ? (
          <Section id="offers" title="Offers & vouchers">
            {offers.map((o) => (
              <CouponCard
                key={o.id}
                kind="Member"
                color={colors.coral}
                headline={o.title}
                lines={[o.detail, o.schedule]}
                right={member ? <Icon name="chevron-forward" size={18} color={colors.textMuted} /> : <Icon name="lock-closed" size={18} color={colors.textMuted} />}
                onPress={() => (member ? nav.navigate("Membership", { placeId }) : setSheet("join"))}
              />
            ))}
            {vouchers.map((v) => (
              <CouponCard
                key={v.id}
                kind={v.price ? "Voucher" : "Free"}
                color={v.price ? colors.primaryDeep : colors.green}
                headline={`${money(v.value)} voucher`}
                lines={[v.title, v.validity]}
                right={
                  <View className="items-end">
                    <Text className="text-base font-extrabold text-primaryDeep">{v.price ? money(v.price) : "Free"}</Text>
                    {!member ? <Text className="text-[10px] text-textMuted">Members</Text> : null}
                  </View>
                }
                onPress={() => setVoucher(v)}
              />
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

        {bookable ? (
          <Section id="book" title={restaurant ? "Reserve a table" : "Book a visit"}>
            {myBooking ? (
              <OptionCard className="mb-3" onPress={() => nav.navigate("Booking", { bookingId: myBooking.id })} accessibilityLabel="Your booking">
                <IconCircle icon="calendar" tone="success" size={44} />
                <View className="flex-1 ml-3">
                  <Text className="font-bold text-[15px]">
                    {relDay(myBooking.date)} at {clock(myBooking.time)}
                  </Text>
                  <Text className="text-xs text-textMuted mt-0.5">
                    {myBooking.party} {myBooking.party === 1 ? "guest" : "guests"} · {myBooking.confirmation}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={18} color={colors.textMuted} />
              </OptionCard>
            ) : null}
            <View className="flex-row gap-3">
              {place.reservations ? (
                <Button className="flex-1" onPress={() => setSheet("reserve")}>
                  <Icon name="calendar-outline" size={17} color={colors.white} />
                  <Text>{restaurant ? "Book a table" : "Book"}</Text>
                </Button>
              ) : null}
              {place.waitlist ? (
                <Button className="flex-1" variant={place.reservations ? "outline" : "default"} onPress={() => setSheet("waitlist")}>
                  <Icon name="people-outline" size={17} color={place.reservations ? colors.primaryDeep : colors.white} />
                  <Text>{c.waitlist.some((w) => w.placeId === placeId) ? "Your spot" : "Join waitlist"}</Text>
                </Button>
              ) : null}
            </View>
          </Section>
        ) : null}

        {events.length ? (
          <Section id="events" title="Events">
            {events.map((e, i) => (
              <EventRow key={e.id} e={e} onPress={() => nav.navigate("Event", { eventId: e.id })} last={i === events.length - 1} />
            ))}
          </Section>
        ) : null}

        {posts.length ? (
          <Section title="Posts" count={posts.length}>
            <View className="flex-row flex-wrap" style={{ marginHorizontal: -4 }}>
              {posts.map((p) => (
                <View key={p.id} style={{ width: "33.333%", padding: 4 }}>
                  <Button
                    variant="ghost"
                    className="h-auto p-0 rounded-2xl overflow-hidden active:bg-transparent active:opacity-80"
                    style={{ aspectRatio: 1 }}
                    onPress={() => setPost(p)}
                    accessibilityLabel={p.caption}
                  >
                    <Photo uri={p.image} fill />
                    {p.kind === "video" ? (
                      <View pointerEvents="none" className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/40 items-center justify-center">
                        <Icon name="play" size={12} color={colors.white} />
                      </View>
                    ) : null}
                    <View pointerEvents="none" className="absolute left-1.5 bottom-1.5 flex-row items-center gap-1">
                      <Icon name="heart" size={12} color={colors.white} />
                      <Text className="text-[10px] font-bold text-white">{compact(p.likes)}</Text>
                    </View>
                  </Button>
                </View>
              ))}
            </View>
          </Section>
        ) : null}

        <Section id="memories" title="Memories" action={memories.length > 5 ? <LinkButton label="See all" onPress={() => nav.navigate("Memories", { placeId })} /> : undefined}>
          <MemoryGrid memories={memories.slice(0, 5)} onAdd={memory.open} />
        </Section>

        <Section id="menu" title={restaurant ? "Menu" : "Services"}>
          {place.menu.map((s) => (
            <View key={s.title} className="mb-4">
              <Text className="text-xs font-semibold text-textMuted mb-1">{s.title.toUpperCase()}</Text>
              {s.items.map((item, i) => (
                <View key={item.name} className={cn("flex-row items-start py-3", i < s.items.length - 1 && "border-b border-border")}>
                  <View className="flex-1 mr-3">
                    <View className="flex-row items-center gap-2">
                      <Text className="text-[15px] font-semibold">{item.name}</Text>
                      {item.tag ? <Badge label={item.tag} tone="accent" /> : null}
                    </View>
                    {item.description ? <Text className="text-xs text-textMuted mt-0.5">{item.description}</Text> : null}
                  </View>
                  <Text className="text-[15px] font-bold">{money(item.price)}</Text>
                </View>
              ))}
            </View>
          ))}
        </Section>

        <Section id="info" title="Info">
          <Text className="text-sm leading-5 mb-4">{place.description}</Text>
          <MapPreview address={place.address} />
          <View className="mt-4">
            {place.hours.map((h, i) => {
              const today = h.day === todayName();
              return (
                <View key={h.day} className={cn("flex-row justify-between py-2.5", i < place.hours.length - 1 && "border-b border-border")}>
                  <Text className={cn("text-sm", today ? "font-bold text-primaryDeep" : "text-textMuted")}>{h.day}</Text>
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
          <View className="mt-4">
            <ListRow icon="call-outline" title={place.phone} subtitle="Call" onPress={() => void callPlace(place)} />
            <ListRow icon="mail-outline" title={place.email} subtitle="Email" onPress={() => void emailPlace(place)} />
            <ListRow icon="globe-outline" title={place.website} subtitle="Website" onPress={() => void openWebsite(place)} last />
          </View>
          {socials.length ? (
            <View className="flex-row flex-wrap gap-2 mt-4">
              {socials.map(([platform, handle]) => (
                <Button key={platform} variant="outline" size="sm" className="border-0 bg-surface" onPress={() => void openSocial(platform, handle)} accessibilityLabel={`${platformLabel(platform)}: ${handle}`}>
                  <PlatformIcon platform={platform} size={16} />
                  <Text className="text-text">{platformLabel(platform)}</Text>
                </Button>
              ))}
            </View>
          ) : null}
        </Section>
      </Screen>

      <JoinSheet placeId={placeId} visible={sheet === "join"} onClose={() => setSheet(null)} />
      <GiftCardSheet placeId={placeId} visible={sheet === "gift"} onClose={() => setSheet(null)} onSent={(id) => nav.navigate("GiftCard", { giftCardId: id })} />
      <ReserveSheet placeId={placeId} visible={sheet === "reserve"} onClose={() => setSheet(null)} onBooked={(id) => nav.navigate("Booking", { bookingId: id })} />
      <WaitlistSheet placeId={placeId} visible={sheet === "waitlist"} onClose={() => setSheet(null)} />
      <DealSheet deal={deal} onClose={() => setDeal(null)} onOpenPlace={deal?.membersOnly && !member ? () => setSheet("join") : undefined} />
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
