import React from "react";
import { View } from "react-native";
import type { PlaceVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, money, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../context/CustomerContext";

// The voucher coupon, shared by every voucher in the app (on sale, saved, owned) so they all look
// the same. The whole card is one tap; buying and redeeming happen in what it opens.

const STUB_W = 100;
const NOTCH = 18;

/**
 * A voucher as a paper coupon, no picture: the body carries the business and the title, a
 * perforation (two page-coloured notches and a dashed rule) tears it from the stub, and the
 * stub carries what it is worth, in the brand blue. Every third card is the tinted one: pale blue
 * paper with a solid blue stub.
 */
export function VoucherCoupon({
  placeId,
  title,
  value,
  price,
  footer,
  footerIcon,
  onPress,
  accessibilityLabel,
  showPlace = true,
  index = 0,
  last,
  spent,
  pageColor = colors.paper,
  children,
}: {
  placeId: string;
  title: string;
  value: number;
  /** What it costs (or cost); nothing for a free voucher. */
  price?: number;
  /** The small line along the bottom ("Terms of use", "Valid until …"). */
  footer: string;
  footerIcon: React.ComponentProps<typeof Icon>["name"];
  onPress: () => void;
  accessibilityLabel: string;
  showPlace?: boolean;
  /** Position in the list; every third card is the tinted one. */
  index?: number;
  last?: boolean;
  /** Used or expired: the coupon fades back. */
  spent?: boolean;
  /** The page behind the card, which the notches are cut out of. */
  pageColor?: string;
  /** Drawn over the coupon (a stamp). */
  children?: React.ReactNode;
}) {
  const { placeOf } = useCustomer();
  const place = placeOf(placeId);
  const tinted = index % 3 === 1;
  const bg = tinted ? colors.primaryTint : colors.surface;
  const stubBg = tinted ? colors.primaryDeep : colors.primaryTint;
  const dash = tinted ? "rgba(22,48,74,0.22)" : colors.muted;
  return (
    <View className={cn(!last && "mb-3")} style={[shadows.card, { borderRadius: 20 }]}>
      <Button
        variant="ghost"
        className={cn("h-auto p-0 rounded-[20px] overflow-hidden items-stretch justify-start", tinted ? "active:opacity-90" : "active:bg-muted")}
        // The white card keeps a hairline edge so it (and its notches) read on the pale page.
        // Grows with its text (a long name wraps rather than being cut off), never below 124.
        style={{ minHeight: 124, backgroundColor: bg, borderWidth: tinted ? 0 : 1, borderColor: colors.muted }}
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
      >
        <View className="flex-row flex-1 w-full" style={{ opacity: spent ? 0.45 : 1 }}>
          {/* The body */}
          <View className="flex-1 justify-between gap-2.5 pl-5 pr-3 py-4">
            <Text className="text-[10px] font-extrabold tracking-[1.2px] leading-[14px] text-textMuted">
              {(showPlace ? place.name : "Voucher").toUpperCase()}
            </Text>
            <Text className="text-[17px] font-extrabold leading-[22px] text-text" numberOfLines={2}>
              {title}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Icon name={footerIcon} size={15} color={colors.textMuted} />
              <Text className="flex-1 text-[10px] font-bold tracking-[1px] text-textMuted">{footer.toUpperCase()}</Text>
            </View>
          </View>

          {/* The perforation: a dashed rule between two notches cut out of the top and bottom edges.
              Dashes are drawn as views, since a dashed border on one side only doesn't render on Android. */}
          <View style={{ width: NOTCH, alignItems: "center" }}>
            <View style={{ flex: 1, width: 1.5, marginVertical: NOTCH / 2 + 6, justifyContent: "space-evenly" }}>
              {Array.from({ length: 7 }, (_, i) => (
                <View key={i} style={{ width: 1.5, height: 6, borderRadius: 1, backgroundColor: dash }} />
              ))}
            </View>
            <View pointerEvents="none" style={{ position: "absolute", top: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: pageColor }} />
            <View pointerEvents="none" style={{ position: "absolute", bottom: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: pageColor }} />
          </View>

          {/* The stub: what the coupon is worth, and what it costs. */}
          <View className="items-center justify-center px-2" style={{ width: STUB_W, backgroundColor: stubBg }}>
            <Text className={cn("text-[26px] font-extrabold leading-[30px]", tinted ? "text-white" : "text-primaryDeep")} numberOfLines={1} adjustsFontSizeToFit>
              {price ? money(value) : "FREE"}
            </Text>
            <Text className={cn("text-[10px] font-bold tracking-[1px] mt-0.5", tinted ? "text-white/80" : "text-primaryDeep/80")}>
              {price ? `FOR ${money(price)}` : `WORTH ${money(value)}`}
            </Text>
          </View>
        </View>
      </Button>
      {children}
    </View>
  );
}

/** A voucher on sale as a coupon: a tap opens its terms, with Buy / Claim there. */
export function SaleCoupon({ voucher, onView, saved, showPlace = true, ...rest }: { voucher: PlaceVoucher; onView: () => void; saved?: boolean; showPlace?: boolean; index?: number; last?: boolean }) {
  const { placeOf } = useCustomer();
  const price = voucher.kind === "paid" ? voucher.price : undefined;
  return (
    <VoucherCoupon
      placeId={voucher.placeId}
      title={voucher.title}
      value={voucher.value}
      price={price}
      footer="Terms of use"
      footerIcon="information-circle"
      onPress={onView}
      accessibilityLabel={`${saved ? "Saved: " : ""}${voucher.title} at ${placeOf(voucher.placeId).name}, ${price ? money(price) : "free"}. Terms of use`}
      showPlace={showPlace}
      {...rest}
    />
  );
}
