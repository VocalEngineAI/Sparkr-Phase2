import React, { useLayoutEffect } from "react";
import { View } from "react-native";
import type { MemberMovement } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { EmptyState, Icon, money, Screen, Text, type IconName } from "@sparkr/ui/components/kit";
import { Coin } from "@sparkr/ui/components/Coin";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// A membership's coin history (Feature 14), opened from the card page's header: every earn,
// redeem, expiry and top-up as a ledger laid out like the business app's coin ledger — day
// labels, a row per movement with a plain outline icon, the amount carrying the coin. A top-up
// shows as the coins it became.

const LEDGER: Record<MemberMovement["kind"], { icon: IconName; label: string }> = {
  earn: { icon: "add-circle-outline", label: "Earned" },
  bonus: { icon: "gift-outline", label: "Bonus coins" },
  topup: { icon: "wallet-outline", label: "Top-up" },
  redeem: { icon: "remove-circle-outline", label: "Paid with coins" },
  wallet_spend: { icon: "card-outline", label: "Paid with coins" },
  expire: { icon: "time-outline", label: "Expired" },
};
const INWARD = new Set<MemberMovement["kind"]>(["earn", "bonus", "topup"]);

export default function MemberHistoryScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"MemberHistory">();
  const { placeOf, membershipOf } = useCustomer();
  const place = placeOf(placeId);
  const m = membershipOf(placeId);
  useLayoutEffect(() => nav.setOptions({ title: `${place.name} · History` }), [nav, place.name]);

  const history = m?.history ?? [];
  const days = history.reduce<{ day: string; items: MemberMovement[] }[]>((acc, h) => {
    const last = acc[acc.length - 1];
    if (last && last.day === h.date) last.items.push(h);
    else acc.push({ day: h.date, items: [h] });
    return acc;
  }, []);

  return (
    <Screen flat>
      {days.length ? (
        <View className="gap-5">
          {days.map((d) => (
            <View key={d.day}>
              <Text className="text-xs text-textMuted">{d.day}</Text>
              {d.items.map((h) => {
                const k = LEDGER[h.kind];
                const inward = INWARD.has(h.kind);
                const coins = h.coins ?? h.amount ?? 0;
                return (
                  <View key={h.id} className="flex-row items-center py-3">
                    <View className="mr-3">
                      <Icon name={k.icon} size={22} color={colors.text} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
                        {k.label}
                      </Text>
                      {h.bill || h.note ? (
                        <Text className="text-xs text-textMuted leading-4" numberOfLines={1}>
                          {h.bill ? `On a ${money(h.bill)} bill` : h.note}
                        </Text>
                      ) : null}
                    </View>
                    <View className="ml-3 flex-row items-center gap-1">
                      <Text className={cn("text-[15px] font-bold", inward ? "text-green" : h.kind === "expire" ? "text-textMuted" : "text-text")}>
                        {inward ? "+" : "−"}
                        {coins}
                      </Text>
                      <Coin size={14} />
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ) : (
        <EmptyState icon="time-outline" title="Nothing yet" detail="Coins show up here after your first visit." />
      )}
    </Screen>
  );
}
