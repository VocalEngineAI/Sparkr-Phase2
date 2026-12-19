import React from "react";
import { View } from "react-native";
import { Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";

// The one details table: label on the left in small grey type, the value bold on the right,
// tight rows with a hairline between. Used wherever a page lists facts about one thing (a
// voucher, a gift card, a booking, a membership, a business's hours, what a business sees when
// you join), so every details block in the app reads the same.

export type DetailRow = readonly [label: string, value: string];

export function DetailRows({ rows, className }: { rows: readonly DetailRow[]; className?: string }) {
  return (
    <View className={className}>
      {rows.map(([k, v], i) => (
        <View key={k} className={cn("flex-row justify-between items-start py-1.5", i < rows.length - 1 && "border-b border-border")}>
          <Text className="text-xs text-textMuted mr-4" style={{ lineHeight: 18 }}>
            {k}
          </Text>
          <Text className="text-[13px] font-semibold flex-1 text-right" style={{ lineHeight: 18 }}>
            {v}
          </Text>
        </View>
      ))}
    </View>
  );
}
