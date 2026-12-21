import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { type Reservation, type WaitlistEntry } from "@sparkr/shared";
import { BookingSheet, type BookingDraft } from "../../../components/business/bookings/BookingSheet";
import { WaitlistSheet, type WaitlistDraft } from "../../../components/business/bookings/WaitlistSheet";
import { DatePickerSheet, formatDate, formatMinutes, isoDate } from "@sparkr/ui/components/DateTimeSheets";
import { Actions, Badge, Button, EmptyState, LinkButton, money, Screen, Text, useHeaderButton } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { useToast } from "@sparkr/ui/components/Toast";
import { useBookings } from "../../../context/BookingsContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { Icon } from "@sparkr/ui/components/icons";

// Feature 16: schedule view by day, bookings with party size / table / deposit / notes,
// arrival check & no-shows, manual phone bookings, business-initiated chat, and the
// digital waitlist in the same view. The day's bookings are one flat list with a hairline
// between rows, each led by its time the way the customer's booking timeline leads with the
// date; Reservations / Waitlist is a sliding tab switch (the waitlist is for walk-ins waiting
// right now, so it only shows on today).

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STATUS = {
  confirmed: { label: "Confirmed", tone: "neutral" },
  seated: { label: "Seated", tone: "success" },
  cancelled: { label: "Cancelled", tone: "warning" },
  no_show: { label: "No-show", tone: "warning" },
} as const;

/** Minutes a confirmed, un-actioned booking can run past its time before the arrival-check prompt shows. */
const ARRIVAL_GRACE_MINUTES = 10;

const TABS = [
  ["bookings", "Reservations"],
  ["waitlist", "Waitlist"],
] as const;

export default function ReservationsScreen({ navigation }: BookingsScreenProps<"Reservations">) {
  const [selectedDate, setSelectedDate] = useState(() => isoDate(new Date()));
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [tab, setTab] = useState<"bookings" | "waitlist">("bookings");
  const { reservations, addReservation, updateReservation, waitlist, addToWaitlist, removeFromWaitlist, settings, sendMessage } = useBookings();
  const [addVisible, setAddVisible] = useState(false);
  const [waitlistAddVisible, setWaitlistAddVisible] = useState(false);
  const [editTarget, setEditTarget] = useState<Reservation | null>(null);
  const toast = useToast();

  const dayOffset = diffDays(selectedDate);
  const isToday = dayOffset === 0;

  // The waitlist only makes sense for today; moving to another day drops back to bookings.
  useEffect(() => {
    if (!isToday && tab === "waitlist") setTab("bookings");
  }, [isToday, tab]);

  const shiftDate = (by: number) => {
    const d = parseIso(selectedDate);
    d.setDate(d.getDate() + by);
    setSelectedDate(isoDate(d));
  };

  useHeaderButton(navigation, {
    label: "Settings",
    icon: "options-outline",
    onPress: () => navigation.navigate("ReservationSettings"),
  });

  const setStatus = (id: string, status: Reservation["status"]) => updateReservation(id, { status });

  const cancel = (r: Reservation) =>
    Alert.alert("Cancel reservation?", `${r.guestName}, party of ${r.partySize} at ${r.time}. The guest gets an SMS.`, [
      { text: "Keep", style: "cancel" },
      {
        text: "Cancel booking",
        style: "destructive",
        onPress: () => {
          setStatus(r.id, "cancelled");
          sendMessage(r.id, `Your reservation for ${r.partySize} on ${r.when} has been cancelled.`);
          toast.info("Reservation cancelled", `${r.guestName} has been told by SMS.`);
        },
      },
    ]);

  // A 7-day strip centered on the selected date, so picking a far-off date from the full
  // calendar re-centers the quick strip around it instead of leaving it stuck on today.
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = parseIso(selectedDate);
    d.setDate(d.getDate() + (i - 3));
    const iso = isoDate(d);
    const offset = diffDays(iso);
    return { iso, offset, label: offset === 0 ? "Today" : offset === 1 ? "Tmrw" : DAY[d.getDay()], date: d.getDate() };
  });

  const dayLabel = isToday ? "Today" : dayOffset === 1 ? "Tomorrow" : formatDate(selectedDate);

  const saveNewBooking = (draft: BookingDraft) => {
    const time = formatMinutes(draft.time);
    const created = addReservation({
      guestName: draft.guestName.trim(),
      partySize: draft.partySize,
      when: `${dayLabel} · ${time}`,
      dayOffset,
      time,
      status: "confirmed",
      table: draft.table || undefined,
      phone: draft.phone.trim() || undefined,
      vip: draft.vip,
      note: draft.note.trim() || undefined,
      source: "phone",
    });
    toast.success("Booking added", `${created.guestName}, party of ${created.partySize} at ${time}.`);
  };

  const saveWaitlist = (draft: WaitlistDraft) => {
    const created = addToWaitlist({ name: draft.name, partySize: draft.partySize, joined: "Just now" });
    toast.success("Added to waitlist", `${created.name}, party of ${created.partySize}.`);
  };

  // Seating is the happy path and happens on the spot; removing a party who is still
  // waiting is a decision, so it asks first (the entry is gone for good once removed).
  const seatFromWaitlist = (w: WaitlistEntry) => {
    removeFromWaitlist(w.id);
    toast.success("Seated", `${w.name}, party of ${w.partySize}.`);
  };

  const confirmRemoveFromWaitlist = (w: WaitlistEntry) => {
    Alert.alert("Remove from waitlist?", `${w.name}, party of ${w.partySize}, joined ${w.joined}. They lose their place in line.`, [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          removeFromWaitlist(w.id);
          toast.info("Removed from waitlist", `${w.name}, party of ${w.partySize}.`);
        },
      },
    ]);
  };

  const saveEdit = (draft: BookingDraft) => {
    if (!editTarget) return;
    const time = formatMinutes(draft.time);
    updateReservation(editTarget.id, {
      partySize: draft.partySize,
      time,
      when: `${editTarget.when.split(" · ")[0]} · ${time}`,
      table: draft.table || undefined,
      vip: draft.vip,
      note: draft.note.trim() || undefined,
    });
    sendMessage(editTarget.id, `Your reservation has been updated: party of ${draft.partySize} at ${time}${draft.table ? `, ${draft.table}` : ""}.`);
    toast.success("Booking updated");
  };

  const shown = reservations
    .filter((r) => r.dayOffset === dayOffset)
    .sort((a, b) => {
      const aDone = a.status !== "confirmed" ? 1 : 0;
      const bDone = b.status !== "confirmed" ? 1 : 0;
      return aDone !== bDone ? aDone - bDone : toMinutes(a.time) - toMinutes(b.time);
    });
  const waitlistEnabled = settings.waitlistEnabled;
  const showWaitlistPanel = waitlistEnabled && isToday && tab === "waitlist";
  const sortedWaitlist = [...waitlist].sort((a, b) => waitMinutes(b.joined) - waitMinutes(a.joined));

  return (
    <Screen>
      {/* Which day: arrows, the date (tap for the calendar), then the week strip. */}
      <View>
        <View className="flex-row items-center justify-between">
          <Button variant="secondary" size="icon" className="rounded-full" onPress={() => shiftDate(-1)} accessibilityLabel="Previous day">
            <Icon name="chevron-back" size={18} color={colors.primaryDeep} />
          </Button>
          <Button variant="ghost" className="flex-row gap-1.5" onPress={() => setCalendarVisible(true)}>
            <Icon name="calendar-outline" size={16} color={colors.text} />
            <Text className="font-bold">{dayLabel}</Text>
          </Button>
          <Button variant="secondary" size="icon" className="rounded-full" onPress={() => shiftDate(1)} accessibilityLabel="Next day">
            <Icon name="chevron-forward" size={18} color={colors.primaryDeep} />
          </Button>
        </View>

        <View className="flex-row justify-between mt-4">
          {weekDates.map((d) => {
            const selected = d.iso === selectedDate;
            return (
              <Button
                key={d.iso}
                variant={selected ? "default" : "ghost"}
                className={cn("w-[13%] h-14 flex-col gap-0 px-0 py-0 rounded-2xl", !selected && "active:bg-muted")}
                onPress={() => setSelectedDate(d.iso)}
                accessibilityState={{ selected }}
                accessibilityLabel={`${d.label} ${d.date}`}
              >
                <Text className={cn("text-[10px]", !selected && "text-textMuted")}>{d.label}</Text>
                <Text className={cn("text-base font-bold", !selected && "text-text")}>{d.date}</Text>
              </Button>
            );
          })}
        </View>
      </View>

      <DatePickerSheet visible={calendarVisible} onClose={() => setCalendarVisible(false)} title="Jump to a date" value={selectedDate} onSelect={setSelectedDate} />

      <View>
        {waitlistEnabled && isToday ? (
          <View className="mb-2">
            <SlidingTabs
              options={[
                ["bookings", `${TABS[0][1]} (${shown.length})`],
                ["waitlist", `${TABS[1][1]} (${waitlist.length})`],
              ]}
              value={tab}
              onChange={setTab}
            />
          </View>
        ) : null}

        {showWaitlistPanel ? (
          sortedWaitlist.length === 0 ? (
            <EmptyState icon="people-outline" title="Waitlist is empty" />
          ) : (
            <View>
              {sortedWaitlist.map((w, i) => (
                <WaitlistRow key={w.id} w={w} last={i === sortedWaitlist.length - 1} onSeat={() => seatFromWaitlist(w)} onRemove={() => confirmRemoveFromWaitlist(w)} />
              ))}
            </View>
          )
        ) : shown.length === 0 ? (
          <EmptyState icon="calendar-outline" title="No bookings this day" />
        ) : (
          <View>
            {shown.map((r, i) => (
              <ReservationRow
                key={r.id}
                r={r}
                isToday={isToday}
                last={i === shown.length - 1}
                onSeat={() => {
                  setStatus(r.id, "seated");
                  toast.success("Seated", `${r.guestName}, party of ${r.partySize}.`);
                }}
                onNoShow={() => {
                  setStatus(r.id, "no_show");
                  toast.info("Marked as no-show", `${r.guestName}'s slot is free again.`);
                }}
                onCancel={() => cancel(r)}
                onUndo={() => {
                  setStatus(r.id, "confirmed");
                  toast.info("Back to confirmed", r.guestName);
                }}
                onMessage={() => navigation.navigate("ReservationChat", { reservationId: r.id })}
                onModify={() => setEditTarget(r)}
              />
            ))}
          </View>
        )}
      </View>

      <Button variant="outline" size="lg" onPress={() => (showWaitlistPanel ? setWaitlistAddVisible(true) : setAddVisible(true))}>
        <Icon name="add-circle-outline" size={16} color={colors.text} />
        <Text>{showWaitlistPanel ? "Add to waitlist" : "Add booking"}</Text>
      </Button>

      <BookingSheet visible={addVisible} onClose={() => setAddVisible(false)} mode="add" settings={settings} onSave={saveNewBooking} />
      <BookingSheet
        visible={!!editTarget}
        onClose={() => setEditTarget(null)}
        mode="edit"
        reservation={editTarget ?? undefined}
        settings={settings}
        onSave={saveEdit}
      />
      <WaitlistSheet visible={waitlistAddVisible} onClose={() => setWaitlistAddVisible(false)} onSave={saveWaitlist} />
    </Screen>
  );
}

const TIME_W = 56;

/** The time, the way the customer's booking timeline writes the date: big figure, small period under it. */
function TimeBlock({ time, muted }: { time: string; muted?: boolean }) {
  const [clock, period] = time.split(" ");
  return (
    <View className="items-center pt-0.5" style={{ width: TIME_W }}>
      <Text className={cn("text-[20px] leading-[26px] font-extrabold", muted ? "text-textMuted" : "text-primaryDeep")} maxFontSizeMultiplier={1.2}>
        {clock}
      </Text>
      <Text className="text-[11px] leading-[14px] font-bold tracking-[0.88px] text-textMuted" maxFontSizeMultiplier={1.2}>
        {period}
      </Text>
    </View>
  );
}

/** One booking as a flat row: the time block, then guest, party, table, note, badges and the actions. */
function ReservationRow({
  r,
  isToday,
  last,
  onSeat,
  onNoShow,
  onCancel,
  onUndo,
  onMessage,
  onModify,
}: {
  r: Reservation;
  isToday: boolean;
  last?: boolean;
  onSeat: () => void;
  onNoShow: () => void;
  onCancel: () => void;
  onUndo: () => void;
  onMessage: () => void;
  onModify: () => void;
}) {
  const s = STATUS[r.status];
  const open = r.status === "confirmed";
  const canUndo = r.status === "seated" || r.status === "no_show";
  const overdue = isToday && open && minutesSinceNow() - toMinutes(r.time) >= ARRIVAL_GRACE_MINUTES;
  const guests = `${r.partySize} ${r.partySize === 1 ? "guest" : "guests"}`;
  return (
    <View className={cn("flex-row py-4", !last && "border-b border-border")}>
      <TimeBlock time={r.time} muted={!open} />
      <View className="flex-1 ml-3">
        <View className="flex-row items-start">
          <View className="flex-1">
            <View className="flex-row flex-wrap items-center gap-1.5">
              <Text className={cn("text-[17px] leading-[22px] font-bold", !open && "text-textMuted")} numberOfLines={1}>
                {r.guestName}
              </Text>
              {r.vip ? (
                <View className="flex-row items-center gap-0.5">
                  <Icon name="star" size={13} color={colors.gold} />
                  <Text className="text-xs font-bold text-gold">VIP</Text>
                </View>
              ) : null}
            </View>
            <Text className="text-[14px] leading-[20px] text-textMuted mt-0.5" numberOfLines={1}>
              {[guests, r.table].filter(Boolean).join(" · ")}
            </Text>
          </View>
          {open ? (
            <Button variant="ghost" size="icon" className="w-9 h-9 -mt-1.5 -mr-1 rounded-full active:bg-muted" onPress={onMessage} accessibilityLabel={`Message ${r.guestName}`}>
              <Icon name="chatbubble-outline" size={20} color={colors.text} />
            </Button>
          ) : (
            <Badge label={s.label} tone={s.tone} />
          )}
        </View>
        {r.note ? (
          <Text className="text-sm mt-1.5" numberOfLines={2}>
            “{r.note}”
          </Text>
        ) : null}

        {r.deposit || overdue ? (
          <View className="flex-row flex-wrap items-center gap-2 mt-2">
            {r.deposit ? <Badge label={`${money(r.deposit)} deposit paid`} tone="accent" icon="cash-outline" /> : null}
            {overdue ? <Badge label={`${r.time} has passed`} tone="warning" icon="time-outline" /> : null}
          </View>
        ) : null}

        {open ? (
          <Actions className="mt-3">
            <Button variant="ghost" size="sm" onPress={onCancel}>
              <Text>Cancel</Text>
            </Button>
            <Button variant="outline" size="sm" onPress={onModify}>
              <Text>Modify</Text>
            </Button>
            {isToday ? (
              <>
                <Button variant={overdue ? "destructive" : "outline"} size="sm" onPress={onNoShow}>
                  <Text>No-show</Text>
                </Button>
                <Button size="sm" onPress={onSeat}>
                  <Text>Arrived</Text>
                </Button>
              </>
            ) : null}
          </Actions>
        ) : canUndo ? (
          // A seated or no-show row can be put back, in plain sight rather than a hidden gesture.
          <Actions className="mt-1">
            <LinkButton label="Undo" onPress={onUndo} />
          </Actions>
        ) : null}
      </View>
    </View>
  );
}

/** A walk-in waiting now: the party size where a booking has its time, then name, wait and Seat / Remove. */
function WaitlistRow({ w, last, onSeat, onRemove }: { w: WaitlistEntry; last?: boolean; onSeat: () => void; onRemove: () => void }) {
  const overWait = waitMinutes(w.joined) > 30;
  return (
    <View className={cn("flex-row py-4", !last && "border-b border-border")}>
      <View className="items-center pt-0.5" style={{ width: TIME_W }}>
        <Text className={cn("text-[20px] leading-[26px] font-extrabold", overWait ? "text-coral" : "text-primaryDeep")} maxFontSizeMultiplier={1.2}>
          {w.partySize}
        </Text>
        <Text className="text-[11px] leading-[14px] font-bold tracking-[0.88px] text-textMuted" maxFontSizeMultiplier={1.2}>
          {w.partySize === 1 ? "GUEST" : "GUESTS"}
        </Text>
      </View>
      <View className="flex-1 ml-3">
        <Text className="text-[17px] leading-[22px] font-bold" numberOfLines={1}>
          {w.name}
        </Text>
        <Text className={cn("text-[14px] leading-[20px] mt-0.5", overWait ? "text-coral font-semibold" : "text-textMuted")}>Joined {w.joined}</Text>
        <Actions className="mt-3">
          <Button variant="ghost" size="sm" onPress={onRemove}>
            <Text>Remove</Text>
          </Button>
          <Button size="sm" onPress={onSeat}>
            <Text>Seat</Text>
          </Button>
        </Actions>
      </View>
    </View>
  );
}

/** "YYYY-MM-DD" → a local midnight Date, avoiding the UTC-parsing shift of `new Date(iso)`. */
function parseIso(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from today (local) to the given "YYYY-MM-DD", matching `Reservation.dayOffset`. */
function diffDays(iso: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = parseIso(iso);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function toMinutes(t: string) {
  const m = t.match(/(\d+):(\d+) (AM|PM)/);
  if (!m) return 0;
  const h = (Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0);
  return h * 60 + Number(m[2]);
}

/** Minutes elapsed from a "joined" label like "8m ago" or "1h ago"; "Just now" is 0. */
function waitMinutes(joined: string) {
  const h = joined.match(/(\d+)h/);
  const m = joined.match(/(\d+)m/);
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
}

function minutesSinceNow() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}
