import React, { useLayoutEffect, useState } from "react";
import { Share, View } from "react-native";
import { colors } from "@sparkr/ui";
import MapPreview from "@sparkr/ui/components/map/MapPreview";
import { Badge, Button, Card, EmptyState, Icon, money, OptionCard, ProgressBar, Screen, Section, Text, useHeaderButton } from "@sparkr/ui/components/kit";
import { DateTile, eventStatus, whenLabel } from "../../components/EventCards";
import { Photo } from "../../components/Photo";
import { PlaceMark, placeLine } from "../../components/PlaceCards";
import { TicketSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { EVENT_KIND } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// An event page (docs/07): photo, when and where, price and tickets left, the host business,
// the description and a map, with Get tickets. Tickets the customer already holds sit on top.

export default function EventScreen() {
  const nav = useAppNavigation();
  const { eventId } = useParams<"Event">();
  const { eventOf, placeOf, tickets } = useCustomer();
  const [buying, setBuying] = useState(false);
  const e = eventOf(eventId);
  useLayoutEffect(() => nav.setOptions({ title: e?.title ?? "Event" }), [nav, e?.title]);
  useHeaderButton(nav, e ? { label: "Share", icon: "share-outline", onPress: () => void Share.share({ message: `${e.title} · ${whenLabel(e)} at ${e.venue}. Tickets on Sparkr: https://sparkr.app/e/${e.id}` }) } : null);

  if (!e) return <EmptyState icon="ticket-outline" title="This event isn't available" />;
  const place = placeOf(e.placeId);
  const mine = tickets.filter((t) => t.eventId === e.id);
  const status = eventStatus(e);
  const over = daysUntil(e.date) < 0;
  const soldOut = e.ticketsLeft === 0;
  const sold = e.ticketsTotal - e.ticketsLeft;

  return (
    <>
      <Screen
        overlap={false}
        hero={
          <Card className="p-0 overflow-hidden">
            <View style={{ height: 190 }}>
              <Photo uri={e.cover} fill icon={EVENT_KIND[e.kind].icon} />
              <View className="absolute top-3 left-3 flex-row gap-2">
                <Badge label={EVENT_KIND[e.kind].label} tone="primary" icon={EVENT_KIND[e.kind].icon} />
                {status ? <Badge label={status.label} tone={status.tone} /> : null}
              </View>
            </View>
            <View className="p-4">
              <View className="flex-row items-start gap-3">
                <DateTile date={e.date} tint size={50} />
                <View className="flex-1">
                  <Text className="text-xl font-extrabold leading-7">{e.title}</Text>
                  <Text className="text-[13px] text-textMuted mt-1">{whenLabel(e)}</Text>
                  <Text className="text-[13px] text-textMuted">{e.venue}</Text>
                </View>
              </View>
              <View className="flex-row items-end justify-between mt-4">
                <View>
                  <Text className="text-xs text-textMuted">Per ticket</Text>
                  <Text className="text-2xl font-extrabold text-primaryDeep">{money(e.price)}</Text>
                </View>
                <Button size="lg" className="px-8" disabled={over || soldOut} onPress={() => setBuying(true)}>
                  <Icon name="ticket" size={18} color={colors.white} />
                  <Text className="font-bold">{over ? "Ended" : soldOut ? "Sold out" : mine.length ? "Get more" : "Get tickets"}</Text>
                </Button>
              </View>
              {!over ? (
                <View className="mt-4">
                  <ProgressBar pct={(sold / e.ticketsTotal) * 100} tone={e.ticketsLeft <= 6 ? "warning" : "primary"} />
                  <Text className="text-xs text-textMuted mt-1.5">
                    {soldOut ? "Sold out" : `${e.ticketsLeft} of ${e.ticketsTotal} tickets left`}
                  </Text>
                </View>
              ) : null}
            </View>
          </Card>
        }
      >
        {mine.length ? (
          <Section title="Your tickets">
            {mine.map((t, i) => (
              <OptionCard key={t.id} className={i < mine.length - 1 ? "mb-3" : undefined} onPress={() => nav.navigate("Ticket", { ticketId: t.id })} accessibilityLabel="Open ticket">
                <Icon name="qr-code" size={26} color={colors.primaryDeep} />
                <View className="flex-1 ml-3">
                  <Text className="font-bold">
                    {t.qty} {t.qty === 1 ? "ticket" : "tickets"} · {money(t.paid, true)}
                  </Text>
                  <Text className="text-xs text-textMuted mt-0.5">Bought {t.bought}</Text>
                </View>
                <Icon name="chevron-forward" size={18} color={colors.textMuted} />
              </OptionCard>
            ))}
          </Section>
        ) : null}

        <Section title="Hosted by">
          <OptionCard onPress={() => nav.navigate("Place", { placeId: place.id })} accessibilityLabel={place.name}>
            <PlaceMark place={place} size={44} />
            <View className="flex-1 ml-3">
              <Text className="font-bold text-[15px]">{place.name}</Text>
              <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
                {placeLine(place)}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.textMuted} />
          </OptionCard>
        </Section>

        <Section title="About">
          <Text className="text-sm leading-[21px]">{e.description}</Text>
        </Section>

        <Section title="Location">
          <MapPreview address={e.address} />
        </Section>
      </Screen>
      <TicketSheet event={e} visible={buying} onClose={() => setBuying(false)} onBought={(id) => nav.navigate("Ticket", { ticketId: id })} />
    </>
  );
}
