import React, { useLayoutEffect } from "react";
import { Share, View } from "react-native";
import { Icon } from "@sparkr/ui/components/icons";
import { colors, shadows } from "@sparkr/ui";
import { Badge, Button, Card, EmptyState, money, ProgressBar, Screen, Section, StatGrid, Text } from "@sparkr/ui/components/kit";
import { DateTile } from "@sparkr/ui/components/DateTile";
import { DetailRows } from "@sparkr/ui/components/DetailRows";
import { ScrimPhoto } from "@sparkr/ui/components/Photo";
import { useToast } from "@sparkr/ui/components/Toast";
import { useInfluencer } from "../../context/InfluencerContext";
import type { HelpItem } from "@sparkr/ui/components/Help";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";
import { EVENT_STATUS, eventWhen } from "./EventsScreen";

// One promotable event: its poster (the business's event photo, as the customer sees it),
// what it pays per ticket, ask to join, and once the business approves, the unique code and
// link to share plus referral tracking (tickets, clicks, commission).

/** Behind the ⓘ on Ticket sales: how event promotion works, step by step. */
const HOW_IT_WORKS: HelpItem[] = [
  { title: "Ask to promote", text: "The business approves who can promote its event." },
  { title: "Get your code", text: "A unique code and link, just for you." },
  { title: "Share it", text: "Post it on your own accounts; Sparkr never posts for you." },
  { title: "Earn per ticket", text: "Commission on every ticket bought with it, paid to your Stripe account." },
];

const POSTER_HEIGHT = 200;

export default function EventDetailScreen({ navigation, route }: InfluencerMoreScreenProps<"EventDetail">) {
  const toast = useToast();
  const { events, requestEvent } = useInfluencer();
  const e = events.find((x) => x.id === route.params.eventId);

  useLayoutEffect(() => {
    if (e) navigation.setOptions({ title: e.business });
  }, [navigation, e?.business]);

  if (!e) return <EmptyState icon="ticket-outline" title="Event not found" />;

  const s = EVENT_STATUS[e.status];
  const soldPct = Math.round(((e.capacity - e.ticketsLeft) / e.capacity) * 100);
  const earned = (e.ticketsSold ?? 0) * e.commission;

  const share = () => Share.share({ message: `Grab tickets for ${e.title} at ${e.business} (${eventWhen(e)}). Use my code ${e.code}: ${e.link}` }).catch(() => {});

  return (
    <Screen>
      {/* The poster, as the customer app draws an event: the photo under a scrim, the date tile,
          the status, and the title over the fade. */}
      <View style={[shadows.card, { borderRadius: 20 }]}>
        <ScrimPhoto uri={e.photoUri} style={{ height: POSTER_HEIGHT, borderRadius: 20 }} from={0.3}>
          <View style={{ position: "absolute", top: 12, right: 12 }}>
            <DateTile date={e.dateIso} />
          </View>
          <View style={{ position: "absolute", top: 12, left: 12 }}>
            <Badge label={s.label} tone={s.tone} />
          </View>
          <View style={{ position: "absolute", left: 16, right: 16, bottom: 16 }}>
            <Text className="text-xl font-extrabold text-white" numberOfLines={2} style={{ lineHeight: 26 }}>
              {e.title}
            </Text>
            <Text className="text-[13px] text-white/80 mt-0.5" numberOfLines={1}>
              {e.business} · {eventWhen(e)}
            </Text>
          </View>
        </ScrimPhoto>
      </View>

      <View className="flex-row items-end justify-between">
        <View>
          <Text className="text-xs text-textMuted">You earn</Text>
          <Text className="text-[22px] font-extrabold text-primaryDeep">{money(e.commission)} per ticket</Text>
        </View>
        {e.status === "open" ? (
          <Button
            onPress={() => {
              requestEvent(e.id);
              toast.success("Request sent", `${e.business} approves it, then your code appears here.`);
            }}
          >
            <Text>Ask to promote</Text>
          </Button>
        ) : null}
      </View>

      {e.status === "requested" ? (
        <Card>
          <View className="flex-row items-center">
            <View className="w-7 items-center">
              <Icon name="hourglass-outline" size={24} color={colors.text} />
            </View>
            <View className="flex-1 ml-3">
              <Text className="font-bold">Waiting for {e.business}</Text>
              <Text className="text-[13px] text-textMuted mt-0.5">Your code and link appear here once they approve.</Text>
            </View>
          </View>
        </Card>
      ) : e.status === "approved" ? (
        <>
          {/* The code in brand blue on a white card, as the customer app shows a voucher code. */}
          <Card>
            <Text className="text-xs text-textMuted">Your code</Text>
            <View className="flex-row items-center justify-between mt-0.5">
              <Text className="text-[28px] leading-9 font-extrabold text-primaryDeep tracking-widest">{e.code}</Text>
              <Button variant="secondary" size="sm" onPress={share}>
                <Icon name="share-outline" size={15} color={colors.primaryDeep} />
                <Text>Share</Text>
              </Button>
            </View>
            <Text className="text-xs text-textMuted mt-1" numberOfLines={1}>
              {e.link}
            </Text>
          </Card>

          <Section title="Your referrals">
            <StatGrid
              items={[
                { label: "Tickets sold", value: String(e.ticketsSold ?? 0), hint: "Through your code or link" },
                { label: "Commission", value: money(earned), tone: "success", hint: `${money(e.commission)} each` },
                { label: "Link clicks", value: String(e.clicks ?? 0), hint: "People who opened it" },
                { label: "Conversion", value: e.clicks ? `${Math.round(((e.ticketsSold ?? 0) / e.clicks) * 100)}%` : "–", hint: "Clicks that bought" },
              ]}
            />
          </Section>
        </>
      ) : null}

      <Section title="Ticket sales" subtitle={`${e.capacity - e.ticketsLeft} of ${e.capacity} sold`} help={HOW_IT_WORKS}>
        <ProgressBar pct={soldPct} tone="accent" />
        <DetailRows
          className="mt-3"
          rows={[
            ["Ticket price", money(e.price)],
            ["Tickets left", String(e.ticketsLeft)],
            ["Venue", e.venue],
            ["When", eventWhen(e)],
          ]}
        />
      </Section>
    </Screen>
  );
}
