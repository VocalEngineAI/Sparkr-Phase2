import React, { useState } from "react";
import type { PlaceVoucher } from "@sparkr/shared";
import { VoucherInfoSheet } from "./DealCards";
import { VoucherSheet } from "./Sheets";
import { SaleCoupon } from "./VoucherCoupon";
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
  return (
    <>
      {vouchers.map((v, i) => (
        <SaleCoupon key={v.id} voucher={v} saved index={i} last={i === vouchers.length - 1} onView={() => onOpen(v)} />
      ))}
    </>
  );
}
