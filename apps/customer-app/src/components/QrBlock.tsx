import React from "react";
import { View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { colors } from "@sparkr/ui";
import { Card, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";

// The code staff scan at the counter or the door: a QR with the code spelled out under it.
// `used` greys it out for a ticket or voucher that has been scanned already.

export function QrBlock({ value, label, caption, used, size = 188, valueClassName }: { value: string; label?: string; caption?: string; used?: boolean; size?: number; valueClassName?: string }) {
  return (
    <Card className="items-center py-6">
      {label ? <Text className="text-xs font-semibold text-textMuted mb-4">{label.toUpperCase()}</Text> : null}
      <View style={{ opacity: used ? 0.25 : 1 }}>
        <QRCode value={value} size={size} color={colors.text} backgroundColor={colors.surface} />
      </View>
      <Text className={cn("text-base font-extrabold tracking-[2px] mt-4", used ? "text-textMuted" : valueClassName)}>{value}</Text>
      {caption ? <Text className="text-xs text-textMuted mt-1 text-center">{caption}</Text> : null}
    </Card>
  );
}
