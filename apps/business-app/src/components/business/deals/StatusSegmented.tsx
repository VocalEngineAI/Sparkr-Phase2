import React from "react";
import type { DealStatus } from "@sparkr/shared";
import { Segmented } from "../kit";

/** The app's segmented pill (white track, blue selected segment) with the deal statuses. */
export function StatusSegmented({ value, counts, onChange }: { value: DealStatus; counts: Record<DealStatus, number>; onChange: (s: DealStatus) => void }) {
  const options: [DealStatus, string][] = [
    ["live", `Live (${counts.live})`],
    ["scheduled", `Scheduled (${counts.scheduled})`],
    ["ended", `Ended (${counts.ended})`],
  ];
  return <Segmented options={options} value={value} onChange={onChange} />;
}
