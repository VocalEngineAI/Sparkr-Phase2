import React, { useEffect, useState } from "react";
import { View } from "react-native";
import type { MemberOffer, MemberPromotion, MemberPromotionKind } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import { formatMinutes, TimePickerSheet } from "../DateTimeSheets";
import { SelectField } from "../Picker";
import Field from "../Field";
import { Button, ListCard, Segmented, SwitchRow, Text } from "../kit";
import { isValidHM } from "../../../lib/dealTime";
import { fmtDate, KIND, OFFER_TYPES } from "./common";
import { PromoCard } from "./PromoCard";

// Create or edit a member offer, with the card previewed live at the top. The schedule part
// follows the kind: daily (optional hours), weekly (days, optional hours), time-specific
// (days + hours), holiday (dates, with presets) or birthday (a window round each member's
// birthday). Times are typed as HH:MM and dates as YYYY-MM-DD, like the deal editor, since a
// picker sheet can't open on top of this one.

type Form = {
  title: string;
  offerType: MemberOffer["type"];
  amount: string; // percent, dollars or coins
  item: string;
  multiplier: number;
  days: number[];
  useHours: boolean;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string;
  birthdayWindow: "day" | "week" | "month";
  minSpend: string;
  notify: boolean;
};

const DAY_SHORT = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const validDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && iso(new Date(`${s}T12:00:00`)) === s;

// Lunar New Year moves; the rest are fixed dates. Next occurrence of each from today.
const LUNAR_NEW_YEAR: Record<number, string> = { 2026: "02-17", 2027: "02-06", 2028: "01-26", 2029: "02-13" };
function holidayPresets(today = new Date()) {
  const t = iso(today);
  const next = (md: string) => {
    const y = today.getFullYear();
    return `${y}-${md}` >= t ? `${y}-${md}` : `${y + 1}-${md}`;
  };
  const lny = [today.getFullYear(), today.getFullYear() + 1].map((y) => (LUNAR_NEW_YEAR[y] ? `${y}-${LUNAR_NEW_YEAR[y]}` : "")).find((d) => d && d >= t);
  return [
    { label: "Christmas Eve", date: next("12-24") },
    { label: "New Year's Eve", date: next("12-31") },
    ...(lny ? [{ label: "Lunar New Year", date: lny }] : []),
    { label: "Valentine's Day", date: next("02-14") },
  ].sort((a, b) => a.date.localeCompare(b.date));
}

function formFor(kind: MemberPromotionKind, p?: MemberPromotion): Form {
  const today = iso(new Date());
  const o = p?.offer;
  return {
    title: p?.title ?? "",
    offerType: o?.type ?? (kind === "birthday" ? "free_item" : kind === "time_specific" ? "coin_multiplier" : "percent_off"),
    amount: o && "value" in o && o.type !== "coin_multiplier" ? String(o.value) : "",
    item: o?.type === "free_item" ? o.item : "",
    multiplier: o?.type === "coin_multiplier" ? o.value : 2,
    days: p?.days ?? (kind === "time_specific" ? [1, 2, 3, 4, 5] : []),
    useHours: kind === "time_specific" || !!p?.startTime,
    startTime: p?.startTime ?? (kind === "time_specific" ? "12:00" : ""),
    endTime: p?.endTime ?? (kind === "time_specific" ? "15:00" : ""),
    startDate: p?.startDate ?? today,
    endDate: p?.endDate ?? p?.startDate ?? today,
    birthdayWindow: p?.birthdayWindow ?? "week",
    minSpend: p?.minSpend ? String(p.minSpend) : "",
    notify: p?.notify ?? true,
  };
}

// `example` fills an empty amount/item with the field's example, for the live preview, so it
// reads "15% OFF" rather than "0% OFF" before anything is typed.
const EXAMPLE = { percent_off: 15, amount_off: 10, bonus_coins: 20, item: "Glass of house sake" };
function offerOf(f: Form, example = false): MemberOffer {
  const typed = Number(f.amount) || 0;
  const n = typed || (example && f.offerType !== "free_item" && f.offerType !== "coin_multiplier" ? EXAMPLE[f.offerType] : 0);
  switch (f.offerType) {
    case "percent_off":
      return { type: "percent_off", value: n };
    case "amount_off":
      return { type: "amount_off", value: n };
    case "free_item":
      return { type: "free_item", item: f.item.trim() || (example ? EXAMPLE.item : "") };
    case "bonus_coins":
      return { type: "bonus_coins", value: n };
    case "coin_multiplier":
      return { type: "coin_multiplier", value: f.multiplier };
  }
}

function errorsOf(kind: MemberPromotionKind, f: Form, editing: boolean) {
  const n = Number(f.amount);
  const offer =
    f.offerType === "percent_off" && !(n >= 1 && n <= 100)
      ? "Enter a percentage from 1 to 100."
      : (f.offerType === "amount_off" || f.offerType === "bonus_coins") && !(n > 0)
        ? f.offerType === "amount_off"
          ? "Enter an amount."
          : "Enter how many coins."
        : f.offerType === "free_item" && !f.item.trim()
          ? "Say what's free."
          : null;

  let schedule: string | null = null;
  const needsDays = kind === "weekly" || kind === "time_specific";
  if (needsDays && f.days.length === 0) schedule = "Pick at least one day.";
  else if ((kind === "time_specific" || f.useHours) && kind !== "holiday" && kind !== "birthday") {
    if (!isValidHM(f.startTime) || !isValidHM(f.endTime)) schedule = "Enter the hours as HH:MM, e.g. 12:00 and 15:00.";
    else if (f.endTime.padStart(5, "0") <= f.startTime.padStart(5, "0")) schedule = "The end time must be after the start.";
  }
  if (kind === "holiday") {
    if (!validDate(f.startDate) || !validDate(f.endDate)) schedule = "Enter the dates as YYYY-MM-DD.";
    else if (f.endDate < f.startDate) schedule = "The last day can't be before the first.";
    else if (!editing && f.endDate < iso(new Date())) schedule = "Those dates have already passed.";
  }
  return { title: f.title.trim() ? null : "Give the offer a name members will see.", offer, schedule };
}

const toMins = (hm: string) => {
  const [h, m] = hm.split(":").map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
};
const toHM = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

export function PromoEditorSheet({
  visible,
  kind,
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  kind: MemberPromotionKind;
  /** Editing an existing offer; omit for a new one. */
  initial?: MemberPromotion;
  onClose: () => void;
  onSave: (p: MemberPromotion) => void;
  onDelete?: (p: MemberPromotion) => void;
}) {
  const [form, setForm] = useState<Form>(() => formFor(kind, initial));
  const [timeFor, setTimeFor] = useState<"startTime" | "endTime" | null>(null);
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (visible) {
      setForm(formFor(kind, initial));
      setTried(false);
    }
  }, [visible, kind, initial]);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const editing = !!initial;
  const errors = errorsOf(kind, form, editing);
  const valid = !errors.title && !errors.offer && !errors.schedule;
  const hours = kind === "time_specific" || (form.useHours && (kind === "daily" || kind === "weekly"));

  const promo: MemberPromotion = {
    id: initial?.id ?? `mp_new_${Date.now()}`,
    title: form.title.trim(),
    kind,
    active: initial?.active ?? true,
    offer: offerOf(form),
    days: kind === "weekly" || kind === "time_specific" ? [...form.days].sort() : undefined,
    startTime: hours ? form.startTime.padStart(5, "0") : undefined,
    endTime: hours ? form.endTime.padStart(5, "0") : undefined,
    startDate: kind === "holiday" ? form.startDate : undefined,
    endDate: kind === "holiday" ? form.endDate : undefined,
    birthdayWindow: kind === "birthday" ? form.birthdayWindow : undefined,
    minSpend: Number(form.minSpend) > 0 ? Number(form.minSpend) : undefined,
    notify: form.notify,
    redemptions: initial?.redemptions ?? 0,
    revenue: initial?.revenue ?? 0,
  };

  const save = () => {
    setTried(true);
    if (valid) onSave(promo);
  };
  const preview: MemberPromotion = { ...promo, offer: offerOf(form, true) };

  const footer = (
    <View className="flex-row gap-3">
      {editing && onDelete ? (
        <Button variant="outline" className="px-5" onPress={() => onDelete(initial!)}>
          <Text className="text-coral">Delete</Text>
        </Button>
      ) : null}
      <Button className="flex-1" onPress={save}>
        <Text>{editing ? "Save changes" : "Publish offer"}</Text>
      </Button>
    </View>
  );

  return (
    <>
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={editing ? "Edit offer" : "New offer"}
      subtitle={`${KIND[kind].label} · ${KIND[kind].description}`}
      footer={footer}
    >
      <View className="gap-5 pb-2">
        <PromoCard promo={preview} preview />

        <Field
          label="Offer name"
          hint={kind === "holiday" ? "e.g. Christmas Eve tasting menu" : kind === "birthday" ? "e.g. Birthday dessert on us" : "e.g. Free sake on Tuesdays"}
          value={form.title}
          onChangeText={(v) => set("title", v)}
          error={tried ? errors.title : null}
          maxLength={40}
        />

        <Group label="What members get" error={tried ? errors.offer : null}>
          {/* Wrapped rather than the scrolling Chips row, so all five types are in view. */}
          <View className="flex-row flex-wrap gap-2">
            {OFFER_TYPES.map((o) => {
              const on = form.offerType === o.key;
              return (
                <Button
                  key={o.key}
                  size="sm"
                  variant={on ? "default" : "outline"}
                  className="h-9 px-4 rounded-full"
                  onPress={() => set("offerType", o.key)}
                  accessibilityState={{ selected: on }}
                >
                  <Text className={on ? "text-[13px]" : "text-[13px] text-textMuted"}>{o.label}</Text>
                </Button>
              );
            })}
          </View>
          <View className="mt-2">
            {form.offerType === "free_item" ? (
              <Field label="Free item" hint="e.g. Glass of house sake" value={form.item} onChangeText={(v) => set("item", v)} maxLength={40} />
            ) : form.offerType === "coin_multiplier" ? (
              <View className="flex-row gap-2 mt-2">
                {[2, 3].map((m) => (
                  <Button
                    key={m}
                    size="sm"
                    variant={form.multiplier === m ? "default" : "secondary"}
                    className="flex-1"
                    onPress={() => set("multiplier", m)}
                    accessibilityState={{ selected: form.multiplier === m }}
                  >
                    <Text>{m === 2 ? "Double coins" : "Triple coins"}</Text>
                  </Button>
                ))}
              </View>
            ) : (
              <Field
                label={form.offerType === "percent_off" ? "Percent off" : form.offerType === "amount_off" ? "Amount off" : "Bonus coins"}
                hint={form.offerType === "percent_off" ? "15" : form.offerType === "amount_off" ? "10" : "20"}
                prefix={form.offerType === "amount_off" ? <Text className="text-[15px] text-textMuted">$</Text> : undefined}
                trailing={form.offerType === "percent_off" ? <Text className="text-[15px] text-textMuted">%</Text> : undefined}
                helper={form.offerType === "bonus_coins" ? "Added to their card when they use it. 1 coin = $1." : undefined}
                value={form.amount}
                onChangeText={(v) => set("amount", v.replace(/\D/g, "").slice(0, 4))}
                keyboardType="number-pad"
              />
            )}
          </View>
        </Group>

        <Group label="When it runs" error={tried ? errors.schedule : null}>
          {kind === "weekly" || kind === "time_specific" ? (
            <>
              <View className="flex-row gap-1.5">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const on = form.days.includes(d);
                  return (
                    <Button
                      key={d}
                      size="sm"
                      variant={on ? "default" : "outline"}
                      className="flex-1 px-0 rounded-full"
                      onPress={() => set("days", on ? form.days.filter((x) => x !== d) : [...form.days, d])}
                      accessibilityState={{ selected: on }}
                    >
                      <Text className="text-xs">{DAY_SHORT[d]}</Text>
                    </Button>
                  );
                })}
              </View>
              <View className="flex-row gap-2 mt-2">
                <Preset label="Weekdays" onPress={() => set("days", [1, 2, 3, 4, 5])} />
                <Preset label="Weekends" onPress={() => set("days", [0, 6])} />
                <Preset label="Every day" onPress={() => set("days", [0, 1, 2, 3, 4, 5, 6])} />
              </View>
            </>
          ) : null}

          {kind === "daily" || kind === "weekly" ? (
            <Segmented
              options={[
                ["all", "All day"],
                ["hours", "Set hours"],
              ]}
              value={form.useHours ? "hours" : "all"}
              onChange={(v) => {
                set("useHours", v === "hours");
                if (v === "hours" && !form.startTime) {
                  set("startTime", "17:00");
                  set("endTime", "22:00");
                }
              }}
              className={kind === "weekly" ? "mt-3" : undefined}
            />
          ) : null}

          {hours ? (
            <>
              <View className="flex-row gap-3 mt-3">
                <SelectField label="From" className="flex-1" value={form.startTime ? formatMinutes(toMins(form.startTime)) : ""} onPress={() => setTimeFor("startTime")} />
                <SelectField label="To" className="flex-1" value={form.endTime ? formatMinutes(toMins(form.endTime)) : ""} onPress={() => setTimeFor("endTime")} />
              </View>
              <View className="flex-row gap-2 mt-2">
                <Preset label="Lunch 12–3" onPress={() => (set("startTime", "12:00"), set("endTime", "15:00"))} />
                <Preset label="Early 4–6" onPress={() => (set("startTime", "16:00"), set("endTime", "18:00"))} />
                <Preset label="Dinner 5–10" onPress={() => (set("startTime", "17:00"), set("endTime", "22:00"))} />
              </View>
            </>
          ) : null}

          {kind === "holiday" ? (
            <>
              <View className="flex-row flex-wrap gap-2">
                {holidayPresets().map((h) => (
                  <Preset key={h.label} label={`${h.label} · ${fmtDate(h.date)}`} onPress={() => (set("startDate", h.date), set("endDate", h.date))} />
                ))}
              </View>
              <View className="flex-row gap-3 mt-3">
                <Field label="First day" hint="2026-12-24" className="flex-1" value={form.startDate} onChangeText={(v) => set("startDate", v)} keyboardType="numbers-and-punctuation" />
                <Field label="Last day" hint="2026-12-24" className="flex-1" value={form.endDate} onChangeText={(v) => set("endDate", v)} keyboardType="numbers-and-punctuation" />
              </View>
            </>
          ) : null}

          {kind === "birthday" ? (
            <>
              <Segmented
                options={[
                  ["day", "On the day"],
                  ["week", "Birthday week"],
                  ["month", "Birthday month"],
                ]}
                value={form.birthdayWindow}
                onChange={(v) => set("birthdayWindow", v)}
              />
              <Text className="text-xs text-textMuted mt-2 leading-4">
                Uses the birthday on each member's card. Members without one don't get it.
              </Text>
            </>
          ) : null}
        </Group>

        <Field
          label="Minimum spend"
          hint="No minimum"
          helper="Optional. The bill must reach this for the offer to apply."
          prefix={<Text className="text-[15px] text-textMuted">$</Text>}
          value={form.minSpend}
          onChangeText={(v) => set("minSpend", v.replace(/\D/g, "").slice(0, 4))}
          keyboardType="number-pad"
        />

        <ListCard>
          <SwitchRow
            icon="notifications-outline"
            title="Tell members when it starts"
            description="A free push notification to every member with the app."
            value={form.notify}
            onValueChange={(v) => set("notify", v)}
            last
          />
        </ListCard>
      </View>
    </BottomSheet>

      {/* The time columns stack inside this sheet (iOS shows one modal tree at a time). */}
      <TimePickerSheet
        visible={timeFor !== null}
        onClose={() => setTimeFor(null)}
        title={timeFor === "endTime" ? "Ends at" : "Starts at"}
        value={toMins((timeFor === "endTime" ? form.endTime : form.startTime) || (timeFor === "endTime" ? "15:00" : "12:00"))}
        onSelect={(mins) => timeFor && set(timeFor, toHM(mins))}
      />
    </>
  );
}

function Group({ label, error, children }: { label: string; error?: string | null; children: React.ReactNode }) {
  return (
    <View>
      <Text className="text-xs font-semibold text-textMuted mb-2">{label.toUpperCase()}</Text>
      {children}
      {error ? <Text className="text-xs text-coral mt-2">{error}</Text> : null}
    </View>
  );
}

function Preset({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Button size="sm" variant="secondary" className="h-8 px-3 rounded-full" onPress={onPress}>
      <Text className="text-xs">{label}</Text>
    </Button>
  );
}
