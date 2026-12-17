import React, { useLayoutEffect, useState } from "react";
import { View } from "react-native";
import type { MemberMovement } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, IconTile, ListRow, money, Screen, Section, Text, type IconName, type Tone } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { JoinSheet, MemberCard, TopUpSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { birthdayLabel } from "../../lib/format";
import { useAppNavigation, useParams } from "../../navigation/types";

// One membership (Features 12, 14, 17): the branded card with the QR the cashier scans to add
// or take coins, the coin balance ($1 each at this business) and any top-up wallet balance,
// and every earn, redeem, expiry and top-up.

const MOVE: Record<MemberMovement["kind"], { icon: IconName; tone: Tone; label: string }> = {
  earn: { icon: "add-circle", tone: "success", label: "Earned" },
  bonus: { icon: "gift", tone: "accent", label: "Bonus" },
  redeem: { icon: "remove-circle", tone: "primary", label: "Paid with coins" },
  expire: { icon: "time", tone: "neutral", label: "Expired" },
  topup: { icon: "wallet", tone: "primary", label: "Wallet top-up" },
  wallet_spend: { icon: "card", tone: "warning", label: "Paid from wallet" },
};

export default function MembershipScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"Membership">();
  const { placeOf, membershipOf, profile } = useCustomer();
  const place = placeOf(placeId);
  const m = membershipOf(placeId);
  const [sheet, setSheet] = useState<"topup" | "join" | null>(null);
  useLayoutEffect(() => nav.setOptions({ title: place.name }), [nav, place.name]);

  if (!m)
    return (
      <Screen>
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
    // No blue band behind the card: it sits straight on the cream page.
    <Screen band={false}>
      {/* The wallet balance on the card is the top-up button. */}
      <MemberCard membership={m} onTopUp={() => setSheet("topup")} />
      <Text className="text-xs text-textMuted text-center -mt-3">Show the QR at the counter to earn or spend coins</Text>

      {m.expiring ? (
        <View className="flex-row items-center gap-2.5 rounded-card bg-peachTint px-4 py-3">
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
          <ListRow icon="storefront-outline" title={`Visit ${place.name}`} onPress={() => nav.navigate("Place", { placeId })} last />
        </View>
      </Section>

      <Section title="History">
        {m.history.length ? (
          m.history.map((h, i) => {
            const k = MOVE[h.kind];
            const coins = h.coins !== undefined;
            const plus = h.kind === "earn" || h.kind === "bonus" || h.kind === "topup";
            return (
              <View key={h.id} className={cn("flex-row items-center py-3", i < m.history.length - 1 && "border-b border-border")}>
                <IconTile icon={k.icon} tone={k.tone} size={40} />
                <View className="flex-1 ml-3">
                  <Text className="text-[15px] font-semibold">{k.label}</Text>
                  <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
                    {h.date}
                    {h.bill ? ` · on a ${money(h.bill)} bill` : ""}
                    {h.note && !h.bill ? ` · ${h.note}` : ""}
                  </Text>
                </View>
                <Text className={cn("font-bold", plus ? "text-green" : h.kind === "expire" ? "text-textMuted" : "text-text")}>
                  {plus ? "+" : "−"}
                  {coins ? `${h.coins}` : money(h.amount ?? 0)}
                  {coins ? <Text className="text-xs text-textMuted"> coins</Text> : null}
                </Text>
              </View>
            );
          })
        ) : (
          <Text className="text-sm text-textMuted">Nothing yet. Coins show up here after your first visit.</Text>
        )}
      </Section>

      <TopUpSheet placeId={placeId} visible={sheet === "topup"} onClose={() => setSheet(null)} />
    </Screen>
  );
}
