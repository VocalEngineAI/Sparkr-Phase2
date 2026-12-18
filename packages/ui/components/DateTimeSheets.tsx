import React, { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";
import { ScrollView, View, type ScrollViewInstance } from "react-native";
import { Calendar } from "react-native-calendars";
import { colors } from "../theme";
import { BottomSheet } from "./BottomSheet";
import { Button, Text } from "./kit";
import { cn } from "../lib/utils";

// Date and time pickers that open from a `SelectField`, so forms show one tidy line per
// value instead of rows of chips. Dates use a month calendar (react-native-calendars;
// swipe or arrow between months, past days disabled). Times use three short scrolling
// columns (hour · minute · AM/PM) and a Done button, the same on iOS, Android and web.

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "YYYY-MM-DD" for a local date (the calendar's format). */
export function isoDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "YYYY-MM-DD" → "Sat, Dec 6". */
export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return `${WEEKDAY[date.getDay()]}, ${MONTH[date.getMonth()]} ${date.getDate()}`;
}

/** Minutes since midnight → "7:30 PM". */
export function formatMinutes(mins: number) {
  const h24 = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${h24 < 12 ? "AM" : "PM"}`;
}

export function DatePickerSheet({
  visible,
  onClose,
  title = "Pick a date",
  value,
  minDate,
  maxDate,
  isDisabled,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** "YYYY-MM-DD" */
  value: string;
  minDate?: string;
  maxDate?: string;
  /** Greys out and blocks individual days in range, e.g. a business's closed weekdays. */
  isDisabled?: (iso: string) => boolean;
  onSelect: (iso: string) => void;
}) {
  // Disabled days are marked one by one from minDate (or today) up to maxDate, capped at a year.
  const marked: Record<string, { selected?: boolean; selectedColor?: string; disabled?: boolean; disableTouchEvent?: boolean }> = {};
  if (isDisabled) {
    const d = new Date();
    if (minDate) {
      const [y, m, dd] = minDate.split("-").map(Number);
      d.setFullYear(y, m - 1, dd);
    }
    for (let i = 0; i < 366; i++) {
      const iso = isoDate(d);
      if (maxDate && iso > maxDate) break;
      if (isDisabled(iso)) marked[iso] = { disabled: true, disableTouchEvent: true };
      d.setDate(d.getDate() + 1);
    }
  }
  if (value) marked[value] = { ...marked[value], selected: true, selectedColor: colors.primaryDeep };
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title} subtitle={value ? formatDate(value) : undefined}>
      <Calendar
        current={value || undefined}
        minDate={minDate}
        maxDate={maxDate}
        enableSwipeMonths
        // Six week rows every month, so the sheet keeps one height while swiping.
        showSixWeeks
        firstDay={0}
        onDayPress={(day) => {
          onSelect(day.dateString);
          onClose();
        }}
        markedDates={marked}
        renderArrow={(direction) => (
          <Icon name={direction === "left" ? "chevron-back" : "chevron-forward"} size={20} color={colors.primaryDeep} />
        )}
        theme={{
          calendarBackground: colors.surface,
          monthTextColor: colors.text,
          textMonthFontFamily: "DMSans_700Bold",
          textMonthFontSize: 17,
          textSectionTitleColor: colors.textMuted,
          textDayHeaderFontFamily: "DMSans_500Medium",
          dayTextColor: colors.text,
          textDayFontFamily: "DMSans_500Medium",
          todayTextColor: colors.primaryDeep,
          selectedDayBackgroundColor: colors.primaryDeep,
          selectedDayTextColor: colors.onPrimary,
          textDisabledColor: colors.border,
          arrowColor: colors.primaryDeep,
        }}
      />
    </BottomSheet>
  );
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1); // 1–12

export function TimePickerSheet({
  visible,
  onClose,
  title = "Pick a time",
  value,
  onSelect,
  options,
  minuteStep = 5,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Minutes since midnight. */
  value: number;
  onSelect: (mins: number) => void;
  /** Only these times (minutes since midnight, same day) can be picked, e.g. a business's
   *  bookable hours: the columns offer just the AM/PM, hours and minutes they contain. */
  options?: number[];
  /** Spacing of the minute column without `options`: 5 → 00, 05 … 55; 1 → every minute. */
  minuteStep?: number;
}) {
  const MINUTES = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => i * minuteStep);
  const [hour, setHour] = useState(12);
  const [minute, setMinute] = useState(0);
  const [pm, setPm] = useState(true);

  const parts = (mins: number) => {
    const h24 = Math.floor(mins / 60) % 24;
    return { hour: h24 % 12 === 0 ? 12 : h24 % 12, minute: mins % 60, pm: h24 >= 12 };
  };
  const toMins = (h: number, m: number, p: boolean) => ((h % 12) + (p ? 12 : 0)) * 60 + m;
  const set = (mins: number) => {
    const t = parts(mins);
    setHour(t.hour);
    setMinute(t.minute);
    setPm(t.pm);
  };
  // The nearest allowed time to `mins` (the first one when nothing is given).
  const nearest = (mins: number, list: number[]) => list.reduce((best, t) => (Math.abs(t - mins) < Math.abs(best - mins) ? t : best), list[0]);

  // Load the current value each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    if (options?.length) {
      set(options.includes(value) ? value : nearest(value, options));
      return;
    }
    const t = parts(value);
    setHour(t.hour);
    setMinute(t.minute - (t.minute % minuteStep));
    setPm(t.pm);
  }, [visible, value]); // eslint-disable-line react-hooks/exhaustive-deps

  const result = toMins(hour, minute, pm);

  // With `options`, each column lists only what leads to an allowed time; changing a column
  // moves to the closest allowed time with that value.
  const limited = options?.length ? options : null;
  const ampmItems = limited ? [0, 1].filter((v) => limited.some((t) => parts(t).pm === (v === 1))) : [0, 1];
  const hourItems = limited ? HOURS.filter((h) => limited.some((t) => parts(t).pm === pm && parts(t).hour === h)) : HOURS;
  const minuteItems = limited ? limited.filter((t) => parts(t).pm === pm && parts(t).hour === hour).map((t) => parts(t).minute) : MINUTES;
  const pick = (h: number, m: number, p: boolean) => {
    if (!limited) {
      setHour(h);
      setMinute(m);
      setPm(p);
      return;
    }
    const want = toMins(h, m, p);
    const same = limited.filter((t) => parts(t).pm === p && (h === hour || parts(t).hour === h));
    set(limited.includes(want) ? want : nearest(want, same.length ? same : limited));
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={formatMinutes(result)}
      footer={
        <Button
          size="lg"
          onPress={() => {
            onSelect(result);
            onClose();
          }}
        >
          <Text>Done</Text>
        </Button>
      }
    >
      <View className="flex-row gap-3 h-[260px]">
        <Column visible={visible} label="Hour" items={hourItems} value={hour} onChange={(h) => pick(h, minute, pm)} render={(h) => String(h)} />
        <Column visible={visible} label="Min" items={minuteItems} value={minute} onChange={(m) => pick(hour, m, pm)} render={(m) => String(m).padStart(2, "0")} />
        <Column visible={visible} label="" items={ampmItems} value={pm ? 1 : 0} onChange={(v) => pick(hour, minute, v === 1)} render={(v) => (v ? "PM" : "AM")} />
      </View>
    </BottomSheet>
  );
}

/** One row's height plus the gap between rows, for scrolling a column to its picked value. */
const ROW = 44;

function Column({
  visible,
  label,
  items,
  value,
  onChange,
  render,
}: {
  visible: boolean;
  label: string;
  items: number[];
  value: number;
  onChange: (v: number) => void;
  render: (v: number) => string;
}) {
  // Each time the sheet opens, bring the picked value into view (a third of the way down),
  // so a long column like every minute doesn't open on 00 with the choice out of sight.
  const ref = useRef<ScrollViewInstance>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!visible || !height) return;
    const i = items.indexOf(value);
    if (i < 0) return;
    ref.current?.scrollTo({ y: Math.max(0, i * ROW - height / 3), animated: false });
  }, [visible, height]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View className="flex-1">
      <Text className="text-xs font-medium text-textMuted text-center mb-2">{label || " "}</Text>
      <ScrollView ref={ref} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} overScrollMode="never" className="flex-1 rounded-2xl bg-muted" contentContainerClassName="p-1.5 gap-1" showsVerticalScrollIndicator={false} nestedScrollEnabled>
        {items.map((v) => {
          const on = v === value;
          return (
            <Button
              key={v}
              size="sm"
              variant={on ? "default" : "ghost"}
              className={cn("h-10 rounded-xl", !on && "active:bg-surface")}
              onPress={() => onChange(v)}
              accessibilityState={{ selected: on }}
            >
              <Text className={cn("text-base", !on && "text-text font-medium")}>{render(v)}</Text>
            </Button>
          );
        })}
      </ScrollView>
    </View>
  );
}
