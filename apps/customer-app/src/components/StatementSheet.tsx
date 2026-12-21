import React, { useMemo, useState } from "react";
import { View } from "react-native";
import type { Membership } from "@sparkr/shared";
import { Button, FieldGroup, Metric, Preset, PresetRow, Text } from "@sparkr/ui/components/kit";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { SelectField } from "@sparkr/ui/components/Picker";
import { DatePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import { useToast } from "@sparkr/ui/components/Toast";
import { useCustomer } from "../context/CustomerContext";
import { dayLabel, isoDay, todayIso } from "../lib/format";
import { downloadStatementPdf, summarise } from "../lib/statement";

// Picking the period of an account statement from a membership's card page: quick picks,
// From / To dates, what moved in that window, then the PDF (saved like a ticket receipt).

const monthStart = (d = new Date()) => isoDay(new Date(d.getFullYear(), d.getMonth(), 1, 12));
const monthsBack = (n: number) => {
  const d = new Date();
  return isoDay(new Date(d.getFullYear(), d.getMonth() - n, 1, 12));
};
const yearStart = () => isoDay(new Date(new Date().getFullYear(), 0, 1, 12));

const RANGES = [
  { key: "month", label: "This month", from: () => monthStart() },
  { key: "3m", label: "Last 3 months", from: () => monthsBack(2) },
  { key: "6m", label: "Last 6 months", from: () => monthsBack(5) },
  { key: "year", label: "This year", from: () => yearStart() },
] as const;

/** The period's state: dates, validity, and the download for a membership. */
function useStatementRange() {
  const toast = useToast();
  const { placeOf } = useCustomer();
  const today = todayIso();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today);
  const [saving, setSaving] = useState(false);
  const invalid = from > to;

  const download = async (m: Membership) => {
    if (invalid || saving) return false;
    setSaving(true);
    try {
      const res = await downloadStatementPdf(placeOf(m.placeId), m, from, to);
      if (res.kind === "saved") toast.success("Statement saved", res.name);
      return res.kind !== "cancelled";
    } catch (err) {
      console.warn("Statement download failed", err);
      toast.error("Couldn't save the statement", "Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { today, from, to, setFrom, setTo, invalid, saving, download };
}

type Range = ReturnType<typeof useStatementRange>;

/** Quick picks, From / To fields and the in-period totals for `m` (nothing while no membership is chosen). */
function StatementRangeFields({ range, m, className }: { range: Range; m?: Membership; className?: string }) {
  const { today, from, to, setFrom, setTo, invalid } = range;
  const [picking, setPicking] = useState<"from" | "to" | null>(null);
  const totals = useMemo(() => (m && !invalid ? summarise(m, from, to) : null), [m, from, to, invalid]);
  const rangeKey = RANGES.find((r) => r.from() === from && to === today)?.key;
  return (
    <View className={className}>
      <FieldGroup label="Quick pick">
        <PresetRow>
          {RANGES.map((r) => (
            <Preset
              key={r.key}
              label={r.label}
              selected={rangeKey === r.key}
              onPress={() => {
                setFrom(r.from());
                setTo(today);
              }}
            />
          ))}
        </PresetRow>
      </FieldGroup>
      <SelectField label="From" value={dayLabel(from)} onPress={() => setPicking("from")} className="mt-4" />
      <SelectField label="To" value={dayLabel(to)} onPress={() => setPicking("to")} className="mt-2" />
      {invalid ? (
        <Text className="text-xs text-coral mt-3">The start date has to come before the end date.</Text>
      ) : totals ? (
        <View className="flex-row flex-wrap mt-4">
          <Metric value={`+${totals.earned}`} label="coins earned" />
          <Metric value={`\u2212${totals.spent}`} label="coins spent" />
          <Metric value={String(totals.count)} label={totals.count === 1 ? "movement" : "movements"} />
        </View>
      ) : null}

      {/* The calendar stacks over whatever holds this form (a sheet or a page). */}
      <DatePickerSheet
        visible={picking !== null}
        onClose={() => setPicking(null)}
        title={picking === "to" ? "Statement to" : "Statement from"}
        value={picking === "to" ? to : from}
        maxDate={today}
        onSelect={(iso) => (picking === "to" ? setTo(iso) : setFrom(iso))}
      />
    </View>
  );
}

/** "Statement" on a membership's card page: choose the period, download the PDF. */
export function StatementSheet({ membership, visible, onClose }: { membership: Membership; visible: boolean; onClose: () => void }) {
  const range = useStatementRange();
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Statement"
      footer={
        <Button onPress={async () => (await range.download(membership)) && onClose()} disabled={range.invalid || range.saving}>
          <Text>{range.saving ? "Preparing\u2026" : "Download statement"}</Text>
        </Button>
      }
    >
      <StatementRangeFields range={range} m={membership} />
    </BottomSheet>
  );
}
