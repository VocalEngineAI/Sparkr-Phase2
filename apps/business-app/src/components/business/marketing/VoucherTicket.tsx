import React from "react";
import { View } from "react-native";
import type { Voucher } from "@sparkr/shared";
import { Badge, money, OptionCard, Text } from "@sparkr/ui/components/kit";
import { Photo } from "@sparkr/ui/components/Photo";
import { cn } from "@sparkr/ui/lib/utils";
import type { HelpItem } from "@sparkr/ui/components/Help";

// A voucher in the business's list, drawn like the customer app's offer cards: its photo as a
// thumbnail (the brand gradient until one is picked), what it is worth and costs in the brand
// colour, the name and its sales. A paused voucher fades back and is tagged. Tapping the card
// opens its menu (edit, pause / resume, delete).

export function VoucherTicket({ v, onPress, last }: { v: Voucher; onPress: () => void; last?: boolean }) {
  const paid = v.kind === "paid";
  const active = v.status === "active";
  const headline = paid ? `${money(v.value)} FOR ${money(v.price ?? 0)}` : `FREE · WORTH ${money(v.value)}`;
  const sales = v.sold ? `${v.sold} ${paid ? "sold" : "claimed"} · ${v.redeemed} redeemed${paid ? ` · ${money(v.revenue)}` : ""}` : paid ? "None sold yet" : "None claimed yet";
  return (
    <OptionCard className={cn(!last && "mb-3")} pad="p-3" onPress={onPress} accessibilityLabel={`${v.title}, ${headline.toLowerCase()}, ${active ? "on sale" : "paused"}`}>
      <View style={{ width: 76, height: 76, borderRadius: 16, overflow: "hidden", opacity: active ? 1 : 0.5 }}>
        <Photo uri={v.image} fill icon="pricetag-outline" />
      </View>
      <View className={cn("flex-1 ml-3", !active && "opacity-60")}>
        <Text className="text-xs font-extrabold text-primaryDeep" numberOfLines={1}>
          {headline}
        </Text>
        <Text className="font-bold text-[15px] mt-0.5" numberOfLines={1}>
          {v.title}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {sales}
        </Text>
      </View>
      {!active ? (
        <View className="ml-2">
          <Badge label="Paused" tone="neutral" />
        </View>
      ) : null}
    </OptionCard>
  );
}

export const VOUCHER_HELP: HelpItem[] = [
  { title: "Open a voucher", text: "Tap a voucher for its menu: Edit, Pause or Resume, and Delete." },
  { title: "Pause", text: "A paused voucher fades and stops being offered in the app until you resume it. Vouchers already bought stay valid in store." },
  { title: "New voucher", text: "Use New in the top-right corner. Paid vouchers are bought upfront; free ones are claimed and redeemed in store." },
];
