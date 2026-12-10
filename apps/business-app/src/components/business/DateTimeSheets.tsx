import React, { useEffect, useState } from "react";
import { Icon } from "./icons";
import { ScrollView, View } from "react-native";
import { Calendar } from "react-native-calendars";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "./BottomSheet";
import { Button, Text } from "./kit";
import { cn } from "../../lib/utils";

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
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5); // 00–55

export function TimePickerSheet({
  visible,
  onClose,
  title = "Pick a time",
  value,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** Minutes since midnight. */
  value: number;
  onSelect: (mins: number) => void;
}) {
  const [hour, setHour] = useState(12);
  const [minute, setMinute] = useState(0);
  const [pm, setPm] = useState(true);

  // Load the current value each time the sheet opens.
  useEffect(() => {
    if (!visible) return;
    const h24 = Math.floor(value / 60) % 24;
    setHour(h24 % 12 === 0 ? 12 : h24 % 12);
    setMinute(value % 60 - ((value % 60) % 5));
    setPm(h24 >= 12);
  }, [visible, value]);

  const result = ((hour % 12) + (pm ? 12 : 0)) * 60 + minute;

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
        <Column label="Hour" items={HOURS} value={hour} onChange={setHour} render={(h) => String(h)} />
        <Column label="Min" items={MINUTES} value={minute} onChange={setMinute} render={(m) => String(m).padStart(2, "0")} />
        <Column label="" items={[0, 1]} value={pm ? 1 : 0} onChange={(v) => setPm(v === 1)} render={(v) => (v ? "PM" : "AM")} />
      </View>
    </BottomSheet>
  );
}

function Column({
  label,
  items,
  value,
  onChange,
  render,
}: {
  label: string;
  items: number[];
  value: number;
  onChange: (v: number) => void;
  render: (v: number) => string;
}) {
  return (
    <View className="flex-1">
      <Text className="text-xs font-medium text-textMuted text-center mb-2">{label || " "}</Text>
      <ScrollView overScrollMode="never" className="flex-1 rounded-2xl bg-muted" contentContainerClassName="p-1.5 gap-1" showsVerticalScrollIndicator={false} nestedScrollEnabled>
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
