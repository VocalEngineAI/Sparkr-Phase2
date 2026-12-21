import React, { useState } from "react";
import { View } from "react-native";
import { EmptyState, Screen } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "../../components/SlidingTabs";
import { OwnedVoucherCard } from "../../components/Tickets";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// Every voucher the customer owns (Feature 6), behind Activity's "View all": the ones still
// good to use, and under Past the ones already used or expired, each as the coupon a
// business's page sells (a tap opens its page with the QR).

const TABS = [
  ["active", "Active"],
  ["past", "Past"],
] as const;

export default function VouchersScreen() {
  const nav = useAppNavigation();
  const { ownedVouchers } = useCustomer();
  const [tab, setTab] = useState<"active" | "past">("active");
  const list = ownedVouchers.filter((v) => (tab === "active" ? v.status === "active" : v.status !== "active"));
  return (
    <Screen flat sticky bandContent={<SlidingTabs bleed options={TABS} value={tab} onChange={setTab} />}>
      {list.length ? (
        <View className="pt-3">
          {list.map((v, i) => (
            <OwnedVoucherCard key={v.id} v={v} index={i} last={i === list.length - 1} onOpen={() => nav.navigate("Voucher", { voucherId: v.id })} />
          ))}
        </View>
      ) : (
        <EmptyState icon="pricetags-outline" title={tab === "active" ? "No vouchers yet" : "No past vouchers"} detail={tab === "active" ? "Vouchers you buy or claim at a business land here." : undefined} />
      )}
    </Screen>
  );
}
