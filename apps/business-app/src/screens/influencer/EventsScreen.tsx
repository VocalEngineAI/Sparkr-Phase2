import React, { useState } from "react";
import { View } from "react-native";
import type { PromoEvent } from "@sparkr/shared";
import { Badge, Button, EmptyState, money, OptionCard, Screen, Segmented, StatGrid, Text, type Tone } from "../../components/business/kit";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Event promotion (docs/07, influencer side): browse published events businesses opened to
// promotion with the commission each pays per ticket, ask to join, and once approved share a
// unique code / link and track tickets sold and commission per event.

export const EVENT_STATUS: Record<PromoEvent["status"], { label: string; tone: Tone }> = {
  open: { label: "Open to join", tone: "primary" },
  requested: { label: "Waiting for approval", tone: "accent" },
  approved: { label: "Promoting", tone: "success" },
};

export function eventDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return { month: date.toLocaleDateString("en-US", { month: "short" }), day: d, weekday: date.toLocaleDateString("en-US", { weekday: "short" }) };
}

export default function EventsScreen({ navigation }: InfluencerMoreScreenProps<"Events">) {
  const { events } = useInfluencer();
  const [tab, setTab] = useState<"browse" | "mine">("browse");
  const mine = events.filter((e) => e.status !== "open");
  const shown = tab === "browse" ? events.filter((e) => e.status === "open") : mine;
  const sold = mine.reduce((n, e) => n + (e.ticketsSold ?? 0), 0);
  const earned = mine.reduce((n, e) => n + (e.ticketsSold ?? 0) * e.commission, 0);

  return (
    <Screen>
      <StatGrid
        items={[
          { label: "Tickets through you", value: String(sold), hint: `${mine.filter((e) => e.status === "approved").length} active codes` },
          { label: "Commission earned", value: money(earned), tone: "success", hint: "Paid to your Stripe account" },
        ]}
      />

      <Segmented
        options={[
          ["browse", `Browse (${events.filter((e) => e.status === "open").length})`],
          ["mine", `Promoting (${mine.length})`],
        ]}
        value={tab}
        onChange={setTab}
      />

      {shown.length ? (
        <View className="gap-3">
          {shown.map((e) => {
            const d = eventDate(e.dateIso);
            const s = EVENT_STATUS[e.status];
            return (
              <OptionCard key={e.id} column onPress={() => navigation.navigate("EventDetail", { eventId: e.id })}>
                <View className="flex-row items-start">
                  <View className="w-14 h-16 rounded-2xl bg-peachTint items-center justify-center mr-3">
                    <Text className="text-[10px] font-semibold text-peach uppercase">{d.month}</Text>
                    <Text className="text-xl font-extrabold text-peach leading-7">{d.day}</Text>
                    <Text className="text-[10px] text-peach">{d.weekday}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs text-textMuted">{e.business}</Text>
                    <Text className="text-base font-bold leading-[22px]" numberOfLines={2}>
                      {e.title}
                    </Text>
                    <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
                      {e.time} · {e.venue}
                    </Text>
                  </View>
                </View>
                <View className="flex-row items-center justify-between mt-3">
                  <Text className="text-[15px] font-extrabold text-primaryDeep">{money(e.commission)} per ticket</Text>
                  <Badge label={s.label} tone={s.tone} />
                </View>
                {e.status === "approved" ? (
                  <Text className="text-xs text-textMuted mt-2">
                    Code {e.code} · {e.ticketsSold} sold · {money((e.ticketsSold ?? 0) * e.commission)} earned
                  </Text>
                ) : (
                  <Text className="text-xs text-textMuted mt-2">
                    {money(e.price)} tickets · {e.ticketsLeft} of {e.capacity} left
                  </Text>
                )}
              </OptionCard>
            );
          })}
        </View>
      ) : (
        <EmptyState icon="ticket-outline" title={tab === "browse" ? "No events to join right now" : "Not promoting any events"} detail={tab === "browse" ? "New events show up here as businesses open them to influencers." : "Join an event from Browse to get your code."}
          action={
            tab === "mine" ? (
              <Button onPress={() => setTab("browse")}>
                <Text>Browse events</Text>
              </Button>
            ) : undefined
          }
        />
      )}

    </Screen>
  );
}
