import React, { useLayoutEffect, useState } from "react";
import { View } from "react-native";
import { EmptyState } from "@sparkr/ui/components/kit";
import { CounterPage } from "../../components/CounterPage";
import type { DetailRow } from "../../components/DetailRows";
import { RedeemActions } from "../../components/Redeem";
import { JoinSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { longDate } from "../../lib/format";
import { useAppNavigation, useParams } from "../../navigation/types";

// Redeeming a happy hour, deal or promotion: the same page as a bought voucher. Its QR carries the
// member and the offer, so staff know who is using what; a membership is needed to see it.

/** Placeholder until the backend issues codes: the member's number, then the offer's. */
const codeFor = (letter: "D" | "P", memberNo: string, index: number) =>
  `SPK-${letter}-${memberNo.replace(/\D/g, "").slice(-4)}-${String(index + 1).padStart(2, "0")}`;

export default function RedeemScreen() {
  const nav = useAppNavigation();
  const { kind, id } = useParams<"Redeem">();
  const { deals, offers, placeOf, membershipOf } = useCustomer();
  const [joining, setJoining] = useState(false);
  const deal = kind === "deal" ? deals.find((d) => d.id === id) : undefined;
  const offer = kind === "promotion" ? offers.find((o) => o.id === id) : undefined;
  const header = deal ? (deal.kind === "happy_hour" ? "Happy Hour" : "Deal") : "Promotion";
  useLayoutEffect(() => nav.setOptions({ title: header }), [nav, header]);

  const item = deal ?? offer;
  if (!item) return <EmptyState icon="pricetags-outline" title="Offer not found" />;
  const member = membershipOf(item.placeId);
  const index = deal ? deals.indexOf(deal) : offers.findIndex((o) => o.id === id);
  const rows: DetailRow[] = deal
    ? [
        ["Offer", deal.offer],
        ["Available", deal.schedule.replace(" • ", " · ")],
        ...(deal.validUntil ? [["Valid until", longDate(deal.validUntil)] as const] : []),
        ...(deal.minSpend ? [["Minimum spend", `$${deal.minSpend}`] as const] : []),
        ...(deal.limit ? [["Limit", deal.limit] as const] : []),
        ...(deal.terms?.length ? [["Conditions", deal.terms.join("\n")] as const] : []),
      ]
    : [
        ["Offer", offer?.detail ?? ""],
        ["Available", item.schedule],
      ];
  return (
    <>
      <CounterPage code={member ? codeFor(deal ? "D" : "P", member.memberNo, index) : undefined} title={item.title} rows={rows} place={placeOf(item.placeId)}>
        {member ? null : (
          <View className="flex-row">
            <RedeemActions placeId={item.placeId} onRedeem={() => {}} onJoin={() => setJoining(true)} />
          </View>
        )}
      </CounterPage>
      <JoinSheet placeId={item.placeId} visible={joining} onClose={() => setJoining(false)} />
    </>
  );
}
