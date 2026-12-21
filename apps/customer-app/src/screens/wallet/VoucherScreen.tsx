import React, { useState } from "react";
import { View } from "react-native";
import { Badge, EmptyState, money } from "@sparkr/ui/components/kit";
import { CounterPage } from "../../components/CounterPage";
import { RedeemActions } from "../../components/Redeem";
import { JoinSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { useParams } from "../../navigation/types";

// A voucher the customer owns (Feature 6): its QR for the counter first, then what it's worth, what
// was paid, until when and on what conditions. Redeeming takes a membership of the business, so
// anyone else sees Redeem switched off and Become a member instead of the QR. Staff mark it redeemed when they scan it.

export default function VoucherScreen() {
  const { voucherId } = useParams<"Voucher">();
  const [joining, setJoining] = useState(false);
  const { ownedVouchers, placeOf, membershipOf } = useCustomer();
  const v = ownedVouchers.find((x) => x.id === voucherId);
  if (!v) return <EmptyState icon="pricetags-outline" title="Voucher not found" />;
  const place = placeOf(v.placeId);
  const active = v.status === "active";
  const member = !!membershipOf(v.placeId);
  const rows: [string, string][] = [
    ["Worth", money(v.value)],
    ["Paid", v.paid ? money(v.paid) : "Free"],
    ["Bought", v.bought],
    ["Valid until", v.validUntil],
    ...(v.conditions ? ([["Conditions", v.conditions]] as [string, string][]) : []),
  ];
  return (
    <>
      <CounterPage code={active && member ? v.code : undefined} title={v.title} rows={rows} place={place}>
        {/* A spent voucher only says so. */}
        {!active ? (
          <Badge label={v.status === "redeemed" ? "Used" : "Expired"} />
        ) : member ? null : (
          <View className="flex-row">
            <RedeemActions placeId={v.placeId} onRedeem={() => {}} onJoin={() => setJoining(true)} />
          </View>
        )}
      </CounterPage>
      <JoinSheet placeId={v.placeId} visible={joining} onClose={() => setJoining(false)} />
    </>
  );
}
