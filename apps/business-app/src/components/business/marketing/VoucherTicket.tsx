import React from "react";
import type { Voucher } from "@sparkr/shared";
import { money } from "@sparkr/ui/components/kit";
import { FlipTicket } from "@sparkr/ui/components/VoucherTicket";
import type { HelpItem } from "@sparkr/ui/components/Help";

// A voucher drawn as a two-sided coupon ticket (`@sparkr/ui` `FlipTicket`, shared with the
// customer app so both draw the same ticket). The front shows the value, what the customer
// pays (or "free") and the name; tapping flips it to the details (validity, conditions,
// sales) and the Edit / Pause actions. (No barcode: customers get the scannable one.)

export function VoucherTicket({
  v,
  index,
  onEdit,
  onToggle,
}: {
  v: Voucher;
  /** Position in the list; picks the tone. */
  index: number;
  onEdit: () => void;
  onToggle: () => void;
}) {
  const paid = v.kind === "paid";
  const active = v.status === "active";
  return (
    <FlipTicket
      index={index}
      stub={paid ? "PAID" : "FREE"}
      value={money(v.value)}
      price={paid ? `FOR ${money(v.price ?? 0)}` : "FREE TO CLAIM"}
      title={v.title}
      dim={!active}
      details={[
        ["Valid", v.validity],
        ...(v.conditions ? ([["Conditions", v.conditions]] as [string, string][]) : []),
        [paid ? "Sold" : "Claimed", v.sold ? `${v.sold} · ${v.redeemed} redeemed` : "None yet"],
        ...(paid ? ([["Revenue", money(v.revenue)]] as [string, string][]) : []),
        ["Status", active ? "On sale" : "Paused"],
      ]}
      actions={[
        { label: "EDIT", onPress: onEdit },
        { label: active ? "PAUSE" : "RESUME", onPress: onToggle },
      ]}
    />
  );
}

export const VOUCHER_HELP: HelpItem[] = [
  { title: "Flip a ticket", text: "Tap a voucher to turn it over for its validity, conditions and sales. Tap again to flip it back." },
  { title: "Edit or pause", text: "Both buttons are on the back of the ticket. A paused voucher fades and stops being offered until you resume it." },
  { title: "Delete", text: "Open Edit on the back of the ticket and use Delete at the bottom of the sheet." },
  { title: "New voucher", text: "Use New in the top-right corner. Paid vouchers are bought upfront; free ones are claimed and redeemed in store." },
];
