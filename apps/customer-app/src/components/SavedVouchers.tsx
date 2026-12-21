import React, { useState } from "react";
import { View } from "react-native";
import type { PlaceVoucher } from "@sparkr/shared";
import { money } from "@sparkr/ui/components/kit";
import { VoucherCoupon, VoucherInfoSheet } from "./DealCards";
import { VoucherSheet } from "./Sheets";
import { useCustomer } from "../context/CustomerContext";
import { useAppNavigation } from "../navigation/types";

// Vouchers the customer bookmarked but hasn't bought, on Activity and the Saved page. The pop-ups
// live with the screen (`sheets`) rather than in each card, so unsaving from the pop-up, which
// takes the card off the list, doesn't close it: the customer can change their mind.

export function useSavedVouchers() {
  const nav = useAppNavigation();
  const { vouchersOnSale, savedVouchers } = useCustomer();
  const [info, setInfo] = useState<PlaceVoucher | null>(null);
  const [buying, setBuying] = useState<PlaceVoucher | null>(null);
  return {
    vouchers: vouchersOnSale.filter((v) => savedVouchers.includes(v.id)),
    open: setInfo,
    sheets: (
      <>
        <VoucherInfoSheet
          voucher={info}
          onClose={() => setInfo(null)}
          onBuy={() => {
            const v = info;
            setInfo(null);
            // iOS can't present the pay sheet while this one is still closing.
            setTimeout(() => setBuying(v), 350);
          }}
        />
        <VoucherSheet voucher={buying} onClose={() => setBuying(null)} onBought={(id) => nav.navigate("Voucher", { voucherId: id })} />
      </>
    ),
  };
}

export function SavedVoucherList({ vouchers, onOpen }: { vouchers: PlaceVoucher[]; onOpen: (v: PlaceVoucher) => void }) {
  const { placeOf } = useCustomer();
  return (
    <View>
      {vouchers.map((v, i) => (
        <VoucherCoupon
          key={v.id}
          placeId={v.placeId}
          title={v.title}
          value={v.value}
          price={v.kind === "paid" ? v.price : undefined}
          image={v.image}
          footer="Terms of use"
          footerIcon="information-circle"
          onPress={() => onOpen(v)}
          accessibilityLabel={`Saved: ${v.title} at ${placeOf(v.placeId).name}, ${v.price ? money(v.price) : "free"}. Terms of use`}
          index={i}
          last={i === vouchers.length - 1}
        />
      ))}
    </View>
  );
}
