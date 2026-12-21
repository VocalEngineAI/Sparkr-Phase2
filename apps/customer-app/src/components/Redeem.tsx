import React, { useState } from "react";
import { View } from "react-native";
import { Button, Text } from "@sparkr/ui/components/kit";
import { JoinSheet } from "./Sheets";
import { useCustomer } from "../context/CustomerContext";
import { useAppNavigation, type DetailParamList } from "../navigation/types";

// The one redemption rule: anyone can look at a happy hour, deal, promotion or voucher, but only
// a member of that business can redeem it. Everyone else sees Redeem switched off, with Become a
// member (free) beside it. A voucher on sale has the same row with Buy / Claim in Redeem's place,
// which works for everyone: buying is open, redeeming isn't.

export function RedeemActions({ placeId, onRedeem, onJoin, buy }: { placeId: string; onRedeem: () => void; onJoin: () => void; /** In place of Redeem, on a voucher not bought yet. */ buy?: { label: string; onPress: () => void } }) {
  const { membershipOf } = useCustomer();
  const member = !!membershipOf(placeId);
  return (
    <View className="flex-row flex-1 gap-2.5">
      {member ? null : (
        <Button variant="outline" className="flex-1 px-3" onPress={onJoin}>
          <Text>Become a member</Text>
        </Button>
      )}
      {buy ? (
        <Button className="flex-1 px-3" onPress={buy.onPress}>
          <Text>{buy.label}</Text>
        </Button>
      ) : (
        <Button className="flex-1 px-3" disabled={!member} onPress={onRedeem} accessibilityHint={member ? undefined : "Members of this business only"}>
          <Text>Redeem</Text>
        </Button>
      )}
    </View>
  );
}

/**
 * Redeeming from a pop-up: a member goes to the offer's own page, whose QR staff scan (`RedeemScreen`);
 * anyone else gets the join sheet. Either way the pop-up closes first (`onClose(true)`: the customer is moving on).
 * Render `joinSheet` outside the pop-up, so it outlives it.
 */
export function useRedeem(onClose: (leaving?: boolean) => void) {
  const nav = useAppNavigation();
  const [joining, setJoining] = useState<string | null>(null);
  return {
    actions: (placeId: string, { redeem, buy }: { redeem?: DetailParamList["Redeem"]; buy?: { label: string; onPress: () => void } }) => (
      <RedeemActions
        placeId={placeId}
        buy={buy}
        onRedeem={() => {
          onClose(true);
          if (redeem) nav.navigate("Redeem", redeem);
        }}
        onJoin={() => {
          onClose(true);
          // iOS can't present the join sheet while this one is still closing.
          setTimeout(() => setJoining(placeId), 350);
        }}
      />
    ),
    joinSheet: joining ? <JoinSheet placeId={joining} visible onClose={() => setJoining(null)} /> : null,
  };
}
