import React from "react";
import type { OwnedTicket, OwnedVoucher } from "@sparkr/shared";
import { DateTile } from "./EventCards";
import { Stamp, TicketFrame } from "./TicketFrame";
import { VoucherCoupon } from "./VoucherCoupon";
import { useCustomer } from "../context/CustomerContext";
import { clock, daysUntil } from "../lib/format";
import { EVENT_KIND } from "../lib/places";

// What the customer holds, drawn as the real thing: `OwnedVoucherCard` is the same coupon a
// business's page sells (`VoucherCoupon`), `TicketStub` a portrait event ticket. A tap opens
// the full page. A used, expired or past one is stamped. Used on Activity and in the
// full lists behind its "View all".

/** A voucher the customer owns: the same coupon, with its expiry along the bottom. A tap opens its page, with the QR at the top for members. */
export function OwnedVoucherCard({ v, onOpen, index, last }: { v: OwnedVoucher; onOpen: () => void; index?: number; last?: boolean }) {
  const { placeOf } = useCustomer();
  const active = v.status === "active";
  const status = active ? `Valid until ${v.validUntil}` : v.status === "redeemed" ? "Used" : `Expired ${v.validUntil}`;
  return (
    <VoucherCoupon
      placeId={v.placeId}
      title={v.title}
      value={v.value}
      price={v.paid}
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

/** A ticket purchase: the date on the poster's tile, the start time on the stub. A tap opens the ticket's page. */
export function TicketStub({ t, onOpen, width }: { t: OwnedTicket; onOpen: () => void; width?: number }) {
  const { eventOf, placeOf } = useCustomer();
  const e = eventOf(t.eventId);
  const past = !e || daysUntil(e.date) < 0 || t.status === "used";
  const title = e?.title ?? "Past event";
  return (
    <TicketFrame
      photo={e?.cover}
      icon={e ? EVENT_KIND[e.kind].icon : "ticket-outline"}
      tile={e ? <DateTile date={e.date} /> : undefined}
      title={title}
      label={e ? "TIME" : "BOUGHT"}
      detail={e ? clock(e.startTime) : t.bought}
      host={e ? placeOf(e.placeId).name : undefined}
      stamp={past ? (t.status === "used" ? "USED" : "PAST") : undefined}
      onPress={onOpen}
      accessibilityLabel={`${title}, ${t.qty} ${t.qty === 1 ? "ticket" : "tickets"}${past ? ", past" : ""}`}
      accessibilityHint="Opens the ticket"
      width={width}
    />
  );
}
