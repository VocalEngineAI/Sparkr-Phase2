import React from "react";
import { View } from "react-native";
import type { OwnedTicket, OwnedVoucher } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { VoucherCoupon } from "./DealCards";
import { DateTile } from "./EventCards";
import { ScrimPhoto } from "./Photo";
import { useCustomer } from "../context/CustomerContext";
import { clock, daysUntil } from "../lib/format";
import { EVENT_KIND } from "../lib/places";

// What the customer holds, drawn as the real thing: `OwnedVoucherCard` is the same photo coupon
// a business's page sells (`VoucherCoupon`); `TicketStub` a portrait event ticket
// (a short poster on top with the date tile and the name over it, a horizontal tear line, then
// a short stub with the time, admit count, and the business · venue on one line). A tap opens
// the full page with the QR. A used, expired or past one is stamped. Used on Activity and in
// the full lists behind its "View all".

const RADIUS = 20;
const NOTCH = 20;

/** A horizontal tear line: dashes across, a half-circle bitten out of each side edge. */
function PerforationH({ page }: { page: string }) {
  return (
    <View style={{ height: 0, justifyContent: "center" }}>
      <View style={{ position: "absolute", left: NOTCH, right: NOTCH, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        {Array.from({ length: 28 }, (_, i) => (
          <View key={i} style={{ width: 5, height: 2, borderRadius: 1, backgroundColor: colors.line }} />
        ))}
      </View>
      <View style={{ position: "absolute", left: -NOTCH / 2, top: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: page }} />
      <View style={{ position: "absolute", right: -NOTCH / 2, top: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: page }} />
    </View>
  );
}

/** The rubber stamp across a spent card. */
function Stamp({ label, light }: { label: string; light?: boolean }) {
  const c = light ? colors.white : colors.coral;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
      <View style={{ transform: [{ rotate: "-14deg" }], borderWidth: 2.5, borderColor: c, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 3, backgroundColor: light ? "rgba(22,48,74,0.35)" : "rgba(253,252,250,0.75)" }}>
        <Text className="text-[15px] font-extrabold tracking-[3px]" style={{ color: c }}>
          {label}
        </Text>
      </View>
    </View>
  );
}

/** A voucher the customer owns: the same coupon a business's page sells, with its expiry along the bottom. A tap opens its page with the QR. */
export function OwnedVoucherCard({ v, onOpen, index, last }: { v: OwnedVoucher; onOpen: () => void; index?: number; last?: boolean }) {
  const { placeOf, vouchersOnSale } = useCustomer();
  const active = v.status === "active";
  const status = active ? `Valid until ${v.validUntil}` : v.status === "redeemed" ? "Used" : `Expired ${v.validUntil}`;
  return (
    <VoucherCoupon
      placeId={v.placeId}
      title={v.title}
      value={v.value}
      price={v.paid}
      image={vouchersOnSale.find((x) => x.id === v.voucherId)?.image}
      footer={status}
      footerIcon="time-outline"
      onPress={onOpen}
      accessibilityLabel={`${v.title} at ${placeOf(v.placeId).name}. ${status}. Opens the voucher`}
      index={index}
      last={last}
      spent={!active}
    >
      {active ? null : <Stamp label={v.status === "redeemed" ? "USED" : "EXPIRED"} />}
    </VoucherCoupon>
  );
}

/** Poster a little taller than wide on the narrow card, so the ticket reads as portrait without the photo taking over. */
const POSTER_H = 150;

/** One small labelled fact on the ticket's stub ("DATE", "TIME", "ADMIT"). */
function Field({ label, value, align = "left", dim }: { label: string; value: string; align?: "left" | "center" | "right"; dim?: boolean }) {
  const a = align === "left" ? "text-left" : align === "right" ? "text-right" : "text-center";
  return (
    <View className={align === "left" ? "flex-1" : align === "right" ? "flex-1 items-end" : "flex-1 items-center"}>
      <Text className={cn("text-[9px] font-bold tracking-[1.5px] text-textMuted", a)}>{label}</Text>
      <Text className={cn("text-[13px] font-extrabold mt-0.5", a, dim && "text-textMuted")} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

/** A ticket purchase as a portrait event ticket: poster on top, tear line, the stub below. A tap opens the ticket's page. */
export function TicketStub({ t, onOpen, width, page = colors.paper, className }: { t: OwnedTicket; onOpen: () => void; width?: number; page?: string; className?: string }) {
  const { eventOf, placeOf } = useCustomer();
  const e = eventOf(t.eventId);
  const past = !e || daysUntil(e.date) < 0 || t.status === "used";
  const title = e?.title ?? "Past event";
  const host = e ? placeOf(e.placeId).name : "";
  return (
    <Button
      variant="ghost"
      className={cn("h-auto p-0 flex-col items-stretch bg-surface active:bg-surface active:opacity-90", className)}
      style={[shadows.card, { width, alignSelf: width ? undefined : "stretch", borderRadius: RADIUS, overflow: "hidden" }]}
      onPress={onOpen}
      accessibilityLabel={`${title}, ${t.qty} ${t.qty === 1 ? "ticket" : "tickets"}${past ? ", past" : ""}`}
      accessibilityHint="Opens the ticket"
    >
      {/* The poster, the date tile on it, the name over the scrim at the bottom. */}
      <ScrimPhoto uri={e?.cover} style={{ height: POSTER_H }} from={0.3}>
        {!e?.cover ? (
          <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
            <Icon name={e ? EVENT_KIND[e.kind].icon : "ticket-outline"} size={32} color={colors.white} />
          </View>
        ) : null}
        {e ? (
          <View style={{ position: "absolute", top: 10, right: 10 }}>
            <DateTile date={e.date} />
          </View>
        ) : null}
        <View style={{ position: "absolute", left: 14, right: 14, bottom: 10 }}>
          <Text className="text-[16px] font-extrabold text-white leading-[20px]" numberOfLines={2}>
            {title}
          </Text>
        </View>
        {past ? <Stamp label={t.status === "used" ? "USED" : "PAST"} light /> : null}
      </ScrimPhoto>

      <PerforationH page={page} />

      {/* The stub: time and admit count as ticket fields (the date is on the poster's tile),
          then the business and the venue on their own lines. */}
      <View className="px-4 pt-3.5 pb-4">
        <View className="flex-row">
          <Field label="TIME" value={e ? clock(e.startTime) : `Bought ${t.bought}`} dim={past} />
          <Field label="ADMIT" value={`${t.qty} ${t.qty === 1 ? "person" : "people"}`} align="right" dim={past} />
        </View>
        {e ? (
          <View className="flex-row items-start gap-1 mt-3">
            <Icon name="location-outline" size={12} color={colors.textMuted} style={{ marginTop: 2 }} />
            <View className="flex-1">
              <Text className="text-xs font-semibold text-text" numberOfLines={1}>
                {host}
              </Text>
              <Text className="text-xs text-textMuted" numberOfLines={1}>
                {e.venue}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    </Button>
  );
}
