import React, { useLayoutEffect, useState } from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, LinkButton, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { CoinLedger } from "../../components/CoinLedger";
import { JoinSheet, MemberCard, TopUpSheet } from "../../components/Sheets";
import { StatementSheet } from "../../components/StatementSheet";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// One membership (Features 12, 14, 17): the branded card with the QR the cashier scans to add
// or take coins, the coin balance ($1 each at this business; a top-up arrives as coins), and
// the coin history right under it, with a Statement link that picks a period and saves a PDF.
// Member number and dates are on the card itself.

export default function MembershipScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"Membership">();
  const { placeOf, membershipOf } = useCustomer();
  const place = placeOf(placeId);
  const m = membershipOf(placeId);
  const [sheet, setSheet] = useState<"topup" | "join" | "statement" | null>(null);
  useLayoutEffect(() => nav.setOptions({ title: place.name }), [nav, place.name]);

  if (!m)
    return (
      <Screen flat>
        <EmptyState
          icon="card-outline"
          title={`Not a member of ${place.name} yet`}
          action={
            <Button onPress={() => setSheet("join")}>
              <Text>Join free</Text>
            </Button>
          }
        />
        <JoinSheet placeId={placeId} visible={sheet === "join"} onClose={() => setSheet(null)} />
      </Screen>
    );

  return (
    // The same flat page as every other detail screen; the card sits straight on it.
    <Screen flat>
      <View className="mt-2">
        <MemberCard membership={m} />
      </View>
      <Text className="text-xs text-textMuted text-center -mt-3">Show the QR at the counter to earn or spend coins</Text>
      {place.topUpEnabled ? (
        <Button variant="secondary" onPress={() => setSheet("topup")}>
          <Icon name="add-circle-outline" size={18} color={colors.primaryDeep} />
          <Text>Top up coins</Text>
        </Button>
      ) : null}

      {m.expiring ? (
        <View className="flex-row items-center gap-2.5 rounded-card bg-goldTint px-4 py-3">
          <Icon name="time-outline" size={18} color={colors.text} />
          <Text className="text-[13px] flex-1">
            {m.expiring.coins} coins expire {m.expiring.on}
          </Text>
        </View>
      ) : null}

      <Section title="History" action={<LinkButton label="Statement" onPress={() => setSheet("statement")} />}>
        <CoinLedger history={m.history} />
      </Section>

      <TopUpSheet placeId={placeId} visible={sheet === "topup"} onClose={() => setSheet(null)} />
      <StatementSheet membership={m} visible={sheet === "statement"} onClose={() => setSheet(null)} />
    </Screen>
  );
}
