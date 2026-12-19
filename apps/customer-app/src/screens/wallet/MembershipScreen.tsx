import React, { useLayoutEffect, useState } from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { JoinSheet, MemberCard, TopUpSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { birthdayLabel } from "../../lib/format";
import { useAppNavigation, useParams } from "../../navigation/types";

// One membership (Features 12, 14, 17): the branded card with the QR the cashier scans to add
// or take coins, the coin balance ($1 each at this business; a top-up arrives as coins), and
// the card's details. The coin history is its own page (MemberHistoryScreen), from the
// "History" button in the header.

export default function MembershipScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"Membership">();
  const { placeOf, membershipOf, profile } = useCustomer();
  const place = placeOf(placeId);
  const m = membershipOf(placeId);
  const [sheet, setSheet] = useState<"topup" | "join" | null>(null);
  useLayoutEffect(
    () =>
      nav.setOptions({
        title: place.name,
        // Top right: the coin history, on its own page.
        headerRight: () =>
          m ? (
            <Button variant="ghost" size="sm" className="h-9 px-2 gap-1.5 active:bg-transparent active:opacity-70" onPress={() => nav.navigate("MemberHistory", { placeId })} accessibilityLabel="Coin history">
              <Icon name="time-outline" size={18} color={colors.primaryDeep} />
              <Text className="text-primaryDeep font-semibold">History</Text>
            </Button>
          ) : null,
      }),
    [nav, place.name, placeId, !!m]
  );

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

      <Section title="Details">
        {[
          ["Member since", m.since],
          ["Member no.", m.memberNo],
          ["Birthday", birthdayLabel(profile.birthday) || "Not added"],
        ].map(([k, v], i, a) => (
          <View key={k} className={cn("flex-row justify-between py-3", i < a.length - 1 && "border-b border-border")}>
            <Text className="text-sm text-textMuted">{k}</Text>
            <Text className="text-sm font-semibold">{v}</Text>
          </View>
        ))}
        <View className="mt-3">
          <ListRow tile={<Icon name="storefront-outline" size={22} color={colors.text} />} title={`Visit ${place.name}`} onPress={() => nav.navigate("Place", { placeId })} last />
        </View>
      </Section>

      <TopUpSheet placeId={placeId} visible={sheet === "topup"} onClose={() => setSheet(null)} />
    </Screen>
  );
}
