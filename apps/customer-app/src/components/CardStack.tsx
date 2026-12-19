import React, { useState } from "react";
import { View } from "react-native";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";
import type { Membership } from "@sparkr/shared";
import { shadows } from "@sparkr/ui";
import { Button } from "@sparkr/ui/components/kit";
import { useCardPopup } from "./CardPopup";
import { MemberCard as BusinessCard } from "./Sheets";
import { useCustomer } from "../context/CustomerContext";

// The customer's member cards stacked like a phone wallet (on Me): every card folded to its
// top strip except the one in front, shown whole at the bottom of the stack. Tapping any card
// pops it up over a blurred screen (CardPopup), and it stays in front once the pop-up closes.

/** How much of a folded card shows above the one stacked over it. */
const STRIP = 84;
const TUCK = 20;

/** A membership as a full-width wallet card: the card the business designed in its app
 *  (shared `MembershipCard`). `folded`: stacked under the next card, only its top strip
 *  (business name and coins) showing. Any tap pops the card up (CardPopup). */
function MemberCard({ m, onPress, folded }: { m: Membership; onPress: () => void; folded?: boolean }) {
  const { placeOf } = useCustomer();
  const place = placeOf(m.placeId);
  const reduce = useReducedMotion();
  return (
    <Animated.View
      layout={reduce ? undefined : LinearTransition.duration(260)}
      style={[shadows.card, { borderRadius: 22 }, folded ? { height: STRIP, marginBottom: -TUCK, overflow: "hidden" } : null]}
    >
      <Button
        variant="ghost"
        className="h-auto p-0 flex-col items-stretch justify-start bg-transparent active:bg-transparent active:opacity-90"
        style={{ borderRadius: 22, overflow: "hidden" }}
        onPress={onPress}
        accessibilityLabel={`${place.name} member card, ${m.coins} coins`}
        accessibilityHint="Opens the card"
      >
        <BusinessCard membership={m} />
      </Button>
    </Animated.View>
  );
}

export function CardStack({ memberships, onOpen }: { memberships: Membership[]; onOpen: (placeId: string) => void }) {
  const popup = useCardPopup();
  const [front, setFront] = useState(memberships[0]?.placeId);
  const current = memberships.find((m) => m.placeId === front) ?? memberships[0];
  // The front card always sits last, so nothing covers it.
  const order = [...memberships.filter((m) => m !== current), current];
  return (
    <View>
      {order.map((m) => (
        <MemberCard
          key={m.placeId}
          m={m}
          folded={m !== current}
          onPress={() => {
            setFront(m.placeId);
            popup.open(m, () => onOpen(m.placeId));
          }}
        />
      ))}
    </View>
  );
}
