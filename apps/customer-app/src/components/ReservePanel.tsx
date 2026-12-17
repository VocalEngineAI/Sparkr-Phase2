import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { Calendar } from "react-native-calendars";
import type { Place } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import Field from "@sparkr/ui/components/Field";
import { TimePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import { Button, FieldGroup, Icon, IconCircle, money, Note, OptionCard, SwitchRow, Text } from "@sparkr/ui/components/kit";
import { SelectField } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";
import { PaySheet, Stepper, type PayLine } from "./PaySheet";
import { useCustomer } from "../context/CustomerContext";
import { addDays, clock, relDay, todayIso } from "../lib/format";
import { slotsFor } from "../lib/places";

// The business profile's Reservations tab: the whole booking is on the page (party size, a day
// on the calendar, a time from the picker (within opening hours), special requests, the special-reservation switch and what
// there is to pay), and Confirm books it. Only paying a deposit or fee opens a sheet, the mock
// checkout every purchase goes through. Your next booking leads, the waitlist follows for a
// walk-in tonight, and the chat with the business is the last card.

/** "HH:MM" → minutes since midnight. */
const toMins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** How far ahead a booking can be made. */
const MAX_DAYS = 60;

export function ReservePanel({
  place,
  onBooked,
  onWaitlist,
  onOpenBooking,
  onChat,
}: {
  place: Place;
  /** A booking was made; open it. */
  onBooked: (bookingId: string) => void;
  onWaitlist: () => void;
  onOpenBooking: (bookingId: string) => void;
  onChat: () => void;
}) {
  const c = useCustomer();
  const restaurant = place.category === "restaurant";
  const days = useMemo(() => Array.from({ length: MAX_DAYS + 1 }, (_, i) => addDays(todayIso(), i)), []);
  const firstOpen = days.find((d) => slotsFor(place, d).length) ?? days[0];
  const [date, setDate] = useState(firstOpen);
  const [time, setTime] = useState<string | null>(null);
  const [party, setParty] = useState(2);
  const [request, setRequest] = useState("");
  const [special, setSpecial] = useState(false);
  const [paying, setPaying] = useState(false);
  const toast = useToast();
  const slots = slotsFor(place, date, 15);
  const [pickingTime, setPickingTime] = useState(false);
  const myBooking = c.bookings
    .filter((b) => b.placeId === place.id && b.status === "upcoming")
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const spot = c.waitlist.find((w) => w.placeId === place.id);
  const lastMessage = c.chatWith(place.id).slice(-1)[0];
  const dep = place.deposit;
  const deposit = dep && party >= dep.fromParty ? (dep.mode === "per_person" ? dep.amount * party : dep.amount) : 0;
  const specialFee = special ? 0.25 * party : 0;
  const lines: PayLine[] = [
    ...(deposit ? [{ label: dep!.mode === "per_person" ? `Deposit · ${money(dep!.amount)} × ${party}` : "Deposit", value: deposit }] : []),
    ...(special ? [{ label: `Special reservation · $0.25 × ${party}`, value: specialFee }] : []),
  ];
  const total = deposit + specialFee;
  const book = () => {
    if (!time) return;
    const id = c.reserve({ placeId: place.id, date, time, party, request: request.trim() || undefined, deposit: total || undefined, special: special || undefined });
    toast.success("Booking confirmed", `${relDay(date)} at ${clock(time)}`);
    setTime(null);
    setRequest("");
    setSpecial(false);
    onBooked(id);
  };
  // Closed days can't be picked; the picked one is filled.
  const marked = useMemo(() => {
    const m: Record<string, { disabled?: boolean; disableTouchEvent?: boolean; selected?: boolean; selectedColor?: string }> = {};
    for (const d of days) if (!slotsFor(place, d).length) m[d] = { disabled: true, disableTouchEvent: true };
    m[date] = { ...m[date], selected: true, selectedColor: colors.primaryDeep };
    return m;
  }, [days, place, date]);

  return (
    <View className="gap-7">
      {myBooking ? (
        <View>
          <Text className="text-lg font-extrabold mb-3">Your booking</Text>
          <OptionCard onPress={() => onOpenBooking(myBooking.id)} accessibilityLabel="Your booking">
            <IconCircle icon="calendar" tone="success" size={46} filled />
            <View className="flex-1 ml-3">
              <Text className="font-bold text-[15px]">
                {relDay(myBooking.date)} at {clock(myBooking.time)}
              </Text>
              <Text className="text-xs text-textMuted mt-0.5">
                {myBooking.party} {myBooking.party === 1 ? "guest" : "guests"} · {myBooking.confirmation}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.textMuted} />
          </OptionCard>
        </View>
      ) : null}

      {place.reservations ? (
        <View className="gap-5">
          <Text className="text-lg font-extrabold">{restaurant ? "Book table" : "Book an appointment"}</Text>
          <FieldGroup label={restaurant ? "Guests" : "People"}>
            <Stepper value={party} min={1} max={12} onChange={setParty} unit={restaurant ? ["guest", "guests"] : ["person", "people"]} />
          </FieldGroup>
          <View>
            <Text className="text-xs font-semibold text-textMuted mb-2">DAY</Text>
            {/* A month calendar on a white card: closed days greyed out, the picked day solid
                brand blue; swipe or use the arrows for the next months (two months ahead). */}
            <View className="rounded-[20px] bg-surface overflow-hidden px-1 pb-2" style={shadows.card}>
              <Calendar
                current={date}
                minDate={todayIso()}
                maxDate={addDays(todayIso(), MAX_DAYS)}
                enableSwipeMonths
                firstDay={0}
                onDayPress={(d) => {
                  if (!slotsFor(place, d.dateString).length) return;
                  setDate(d.dateString);
                  setTime(null);
                }}
                markedDates={marked}
                renderArrow={(direction) => <Icon name={direction === "left" ? "chevron-back" : "chevron-forward"} size={20} color={colors.primaryDeep} />}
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
            </View>
          </View>
          {/* One time field: the picker only offers this day's bookable times (opening hours,
              every 15 minutes, up to 90 minutes before closing). */}
          {slots.length ? (
            <SelectField label="Time" placeholder="Pick a time" value={time ? clock(time) : undefined} onPress={() => setPickingTime(true)} />
          ) : (
            <FieldGroup label="Time">
              <Text className="text-sm text-textMuted">No times left on this day.</Text>
            </FieldGroup>
          )}
          <TimePickerSheet
            visible={pickingTime}
            onClose={() => setPickingTime(false)}
            title="Time"
            value={toMins(time ?? slots[0] ?? "19:00")}
            options={slots.map(toMins)}
            onSelect={(m) => setTime(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`)}
          />
          <View>
            <Field
              label={restaurant ? "Special requests" : "Service and notes"}
              hint={restaurant ? "Counter seats, a birthday, allergies" : "Deep tissue, 60 min"}
              value={request}
              onChangeText={setRequest}
              maxLength={140}
            />
            {place.specialReservations ? <SwitchRow title="Special reservation" description="$0.25 per guest" value={special} onValueChange={setSpecial} last /> : null}
          </View>
          {/* What there is to pay, before the button that pays it. */}
          {lines.length ? (
            <View>
              {lines.map((l) => (
                <View key={l.label} className="flex-row justify-between py-2 border-b border-border">
                  <Text className="text-sm text-textMuted">{l.label}</Text>
                  <Text className="text-sm font-semibold">{money(l.value, true)}</Text>
                </View>
              ))}
              <View className="flex-row justify-between pt-2.5">
                <Text className="text-sm font-bold">Total</Text>
                <Text className="text-sm font-extrabold">{money(total, true)}</Text>
              </View>
              {deposit ? <Note>The deposit is refunded if you cancel {dep!.cancelHours}h ahead.</Note> : null}
            </View>
          ) : null}
          <Button disabled={!time} onPress={() => (total ? setPaying(true) : book())}>
            <Icon name="calendar-outline" size={17} color={colors.white} />
            <Text>{!time ? "Pick a time" : total ? `Pay ${money(total, true)} & book` : `Confirm ${relDay(date)} · ${clock(time)}`}</Text>
          </Button>
          {/* Only the payment itself is a sheet: the mock checkout every purchase goes through. */}
          <PaySheet
            visible={paying}
            onClose={() => setPaying(false)}
            title={restaurant ? "Book table" : "Book an appointment"}
            subtitle={`${place.name} · ${relDay(date)}${time ? ` · ${clock(time)}` : ""}`}
            lines={lines}
            total={total}
            payLabel={`Pay ${money(total, true)} & book`}
            onPay={() => {
              setPaying(false);
              book();
            }}
          />
        </View>
      ) : null}

      {place.waitlist ? (
        <View>
          <Text className="text-lg font-extrabold mb-3">Walking in?</Text>
          <OptionCard onPress={onWaitlist} accessibilityLabel={spot ? "Your waitlist spot" : "Join the waitlist"}>
            <IconCircle icon="people" tone={spot ? "success" : "accent"} size={46} filled />
            <View className="flex-1 ml-3">
              <Text className="font-bold text-[15px]">{spot ? `You're #${spot.position} on the waitlist` : "Join the waitlist"}</Text>
              <Text className="text-xs text-textMuted mt-0.5">
                {spot ? `About ${spot.quoteMins} min · ${spot.party} ${spot.party === 1 ? "guest" : "guests"}` : "Get a text when your table's ready"}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.textMuted} />
          </OptionCard>
        </View>
      ) : null}
      <View>
        <Text className="text-lg font-extrabold mb-3">Questions?</Text>
        <OptionCard onPress={onChat} accessibilityLabel={`Chat with ${place.name}`}>
          <IconCircle icon="chatbubbles" tone="primary" size={46} filled />
          <View className="flex-1 ml-3">
            <Text className="font-bold text-[15px]">Chat with {place.name}</Text>
            <Text className="text-xs text-textMuted mt-0.5">{lastMessage ? lastMessage.text : "Ask about seating, allergies or a big group"}</Text>
          </View>
          <Icon name="chevron-forward" size={18} color={colors.textMuted} />
        </OptionCard>
      </View>
    </View>
  );
}
