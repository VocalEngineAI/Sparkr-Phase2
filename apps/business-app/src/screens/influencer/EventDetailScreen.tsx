import React, { useLayoutEffect } from "react";
import { Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { Badge, Button, Card, EmptyState, IconTile, InfoBanner, ListCard, money, ProgressBar, Screen, Section, StatGrid, Text, type IconName } from "../../components/business/kit";
import { useToast } from "../../components/business/Toast";
import { useInfluencer } from "../../context/InfluencerContext";
import { cn } from "../../lib/utils";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";
import { EVENT_STATUS, eventDate } from "./EventsScreen";

// One promotable event: what it pays per ticket, ask to join, and once the business approves,
// the unique code and link to share plus referral tracking (tickets, clicks, commission).

export default function EventDetailScreen({ navigation, route }: InfluencerMoreScreenProps<"EventDetail">) {
  const toast = useToast();
  const { events, requestEvent } = useInfluencer();
  const e = events.find((x) => x.id === route.params.eventId);

  useLayoutEffect(() => {
    if (e) navigation.setOptions({ title: e.business });
  }, [navigation, e?.business]);

  if (!e) return <EmptyState icon="ticket-outline" title="Event not found" />;

  const d = eventDate(e.dateIso);
  const s = EVENT_STATUS[e.status];
  const soldPct = Math.round(((e.capacity - e.ticketsLeft) / e.capacity) * 100);
  const earned = (e.ticketsSold ?? 0) * e.commission;

  const share = () =>
    Share.share({ message: `Grab tickets for ${e.title} at ${e.business} (${d.weekday} ${d.month} ${d.day}, ${e.time}). Use my code ${e.code}: ${e.link}` }).catch(() => {});

  return (
    <Screen
      hero={
        <Card>
          <View className="flex-row items-start">
            <View className="w-16 h-[72px] rounded-2xl bg-peachTint items-center justify-center mr-3">
              <Text className="text-[11px] font-semibold text-peach uppercase">{d.month}</Text>
              <Text className="text-2xl font-extrabold text-peach leading-8">{d.day}</Text>
              <Text className="text-[11px] text-peach">{d.weekday}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-xl font-extrabold leading-7">{e.title}</Text>
              <Text className="text-[13px] text-textMuted mt-1">
                {e.time} · {e.venue}
              </Text>
            </View>
          </View>
          <View className="flex-row items-end justify-between mt-4">
            <View>
              <Text className="text-xs text-textMuted">You earn</Text>
              <Text className="text-[22px] font-extrabold text-primaryDeep">{money(e.commission)} per ticket</Text>
            </View>
            <Badge label={s.label} tone={s.tone} />
          </View>
        </Card>
      }
    >
      {e.status === "open" ? (
        <Button
          size="lg"
          onPress={() => {
            requestEvent(e.id);
            toast.success("Request sent", `${e.business} approves it, then your code appears here.`);
          }}
        >
          <Ionicons name="hand-right-outline" size={18} color={colors.onPrimary} />
          <Text>Ask to promote</Text>
        </Button>
      ) : e.status === "requested" ? (
        <Card>
          <View className="flex-row items-center">
            <IconTile icon="hourglass-outline" tone="accent" size={44} />
            <View className="flex-1 ml-3">
              <Text className="font-bold">Waiting for {e.business}</Text>
              <Text className="text-[13px] text-textMuted mt-0.5">Your code and link appear here once they approve.</Text>
            </View>
          </View>
        </Card>
      ) : (
        <>
          <Card tone="primary">
            <Text className="text-xs text-white/80">Your code</Text>
            <View className="flex-row items-center justify-between mt-0.5">
              <Text className="text-[28px] font-extrabold text-white tracking-widest">{e.code}</Text>
              <Button variant="secondary" size="sm" className="bg-white" onPress={share}>
                <Ionicons name="share-outline" size={15} color={colors.primaryDeep} />
                <Text>Share</Text>
              </Button>
            </View>
            <Text className="text-xs text-white/80 mt-1" numberOfLines={1}>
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
      )}

      <Section title="Ticket sales" subtitle={`${e.capacity - e.ticketsLeft} of ${e.capacity} sold`}>
        <ProgressBar pct={soldPct} tone="accent" />
        <Text className="text-xs text-textMuted mt-2">
          {money(e.price)} per ticket · {e.ticketsLeft} left · sales stop automatically when it sells out
        </Text>
      </Section>

      <Section title="How it works">
        <ListCard>
          {(
            [
              ["hand-right-outline", "Ask to promote", "The business approves who can promote its event."],
              ["qr-code-outline", "Get your code", "A unique code and link, just for you."],
              ["share-social-outline", "Share it", "Post it on your own accounts; Sparkr never posts for you."],
              ["cash-outline", "Earn per ticket", "Commission on every ticket bought with it, paid to your Stripe account."],
            ] as [IconName, string, string][]
          ).map(([icon, title, detail], i, list) => (
            <View key={title} className={cn("flex-row items-center py-3.5", i < list.length - 1 && "border-b border-border")}>
              <IconTile icon={icon} tone="accent" size={40} />
              <View className="flex-1 ml-3">
                <Text className="font-semibold">{title}</Text>
                <Text className="text-[13px] text-textMuted mt-0.5">{detail}</Text>
              </View>
            </View>
          ))}
        </ListCard>
      </Section>

      <InfoBanner text="Sales and commission are tracked for tickets bought on Sparkr with your code or link. Customer details are never shared, and earnings aren't guaranteed." />
    </Screen>
  );
}
