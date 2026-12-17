import React, { useEffect, useMemo, useState } from "react";
import { Share, View } from "react-native";
import { mockTopUpPackages, type Membership, type PlaceEvent, type PlaceVoucher, type WaitlistSpot } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import Field from "@sparkr/ui/components/Field";
import MembershipCard from "@sparkr/ui/components/MembershipCard";
import { SelectField } from "@sparkr/ui/components/Picker";
import { DatePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import { Button, CheckCircle, FieldGroup, Icon, IconCircle, money, OptionCard, Preset, PresetChoice, PresetRow, SwitchRow, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { PaySheet, Stepper, type PayLine } from "./PaySheet";
import { useCustomer } from "../context/CustomerContext";
import { addDays, birthdayLabel, clock, dayLabel, todayIso } from "../lib/format";
import { slotsFor } from "../lib/places";

// The customer's flows, each a sheet over the screen it starts from: becoming a member, buying
// a voucher or gift card, booking a table, joining a waitlist, topping up a wallet and buying
// tickets. Anything with money goes through PaySheet. Per the house rules, sheets carry labels,
// examples, live totals and money lines, and no explanations (those live on Terms).

// --- Member card ---------------------------------------------------------------------------

/** The customer's branded card at one business (Feature 12), filled from their profile. */
/** `onTopUp` makes the card's wallet balance open the top-up (on the membership page). */
export function MemberCard({ membership, onTopUp }: { membership: Membership; onTopUp?: () => void }) {
  const { placeOf, profile } = useCustomer();
  const place = placeOf(membership.placeId);
  return (
    <MembershipCard
      businessName={place.name}
      memberName={profile.name}
      birthday={birthdayLabel(profile.birthday)}
      coins={membership.coins}
      wallet={place.topUpEnabled ? membership.wallet : undefined}
      onTopUp={place.topUpEnabled ? onTopUp : undefined}
      memberNo={membership.memberNo}
      qrValue={`sparkr:member:${membership.memberNo}`}
      // No birthday on the card: it is in the membership's Details instead.
      fields={{ name: true, birthday: false, coins: true, qr: true }}
      color={place.cardColor}
    />
  );
}

// --- Join -------------------------------------------------------------------------------------

/** One-tap membership: the saved account details, reused (Feature 12). Free. */
export function JoinSheet({ placeId, visible, onClose, onJoined }: { placeId: string; visible: boolean; onClose: () => void; onJoined?: (m: Membership) => void }) {
  const { placeOf, profile, join } = useCustomer();
  const toast = useToast();
  const place = placeOf(placeId);
  const preview: Membership = { placeId, memberNo: "••••••", since: "Today", coins: 0, wallet: 0, history: [] };
  const rows: [string, string][] = [
    ["Name", profile.name],
    ["Mobile", profile.phone],
    ["Email", profile.email],
    ["Birthday", birthdayLabel(profile.birthday)],
  ];
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Become a member"
      subtitle={place.name}
      footer={
        <Button
          size="lg"
          className="flex-1"
          onPress={() => {
            const m = join(placeId);
            onClose();
            toast.success(`You're a member of ${place.name}`, "Your card is in Wallet");
            onJoined?.(m);
          }}
        >
          <Text className="text-base font-bold">Join free</Text>
        </Button>
      }
    >
      <View className="gap-5 pb-2">
        <MemberCard membership={preview} />
        <View className="flex-row gap-2.5">
          {[
            { icon: "logo-bitcoin" as const, label: `${place.coinRatePct}% back in coins` },
            { icon: "gift-outline" as const, label: "Member offers" },
            { icon: "pricetags-outline" as const, label: "Vouchers" },
          ].map((p) => (
            <View key={p.label} className="flex-1 items-center rounded-card bg-muted py-3 px-2">
              <IconCircle icon={p.icon} size={36} />
              <Text className="text-[11px] font-semibold text-center mt-1.5" numberOfLines={2}>
                {p.label}
              </Text>
            </View>
          ))}
        </View>
        <FieldGroup label="Shared with the business">
          {rows.map(([k, v], i) => (
            <View key={k} className={cn("flex-row justify-between py-2.5", i < rows.length - 1 && "border-b border-border")}>
              <Text className="text-sm text-textMuted">{k}</Text>
              <Text className="text-sm font-semibold">{v}</Text>
            </View>
          ))}
        </FieldGroup>
      </View>
    </BottomSheet>
  );
}

// --- Vouchers -----------------------------------------------------------------------------------

/** Buy (or claim) a voucher. Members only, so non-members join in the same tap. */
export function VoucherSheet({ voucher, onClose, onBought }: { voucher: PlaceVoucher | null; onClose: () => void; onBought: (ownedId: string) => void }) {
  const { placeOf, membershipOf, join, buyVoucher } = useCustomer();
  const toast = useToast();
  if (!voucher) return null;
  const place = placeOf(voucher.placeId);
  const member = !!membershipOf(voucher.placeId);
  const price = voucher.price ?? 0;
  const lines: PayLine[] = price ? [{ label: `Worth ${money(voucher.value)} at ${place.name}`, value: price }] : [];
  return (
    <PaySheet
      visible
      onClose={onClose}
      title={voucher.title}
      subtitle={place.name}
      lines={lines}
      total={price}
      payLabel={member ? undefined : `Join & pay ${money(price)}`}
      freeLabel={member ? "Claim voucher" : "Join & claim"}
      onPay={() => {
        if (!member) join(voucher.placeId);
        const id = buyVoucher(voucher);
        onClose();
        toast.success(price ? "Voucher bought" : "Voucher claimed", "It's in Wallet");
        onBought(id);
      }}
    >
      <View className="rounded-card bg-muted p-4 flex-row items-center">
        <View className="flex-1">
          <Text className="text-xs font-semibold text-textMuted">YOU GET</Text>
          <Text className="text-3xl font-extrabold text-primaryDeep mt-0.5">{money(voucher.value)}</Text>
        </View>
        <View className="items-end">
          <Text className="text-xs font-semibold text-textMuted">YOU PAY</Text>
          <Text className="text-xl font-extrabold mt-0.5">{price ? money(price) : "Free"}</Text>
        </View>
      </View>
      <View>
        {[voucher.validity, voucher.conditions].filter(Boolean).map((t, i, a) => (
          <View key={t} className={cn("flex-row items-center gap-2.5 py-2.5", i < a.length - 1 && "border-b border-border")}>
            <Icon name={i === 0 ? "calendar-outline" : "information-circle-outline"} size={17} color={colors.textMuted} />
            <Text className="text-sm flex-1">{t}</Text>
          </View>
        ))}
      </View>
    </PaySheet>
  );
}

// --- Gift cards ---------------------------------------------------------------------------------

/** Buy a gift card for a friend; they get a link and claim it in the app (Feature 6). */
/** `amount` preselects one of the business's amounts (the card that was tapped). */
export function GiftCardSheet({ placeId, visible, onClose, onSent, amount: picked }: { placeId: string; visible: boolean; onClose: () => void; onSent?: (id: string) => void; amount?: number }) {
  const { placeOf, sendGiftCard } = useCustomer();
  const toast = useToast();
  const place = placeOf(placeId);
  const [amount, setAmount] = useState(String(place.giftCardAmounts[1] ?? place.giftCardAmounts[0] ?? 50));
  const [person, setPerson] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (visible) {
      if (picked) setAmount(String(picked));
      setPerson("");
      setContact("");
      setMessage("");
      setErrors({});
    }
  }, [visible, picked]);
  const value = Number(amount);

  return (
    <PaySheet
      visible={visible}
      onClose={onClose}
      title="Send a gift card"
      subtitle={place.name}
      lines={[{ label: `${money(value)} gift card`, value }]}
      total={value}
      payLabel={`Pay ${money(value)} & send`}
      validate={() => {
        const e: Record<string, string> = {};
        if (!person.trim()) e.person = "Who is it for?";
        if (!/^\S+@\S+\.\S+$/.test(contact.trim()) && contact.replace(/\D/g, "").length < 10) e.contact = "Enter their mobile number or email.";
        setErrors(e);
        return Object.keys(e).length === 0;
      }}
      onPay={() => {
        const id = sendGiftCard({ placeId, amount: value, person: person.trim(), contact: contact.trim(), message: message.trim() || undefined });
        onClose();
        toast.success(`Gift card sent to ${person.trim().split(" ")[0]}`, "They'll get a link to claim it");
        onSent?.(id);
      }}
    >
      <FieldGroup label="Amount">
        <PresetChoice options={place.giftCardAmounts.map((a) => [String(a), money(a)] as const)} value={amount} onChange={setAmount} />
      </FieldGroup>
      <View>
        <Field label="Their name" hint="Alex Chen" value={person} onChangeText={setPerson} autoCapitalize="words" error={errors.person} />
        <Field label="Their mobile or email" hint="(917) 555-0188" value={contact} onChangeText={setContact} autoCapitalize="none" error={errors.contact} />
        <Field label="Message" hint="Dinner's on me!" value={message} onChangeText={setMessage} maxLength={120} helper={`${message.length}/120`} />
      </View>
    </PaySheet>
  );
}

// --- Reservations ---------------------------------------------------------------------------------

/** Book a table or appointment (Feature 16): free unless the business takes a deposit for the
 *  party size, or the guest picks a $0.25-per-guest special reservation. */
export function ReserveSheet({
  placeId,
  visible,
  onClose,
  onBooked,
  initial,
}: {
  placeId: string;
  visible: boolean;
  onClose: () => void;
  onBooked: (bookingId: string) => void;
  /** Day, time and party already picked on the profile's Reservations tab. */
  initial?: { date: string; time: string; party: number };
}) {
  const { placeOf, reserve } = useCustomer();
  const toast = useToast();
  const place = placeOf(placeId);
  const firstOpen = useMemo(() => {
    for (let i = 0; i < 14; i++) if (slotsFor(place, addDays(todayIso(), i)).length) return addDays(todayIso(), i);
    return todayIso();
  }, [place]);
  const [date, setDate] = useState(firstOpen);
  const [time, setTime] = useState<string | null>(null);
  const [party, setParty] = useState(2);
  const [request, setRequest] = useState("");
  const [special, setSpecial] = useState(false);
  const [pickDate, setPickDate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slots = slotsFor(place, date);
  const restaurant = place.category === "restaurant";

  useEffect(() => {
    if (visible) {
      setDate(initial?.date ?? firstOpen);
      setTime(initial?.time ?? null);
      if (initial) setParty(initial.party);
      setRequest("");
      setSpecial(false);
      setError(null);
    }
    // `initial` is read when the sheet opens, not tracked while it's up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, firstOpen]);

  const deposit = place.deposit && party >= place.deposit.fromParty ? (place.deposit.mode === "per_person" ? place.deposit.amount * party : place.deposit.amount) : 0;
  const specialFee = special ? 0.25 * party : 0;
  const lines: PayLine[] = [
    ...(deposit ? [{ label: place.deposit!.mode === "per_person" ? `Deposit · ${money(place.deposit!.amount)} × ${party}` : "Deposit", value: deposit }] : []),
    ...(special ? [{ label: `Special reservation · $0.25 × ${party}`, value: specialFee }] : []),
  ];

  return (
    <>
      <PaySheet
        visible={visible && !pickDate}
        onClose={onClose}
        title={restaurant ? "Book a table" : "Book an appointment"}
        subtitle={place.name}
        lines={lines}
        total={deposit + specialFee}
        freeLabel="Confirm booking"
        payLabel={`Pay ${money(deposit + specialFee, true)} & book`}
        validate={() => {
          if (!time) setError("Pick a time.");
          return !!time;
        }}
        onPay={() => {
          if (!time) return;
          const id = reserve({ placeId, date, time, party, request: request.trim() || undefined, deposit: deposit + specialFee || undefined, special: special || undefined });
          onClose();
          toast.success("Booking confirmed", `${dayLabel(date)} at ${clock(time)}`);
          onBooked(id);
        }}
      >
        {/* Picked on the profile's Reservations tab already: shown once here, not asked again. */}
        {initial ? (
          <View className="rounded-card bg-muted p-4 flex-row items-center gap-3">
            <Icon name="calendar" size={22} color={colors.primaryDeep} />
            <View className="flex-1">
              <Text className="font-bold text-[15px]">
                {dayLabel(date)} · {time ? clock(time) : ""}
              </Text>
              <Text className="text-xs text-textMuted mt-0.5">
                {party} {restaurant ? (party === 1 ? "guest" : "guests") : party === 1 ? "person" : "people"}
              </Text>
            </View>
          </View>
        ) : (
          <>
          <FieldGroup label={restaurant ? "Guests" : "People"}>
            <Stepper value={party} min={1} max={12} onChange={setParty} unit={["guest", "guests"]} />
          </FieldGroup>
          <View>
            <SelectField label="Date" value={dayLabel(date)} onPress={() => setPickDate(true)} />
          </View>
          <FieldGroup label="Time" error={error}>
            {slots.length ? (
              <PresetRow>
                {slots.map((s) => (
                  <Preset
                    key={s}
                    label={clock(s)}
                    selected={time === s}
                    onPress={() => {
                      setTime(s);
                      setError(null);
                    }}
                  />
                ))}
              </PresetRow>
            ) : (
              <Text className="text-sm text-textMuted">Closed on this day.</Text>
            )}
          </FieldGroup>
          </>
        )}
        <View>
          <Field label={restaurant ? "Special requests" : "Service and notes"} hint={restaurant ? "Counter seats, a birthday, allergies" : "Deep tissue, 60 min"} value={request} onChangeText={setRequest} maxLength={140} />
          {place.specialReservations ? <SwitchRow title="Special reservation" description="$0.25 per guest" value={special} onValueChange={setSpecial} last /> : null}
        </View>
      </PaySheet>
      <DatePickerSheet
        visible={visible && pickDate}
        onClose={() => setPickDate(false)}
        title="Pick a date"
        value={date}
        minDate={todayIso()}
        maxDate={addDays(todayIso(), 60)}
        isDisabled={(iso) => slotsFor(place, iso).length === 0}
        onSelect={(iso) => {
          setDate(iso);
          setTime(null);
          setPickDate(false);
        }}
      />
    </>
  );
}

// --- Waitlist ------------------------------------------------------------------------------------

export function WaitlistSheet({ placeId, visible, onClose }: { placeId: string; visible: boolean; onClose: () => void }) {
  const { placeOf, joinWaitlist, waitlist, leaveWaitlist } = useCustomer();
  const toast = useToast();
  const place = placeOf(placeId);
  const [party, setParty] = useState(2);
  const spot: WaitlistSpot | undefined = waitlist.find((w) => w.placeId === placeId);
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={spot ? "You're on the waitlist" : "Join the waitlist"}
      subtitle={place.name}
      footer={
        spot ? (
          <>
            <Button
              variant="outline"
              onPress={() => {
                leaveWaitlist(spot.id);
                toast.info("Left the waitlist");
                onClose();
              }}
            >
              <Text>Leave waitlist</Text>
            </Button>
            <Button onPress={onClose}>
              <Text>Done</Text>
            </Button>
          </>
        ) : (
          <Button
            size="lg"
            className="flex-1"
            onPress={() => {
              const s = joinWaitlist(placeId, party);
              toast.success(`You're #${s.position} in line`, `About ${s.quoteMins} minutes`);
            }}
          >
            <Text className="text-base font-bold">Join waitlist</Text>
          </Button>
        )
      }
    >
      {spot ? (
        <View className="items-center py-4">
          <View className="w-28 h-28 rounded-full bg-primaryTint items-center justify-center">
            <Text className="text-xs font-semibold text-primaryDeep">IN LINE</Text>
            <Text className="text-4xl font-extrabold text-primaryDeep">#{spot.position}</Text>
          </View>
          <Text className="text-lg font-bold mt-4">About {spot.quoteMins} minutes</Text>
          <Text className="text-sm text-textMuted mt-1">
            Party of {spot.party} · joined at {spot.joinedAt}
          </Text>
        </View>
      ) : (
        <View className="pb-2">
          <FieldGroup label="Party size">
            <Stepper value={party} min={1} max={12} onChange={setParty} unit={["guest", "guests"]} />
          </FieldGroup>
        </View>
      )}
    </BottomSheet>
  );
}

// --- Wallet top-up ---------------------------------------------------------------------------------

/** Top up a wallet at one business (opt-in, Feature 17): pay the business, get a bonus. */
export function TopUpSheet({ placeId, visible, onClose }: { placeId: string; visible: boolean; onClose: () => void }) {
  const { placeOf, topUp } = useCustomer();
  const toast = useToast();
  const place = placeOf(placeId);
  const [pkg, setPkg] = useState(mockTopUpPackages[0].id);
  const p = mockTopUpPackages.find((x) => x.id === pkg)!;
  return (
    <PaySheet
      visible={visible}
      onClose={onClose}
      title="Top up wallet"
      subtitle={place.name}
      lines={[
        { label: "Top-up", value: p.pay },
      ]}
      total={p.pay}
      onPay={() => {
        topUp(placeId, p.pay, p.bonus);
        onClose();
        toast.success(`${money(p.pay + p.bonus)} added`, `Spend it at ${place.name}`);
      }}
    >
      <View className="gap-2.5">
        {mockTopUpPackages.map((t) => (
          <OptionCard key={t.id} selected={pkg === t.id} flat className="bg-muted" pad="px-4 py-3.5" onPress={() => setPkg(t.id)} accessibilityRole="radio" accessibilityState={{ selected: pkg === t.id }}>
            <View className="flex-1">
              <Text className="text-[15px] font-bold">Pay {money(t.pay)}</Text>
              <Text className="text-[13px] text-green font-semibold">Get {money(t.pay + t.bonus)} · +{money(t.bonus)} bonus</Text>
            </View>
            <CheckCircle on={pkg === t.id} />
          </OptionCard>
        ))}
      </View>
    </PaySheet>
  );
}

// --- Tickets -----------------------------------------------------------------------------------------

/** Buy tickets (docs/07): quantity, an optional promo or referral code, then pay. */
export function TicketSheet({ event, visible, onClose, onBought }: { event: PlaceEvent; visible: boolean; onClose: () => void; onBought: (ticketId: string) => void }) {
  const { findPromo, buyTickets, profile } = useCustomer();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<ReturnType<typeof findPromo>>(undefined);
  const [codeError, setCodeError] = useState<string | null>(null);
  useEffect(() => {
    if (visible) {
      setQty(1);
      setCode("");
      setApplied(undefined);
      setCodeError(null);
    }
  }, [visible]);

  const subtotal = event.price * qty;
  const discount = !applied ? 0 : applied.type === "percent" ? Math.round(subtotal * applied.amount) / 100 : applied.type === "fixed" ? Math.min(subtotal, applied.amount * qty) : 0;
  const total = Math.max(0, subtotal - discount);
  const lines: PayLine[] = [
    { label: `${qty} × ${money(event.price)} ticket${qty > 1 ? "s" : ""}`, value: subtotal },
    ...(discount ? [{ label: `Code ${applied!.code}`, value: discount, discount: true }] : []),
  ];

  const apply = () => {
    const p = findPromo(event.id, code);
    if (!p) {
      setApplied(undefined);
      setCodeError("That code doesn't work for this event.");
      return;
    }
    setApplied(p);
    setCodeError(null);
  };

  return (
    <PaySheet
      visible={visible}
      onClose={onClose}
      title="Get tickets"
      subtitle={event.title}
      lines={lines}
      total={total}
      onPay={() => {
        const id = buyTickets(event.id, qty, total, applied, discount || undefined);
        onClose();
        toast.success(`${qty} ticket${qty > 1 ? "s" : ""} booked`, `A copy went to ${profile.email}`);
        onBought(id);
      }}
    >
      <FieldGroup label="Tickets" hint={`${event.ticketsLeft} left`}>
        <Stepper value={qty} min={1} max={Math.min(10, event.ticketsLeft)} onChange={setQty} />
      </FieldGroup>
      <View className="flex-row items-end gap-3">
        <View className="flex-1">
          <Field
            label="Promo or referral code"
            hint="MEMBER10"
            value={code}
            onChangeText={(t) => {
              setCode(t.toUpperCase());
              setCodeError(null);
            }}
            autoCapitalize="characters"
            error={codeError}
            helper={applied ? (applied.type === "referral" ? `Referred by ${applied.influencer}` : "Code applied") : undefined}
          />
        </View>
        <Button variant="secondary" className="mb-2" onPress={apply} disabled={!code.trim()}>
          <Text>Apply</Text>
        </Button>
      </View>
    </PaySheet>
  );
}

/** Share a gift card's claim link again. */
export function shareGiftLink(code: string, placeName: string) {
  return Share.share({ message: `A ${placeName} gift card for you on Sparkr. Claim it here: https://sparkr.app/gift/${code}` });
}
