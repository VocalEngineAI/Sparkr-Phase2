import React, { useEffect, useState } from "react";
import { View } from "react-native";
import type { Reservation, ReservationSettings } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import { formatMinutes, TimePickerSheet } from "../DateTimeSheets";
import Field from "../Field";
import { Button, InfoBanner, money, SwitchRow, Text } from "../kit";
import { PickerSheet, SelectField } from "../Picker";

// Feature 16's one booking form, used both for a manual phone booking (`mode="add"`) and
// for modifying an existing one (`mode="edit"`): party size, time, table and notes, with the
// deposit the current settings would require shown so staff can quote it on the call.

type Sheet = "time" | "table" | null;

export type BookingDraft = {
  guestName: string;
  phone: string;
  partySize: number;
  time: number; // minutes since midnight
  table: string;
  vip: boolean;
  note: string;
};

function draftFrom(r?: Reservation): BookingDraft {
  if (!r) return { guestName: "", phone: "", partySize: 2, time: 19 * 60, table: "", vip: false, note: "" };
  const m = r.time.match(/(\d+):(\d+) (AM|PM)/);
  const time = m ? ((Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0)) * 60 + Number(m[2]) : 19 * 60;
  return { guestName: r.guestName, phone: r.phone ?? "", partySize: r.partySize, time, table: r.table ?? "", vip: !!r.vip, note: r.note ?? "" };
}

function depositFor(settings: ReservationSettings, partySize: number) {
  if (!settings.depositsEnabled || partySize < settings.depositThreshold) return 0;
  return settings.depositMode === "per_person" ? settings.depositAmount * partySize : settings.depositAmount;
}

export function BookingSheet({
  visible,
  onClose,
  mode,
  reservation,
  settings,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  mode: "add" | "edit";
  /** Required for `mode="edit"`; ignored for `mode="add"`. */
  reservation?: Reservation;
  settings: ReservationSettings;
  onSave: (draft: BookingDraft) => void;
}) {
  const [draft, setDraft] = useState<BookingDraft>(() => draftFrom(reservation));
  const [sheet, setSheet] = useState<Sheet>(null);
  const [error, setError] = useState<string | null>(null);

  // Reload the form each time the sheet opens, from the reservation being edited (or blank).
  useEffect(() => {
    if (visible) {
      setDraft(draftFrom(reservation));
      setError(null);
    }
  }, [visible, reservation]);

  const set = <K extends keyof BookingDraft>(k: K) => (v: BookingDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const deposit = depositFor(settings, draft.partySize);
  const tables = Array.from({ length: settings.tables }, (_, i) => `T${i + 1}`);

  const save = () => {
    if (mode === "add" && !draft.guestName.trim()) {
      setError("Enter the guest's name");
      return;
    }
    onSave(draft);
    onClose();
  };

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={onClose}
        title={mode === "add" ? "Add booking" : "Modify booking"}
        subtitle={mode === "add" ? "Enter the guest's details and their table assignment." : "The guest gets a message about the change."}
        footer={
          <Button size="lg" onPress={save}>
            <Text>{mode === "add" ? "Add booking" : "Save changes"}</Text>
          </Button>
        }
      >
        <View className="gap-4">
          {mode === "add" ? (
            <>
              <Field label="Guest name" hint="e.g. Jordan Lee" value={draft.guestName} onChangeText={set("guestName")} error={error} />
              <Field label="Phone" hint="(555) 555-0100" keyboardType="phone-pad" value={draft.phone} onChangeText={set("phone")} />
            </>
          ) : null}

          <View className="flex-row gap-5">
            <SelectField className="flex-1" label="Time" value={formatMinutes(draft.time)} onPress={() => setSheet("time")} />
            <SelectField className="flex-1" label="Table" value={draft.table || undefined} onPress={() => setSheet("table")} />
          </View>

          <Stepper label="Persons" value={draft.partySize} onChange={set("partySize")} min={1} />

          <Field label="Notes (optional)" hint="Special requests, allergies…" value={draft.note} onChangeText={set("note")} multiline />

          <SwitchRow title="VIP guest" description="Flags the booking for staff" value={draft.vip} onValueChange={set("vip")} last />

          {deposit > 0 ? (
            <InfoBanner
              tone="warning"
              icon="cash-outline"
              text={`Your policy requires a ${money(deposit)} deposit for parties of ${settings.depositThreshold}+. Collect it directly from the guest — Sparkr only collects deposits for bookings made in the app.`}
            />
          ) : null}
        </View>
      </BottomSheet>

      <TimePickerSheet visible={sheet === "time"} onClose={() => setSheet(null)} title="Booking time" value={draft.time} onSelect={set("time")} />
      <PickerSheet
        visible={sheet === "table"}
        onClose={() => setSheet(null)}
        title="Assign a table"
        options={tables.map((t) => ({ key: t, label: t }))}
        value={draft.table}
        onSelect={set("table")}
      />
    </>
  );
}

function Stepper({
  label,
  value,
  onChange,
  min = 0,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
}) {
  return (
    <View className="flex-row items-center">
      <Text className="font-semibold flex-1">{label}</Text>
      <Button variant="secondary" size="icon" className="w-9 h-9 rounded-full" onPress={() => onChange(Math.max(min, value - 1))} accessibilityLabel={`Decrease ${label}`}>
        <Text className="text-lg">−</Text>
      </Button>
      <Text className="font-bold w-12 text-center">{value}</Text>
      <Button variant="secondary" size="icon" className="w-9 h-9 rounded-full" onPress={() => onChange(value + 1)} accessibilityLabel={`Increase ${label}`}>
        <Text className="text-lg">+</Text>
      </Button>
    </View>
  );
}
