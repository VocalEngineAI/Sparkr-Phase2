import React, { useState } from "react";
import { View } from "react-native";
import type { Place } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Badge, Button, Card, Icon, Text } from "@sparkr/ui/components/kit";
import { CoinPill } from "@sparkr/ui/components/Coin";
import { cn } from "@sparkr/ui/lib/utils";
import { Photo } from "../Photo";
import { placeLine } from "../PlaceCards";
import { JoinSheet, ReserveSheet, WaitlistSheet } from "../Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, openDirections, openState } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// The card a map pin opens (Feature 19, "Tap for details" and "Book or join"): the business,
// whether it's open, what's on this week, what members get, and the three hand-offs:
// directions, reserve / waitlist, and joining, which is the one in brand blue. Used over the
// full Map and over the map on Discover. Carries its own join / reserve / waitlist sheets.

export function PlacePinCard({ place, onClose, compact }: { place: Place; onClose: () => void; compact?: boolean }) {
  const nav = useAppNavigation();
  const { deals, membershipOf } = useCustomer();
  const [sheet, setSheet] = useState<"join" | "reserve" | "waitlist" | null>(null);
  const member = membershipOf(place.id);
  const placeDeals = deals.filter((d) => d.placeId === place.id && (d.liveNow || d.thisWeek));
  const open = openState(place);

  return (
    <>
      <Card className="p-0 overflow-hidden" style={shadows.raised}>
        <View className="flex-row p-3">
          <Photo uri={place.cover} icon={CATEGORY[place.category].icon} style={{ width: compact ? 60 : 76, height: compact ? 60 : 76, borderRadius: 16 }} />
          <View className="flex-1 ml-3">
            <View className="flex-row items-start">
              <Text className="font-extrabold text-base flex-1" numberOfLines={1}>
                {place.name}
              </Text>
              <Button variant="ghost" size="icon" className="w-7 h-7 -mt-1 -mr-1 rounded-full" onPress={onClose} accessibilityLabel="Close">
                <Icon name="close" size={18} color={colors.textMuted} />
              </Button>
            </View>
            <Text className="text-xs text-textMuted" numberOfLines={1}>
              {placeLine(place)}
            </Text>
            <Text className={cn("text-xs font-semibold mt-1", open.open ? "text-green" : "text-textMuted")}>{open.label}</Text>
            <View className="flex-row items-center gap-2 mt-1.5">
              {member ? <CoinPill coins={member.coins} /> : <Badge label={`Join free · ${place.coinRatePct}% back in coins`} tone="primary" icon="sparkles" />}
            </View>
          </View>
        </View>
        {placeDeals.length ? (
          <View className="px-3 pb-1 gap-1.5">
            {placeDeals.slice(0, compact ? 1 : 2).map((d) => (
              <View key={d.id} className="flex-row items-center gap-2 rounded-xl bg-muted px-3 py-2">
                <Text className="text-xs font-extrabold text-primaryDeep">{d.membersOnly && !member ? "MEMBERS" : d.highlight}</Text>
                <Text className="text-xs flex-1" numberOfLines={1}>
                  {d.title} · {d.schedule}
                </Text>
                {d.liveNow ? <View className="w-2 h-2 rounded-full bg-green" /> : null}
              </View>
            ))}
          </View>
        ) : null}
        <View className="flex-row gap-2 p-3">
          <Button variant="outline" size="sm" className={compact ? "px-3" : "flex-1"} onPress={() => void openDirections(place)} accessibilityLabel="Directions">
            <Icon name="navigate-outline" size={15} color={colors.primaryDeep} />
            {compact ? null : <Text>Directions</Text>}
          </Button>
          {place.reservations || place.waitlist ? (
            <Button variant="outline" size="sm" className="flex-1" onPress={() => setSheet(place.reservations ? "reserve" : "waitlist")}>
              <Icon name="calendar-outline" size={15} color={colors.primaryDeep} />
              <Text>{place.reservations ? "Reserve" : "Waitlist"}</Text>
            </Button>
          ) : null}
          <Button size="sm" className="flex-1" onPress={() => (member ? nav.navigate("Place", { placeId: place.id }) : setSheet("join"))}>
            {member ? null : <Icon name="sparkles" size={15} color={colors.onPrimary} />}
            <Text>{member ? "View" : "Join free"}</Text>
          </Button>
        </View>
      </Card>

      <JoinSheet placeId={place.id} visible={sheet === "join"} onClose={() => setSheet(null)} />
      <ReserveSheet placeId={place.id} visible={sheet === "reserve"} onClose={() => setSheet(null)} onBooked={(id) => nav.navigate("Booking", { bookingId: id })} />
      <WaitlistSheet placeId={place.id} visible={sheet === "waitlist"} onClose={() => setSheet(null)} />
    </>
  );
}
