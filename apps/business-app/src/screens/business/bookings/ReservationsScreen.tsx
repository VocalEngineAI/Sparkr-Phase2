import React, { useEffect, useRef, useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { type Reservation, type WaitlistEntry } from "@sparkr/shared";
import { BookingSheet, type BookingDraft } from "../../../components/business/bookings/BookingSheet";
import { WaitlistSheet, type WaitlistDraft } from "../../../components/business/bookings/WaitlistSheet";
import { DatePickerSheet, formatDate, formatMinutes, isoDate } from "../../../components/business/DateTimeSheets";
import {
  Actions,
  Badge,
  Button,
  Card,
  EmptyState,
  InfoBanner,
  money,
  Screen,
  Segmented,
  Text,
  useHeaderButton,
} from "../../../components/business/kit";
import { useToast } from "../../../components/business/Toast";
import { useBookings } from "../../../context/BookingsContext";
import { cn } from "../../../lib/utils";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";

// Feature 16: schedule view by day, bookings with party size / table / deposit / notes,
// arrival check & no-shows, manual phone bookings, business-initiated chat, and the
// digital waitlist in the same view.

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STATUS = {
  confirmed: { label: "Confirmed", tone: "neutral" },
  seated: { label: "Seated", tone: "success" },
  cancelled: { label: "Cancelled", tone: "warning" },
  no_show: { label: "No-show", tone: "warning" },
} as const;

/** Minutes a confirmed, un-actioned booking can run past its time before the arrival-check prompt shows. */
const ARRIVAL_GRACE_MINUTES = 10;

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

  // The waitlist is for walk-ins waiting right now, so it only makes sense for today —
  // on other days the tab stays visible (for consistency) but disabled.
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

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <Button variant="secondary" size="icon" className="rounded-full" onPress={() => shiftDate(-1)} accessibilityLabel="Previous day">
          <Ionicons name="chevron-back" size={18} color={colors.text} />
        </Button>
        <Button variant="ghost" className="flex-row gap-1.5" onPress={() => setCalendarVisible(true)}>
          <Ionicons name="calendar-outline" size={16} color={colors.text} />
          <Text className="font-bold">{dayLabel}</Text>
        </Button>
        <Button variant="secondary" size="icon" className="rounded-full" onPress={() => shiftDate(1)} accessibilityLabel="Next day">
          <Ionicons name="chevron-forward" size={18} color={colors.text} />
        </Button>
      </View>

      <View className="flex-row justify-between">
        {weekDates.map((d) => {
          const selected = d.iso === selectedDate;
          return (
            <Button
              key={d.iso}
              variant={selected ? "default" : "secondary"}
              className="w-[13%] h-14 flex-col gap-0 px-0 rounded-xl"
              onPress={() => setSelectedDate(d.iso)}
              accessibilityState={{ selected }}
            >
              <Text className="text-[10px]">{d.label}</Text>
              <Text className="text-base font-bold">{d.date}</Text>
            </Button>
          );
        })}
      </View>

      <DatePickerSheet visible={calendarVisible} onClose={() => setCalendarVisible(false)} title="Jump to a date" value={selectedDate} onSelect={setSelectedDate} />

      {waitlistEnabled ? (
        <Segmented
          options={[
            ["bookings", `Reservations (${shown.length})`],
            ["waitlist", `Waitlist (${isToday ? waitlist.length : 0})`],
          ]}
          value={tab}
          onChange={setTab}
          disabledKeys={isToday ? [] : ["waitlist"]}
        />
      ) : null}

      {showWaitlistPanel ? (
        <View className="gap-3">
          {waitlist.length === 0 ? (
            <EmptyState icon="people-outline" title="Waitlist is empty" />
          ) : (
            [...waitlist].sort((a, b) => waitMinutes(b.joined) - waitMinutes(a.joined)).map((w) => {
              const overWait = waitMinutes(w.joined) > 30;
              return (
              <Card key={w.id}>
                <View className="flex-row gap-3">
                  <View className="w-16 items-center justify-center">
                    <Text className={cn("text-5xl leading-[1.4] font-extrabold", overWait && "text-coral")}>{w.partySize}</Text>
                    <Text className="text-[10px] text-textMuted">{w.partySize === 1 ? "person" : "persons"}</Text>
                  </View>
                  <View className="flex-1 border-l border-border pl-3">
                    <Text className="font-bold">{w.name}</Text>
                    <Text className={cn("text-sm", overWait ? "text-coral font-semibold" : "text-textMuted")}>
                      Joined {w.joined}
                    </Text>
                    <Actions>
                      <Button variant="ghost" size="sm" onPress={() => confirmRemoveFromWaitlist(w)}>
                        <Text>Remove</Text>
                      </Button>
                      <Button size="sm" onPress={() => seatFromWaitlist(w)}>
                        <Text>Seat</Text>
                      </Button>
                    </Actions>
                  </View>
                </View>
              </Card>
              );
            })
          )}
        </View>
      ) : (
        <View className="gap-3">
          {shown.length === 0 ? (
            <EmptyState icon="calendar-outline" title="No bookings this day" />
          ) : (
            shown.map((r) => (
              <ReservationCard
                key={r.id}
                r={r}
                isToday={isToday}
                onSeat={() => setStatus(r.id, "seated")}
                onNoShow={() => setStatus(r.id, "no_show")}
                onCancel={() => cancel(r)}
                onUndo={() => setStatus(r.id, "confirmed")}
                onMessage={() => navigation.navigate("ReservationChat", { reservationId: r.id })}
                onModify={() => setEditTarget(r)}
              />
            ))
          )}
        </View>
      )}

      <Button
        variant="outline"
        size="lg"
        onPress={() => (showWaitlistPanel ? setWaitlistAddVisible(true) : setAddVisible(true))}
      >
        <Ionicons name="add-circle-outline" size={16} color={colors.text} />
        <Text>Add booking</Text>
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

function ReservationCard({
  r,
  isToday,
  onSeat,
  onNoShow,
  onCancel,
  onUndo,
  onMessage,
  onModify,
}: {
  r: Reservation;
  isToday: boolean;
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
  return (
    <DoubleTapToUndo enabled={canUndo} onUndo={onUndo}>
    <View className="gap-1.5">
      <View className="flex-row items-center gap-1 ml-1">
        <Ionicons name="time-outline" size={14} color={colors.primaryDeep} />
        <Text className="text-base font-extrabold text-primaryDeep">{r.time}</Text>
      </View>
      <Card className={cn(!open && "opacity-70")}>
      <View className="flex-row gap-3">
        <View className="w-16 items-center justify-center">
          <Text className="text-5xl leading-[1.4] font-extrabold">{r.partySize}</Text>
          <Text className="text-[10px] text-textMuted">{r.partySize === 1 ? "person" : "persons"}</Text>
        </View>
        <View className="flex-1 border-l border-border pl-3">
          <View className="flex-row items-start justify-between">
            <View className="flex-row flex-wrap items-center gap-1.5">
              <Text className="font-bold">{r.guestName}</Text>
              {r.vip ? (
                <View className="flex-row items-center gap-0.5">
                  <Ionicons name="star" size={13} color={colors.gold} style={{ marginTop: -2 }} />
                  <Text className="text-xs font-bold text-gold">VIP</Text>
                </View>
              ) : null}
            </View>
            {open ? (
              <Button variant="ghost" size="icon" className="w-8 h-8 -mt-1 -mr-1" onPress={onMessage} accessibilityLabel={`Message ${r.guestName}`}>
                <Ionicons name="chatbubble-outline" size={18} color={colors.text} />
              </Button>
            ) : (
              <Badge label={s.label} tone={s.tone} />
            )}
          </View>
          {r.table ? <Text className="text-sm text-textMuted mt-0.5">{r.table}</Text> : null}
          {r.note ? <Text className="text-sm mt-1">“{r.note}”</Text> : null}
        </View>
      </View>

      {r.deposit ? (
        <View className="mt-3">
          <InfoBanner
            tone="warning"
            icon="cash-outline"
            text={`${money(r.deposit)} deposit paid in app. Your restaurant is responsible for managing this deposit against the final bill.`}
          />
        </View>
      ) : null}

      {overdue ? (
        <View className="mt-3">
          <InfoBanner tone="warning" icon="time-outline" text={`${r.time} has passed. Did ${r.guestName} arrive? If not, seat the slot back as a no-show.`} />
        </View>
      ) : null}

      {open ? (
        <Actions>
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
        <Text className="text-[9px] text-textMuted text-right mt-2">Double tap to undo</Text>
      ) : null}
      </Card>
    </View>
    </DoubleTapToUndo>
  );
}

/** Double tap a seated/no-show card to revert it to confirmed; disabled cards pass through untouched. */
function DoubleTapToUndo({ enabled, onUndo, children }: { enabled: boolean; onUndo: () => void; children: React.ReactNode }) {
  const lastTap = useRef(0);

  if (!enabled) return <>{children}</>;

  const handlePress = () => {
    const now = Date.now();
    if (now - lastTap.current < 350) {
      lastTap.current = 0;
      onUndo();
    } else {
      lastTap.current = now;
    }
  };

  return (
    <Pressable onPress={handlePress} accessibilityRole="button" accessibilityLabel="Double tap to undo">
      {children}
    </Pressable>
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
