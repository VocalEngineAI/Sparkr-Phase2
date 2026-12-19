import React from "react";
import { Alert, View } from "react-native";
import type { GiftCard, WaitlistSpot } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, Button, Icon, money, OptionCard, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../context/CustomerContext";

// The rows for what a customer holds, shared by the Activity hub and the full lists behind its
// "View all" links: a gift card (in My Gift Cards) and a live waitlist spot. Bookings have theirs
// in BookingsScreen (`BookingRow`); vouchers and tickets are drawn as the real thing in
// `Tickets.tsx`.

/** A gift card, sent or received, with where it stands. */
export function GiftRow({ g, onPress, last }: { g: GiftCard; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  const received = g.direction === "received";
  return (
    <OptionCard className={cn(!last && "mb-3")} onPress={onPress} accessibilityLabel={`${money(g.amount)} gift card`}>
      <View className="mr-3">
        <Icon name="gift-outline" size={22} color={colors.text} />
      </View>
      <View className="flex-1">
        <Text className="font-bold text-[15px]" numberOfLines={1}>
          {money(g.amount)} · {placeOf(g.placeId).name}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {received ? `From ${g.person}` : `To ${g.person}`} · {g.date}
        </Text>
      </View>
      <View className="self-stretch justify-center ml-2">
        <Badge label={received ? (g.status === "pending" ? "Claim" : "In wallet") : g.status === "pending" ? "Sent" : "Claimed"} tone={received && g.status === "pending" ? "accent" : g.status === "claimed" ? "success" : "neutral"} />
      </View>
    </OptionCard>
  );
}

/** A spot on a waitlist right now: the place in line, the wait, and a way to leave. */
export function WaitlistRow({ w, last }: { w: WaitlistSpot; last?: boolean }) {
  const { placeOf, leaveWaitlist } = useCustomer();
  const toast = useToast();
  const place = placeOf(w.placeId);
  return (
    <View className={cn("flex-row items-center py-3", !last && "border-b border-border")}>
      <View className="w-12 h-12 rounded-2xl bg-primaryTint items-center justify-center">
        <Text className="text-[10px] font-bold text-primaryDeep">NO.</Text>
        <Text className="text-base font-extrabold text-primaryDeep -mt-0.5">{w.position}</Text>
      </View>
      <View className="flex-1 ml-3">
        <Text className="font-bold text-[15px]">{place.name}</Text>
        <Text className="text-xs text-textMuted mt-0.5">
          About {w.quoteMins} min · party of {w.party} · joined {w.joinedAt}
        </Text>
      </View>
      <Button
        variant="ghost"
        size="sm"
        onPress={() =>
          Alert.alert(`Leave the waitlist at ${place.name}?`, undefined, [
            { text: "Stay", style: "cancel" },
            {
              text: "Leave",
              style: "destructive",
              onPress: () => {
                leaveWaitlist(w.id);
                toast.info("You've left the waitlist");
              },
            },
          ])
        }
      >
        <Text className="text-coral">Leave</Text>
      </Button>
    </View>
  );
}
