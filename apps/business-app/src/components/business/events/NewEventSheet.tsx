import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { mockBranches, type Branch, type BusinessEvent } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "../DateTimeSheets";
import { Button, Card, InfoBanner, money, Text } from "../kit";
import MapPreview from "../map/MapPreview";
import { SelectField } from "../Picker";
import { useToast } from "../Toast";
import { useBookings } from "../../../context/BookingsContext";
import { SPARKR_TICKET_FEE } from "./common";

// Create an event with tickets (slides 48–49), as a sheet like the rest of the app's
// create/edit flows: title, description, date, start and end time, venue name and optional
// street address, ticket price and how many tickets are on sale. Date opens a calendar and
// times open a time picker (DateTimeSheets). An address shows a live map preview, and the
// event page then shows the map with directions. Save as a private draft or publish straight
// to the customer app. Promo codes and influencer promotion are added from the event's page
// afterwards.

type Errors = Partial<Record<"title" | "venue" | "end" | "price" | "quantity", string>>;
type Sheet = "date" | "start" | "end" | null;

const LATEST = 23 * 60 + 55;
const hm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

export function NewEventSheet({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  /** Fires after the event is saved, with the new event's id, so the caller can open it. */
  onCreated: (eventId: string) => void;
}) {
  const { addEvent } = useBookings();
  const toast = useToast();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(() => isoDate(new Date()));
  const [start, setStart] = useState(19 * 60); // 7:00 PM
  const [end, setEnd] = useState(22 * 60); // 10:00 PM
  const [sheet, setSheet] = useState<Sheet>(null);
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [mapAddress, setMapAddress] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  // Reset to a blank form (default a week out, giving time to sell tickets) each time the
  // sheet opens.
  useEffect(() => {
    if (!visible) return;
    setTitle("");
    setDescription("");
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setDate(isoDate(d));
    setStart(19 * 60);
    setEnd(22 * 60);
    setVenue("");
    setAddress("");
    setMapAddress("");
    setPrice("");
    setQuantity("");
    setErrors({});
  }, [visible]);

  const priceNum = Number(price.replace(/[^0-9.]/g, ""));
  const qtyNum = Number(quantity.replace(/[^0-9]/g, ""));
  const fee = priceNum * SPARKR_TICKET_FEE;

  // Only redraw the map once typing pauses, and only for something address-shaped.
  useEffect(() => {
    const t = setTimeout(() => setMapAddress(address.trim().length >= 6 ? address.trim() : ""), 700);
    return () => clearTimeout(t);
  }, [address]);

  const fillFromBranch = (b: Branch) => {
    setVenue(b.name);
    setAddress(b.address);
    setErrors((e) => ({ ...e, venue: undefined }));
  };

  // Moving the start keeps the event's length, so the end stays sensible.
  const changeStart = (mins: number) => {
    const length = Math.max(30, end - start);
    setStart(mins);
    setEnd(Math.min(mins + length, LATEST));
    setErrors((e) => ({ ...e, end: undefined }));
  };

  const validate = () => {
    const e: Errors = {};
    if (!title.trim()) e.title = "Give the event a name";
    if (!venue.trim()) e.venue = "Where is it? e.g. your restaurant or another venue";
    if (end <= start) e.end = "End time must be after the start time";
    if (!price.trim() || !(priceNum > 0)) e.price = "Enter a ticket price above $0";
    if (!quantity.trim() || !(qtyNum > 0)) e.quantity = "How many tickets are on sale?";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (status: BusinessEvent["status"]) => {
    const created = addEvent({
      title: title.trim(),
      description: description.trim(),
      when: `${formatDate(date)} · ${formatMinutes(start)} – ${formatMinutes(end)}`,
      date,
      startTime: hm(start),
      endTime: hm(end),
      venue: venue.trim(),
      address: address.trim() || undefined,
      status,
      ticketsSold: 0,
      ticketsTotal: qtyNum,
      ticketPrice: priceNum,
      checkedIn: 0,
    });
    toast.success(status === "published" ? "Event published" : "Draft saved", status === "published" ? "Tickets are on sale in the customer app." : undefined);
    onClose();
    onCreated(created.id);
  };

  const publish = () => {
    if (!validate()) return;
    Alert.alert(
      "Publish event?",
      `${qtyNum} tickets at ${money(priceNum, true)}. Sparkr's 10% fee is ${money(fee, true)} per ticket. The event appears in the customer app right away.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Publish", onPress: () => save("published") },
      ]
    );
  };

  const saveDraft = () => {
    if (!validate()) return;
    save("draft");
  };

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={onClose}
        title="New event"
        subtitle="Sell tickets to it in the Sparkr app."
        footer={
          <>
            <Button variant="ghost" onPress={onClose}>
              <Text>Cancel</Text>
            </Button>
            <Button variant="outline" onPress={saveDraft}>
              <Text>Save draft</Text>
            </Button>
            <Button className="px-5" onPress={publish}>
              <Text>Publish</Text>
            </Button>
          </>
        }
      >
        <View className="gap-4 pb-2">
          <Field label="Event name" hint="e.g. Omakase Night" value={title} onChangeText={setTitle} error={errors.title} />
          <Field label="Description" hint="What guests get, menu, dress code…" value={description} onChangeText={setDescription} multiline />

          <SelectField label="Date" value={formatDate(date)} onPress={() => setSheet("date")} />
          <View className="flex-row gap-5">
            <SelectField className="flex-1" label="Starts" value={formatMinutes(start)} onPress={() => setSheet("start")} />
            <SelectField className="flex-1" label="Ends" value={formatMinutes(end)} onPress={() => setSheet("end")} />
          </View>
          {errors.end ? <Text className="text-xs text-coral -mt-2">{errors.end}</Text> : null}

          <Field label="Venue name" hint="e.g. Tang Sushie, or a rooftop bar" value={venue} onChangeText={setVenue} error={errors.venue} />
          <View className="flex-row flex-wrap gap-2 -mt-1">
            {mockBranches.map((b) => (
              <Button key={b.id} size="sm" variant="secondary" onPress={() => fillFromBranch(b)}>
                <Text numberOfLines={1}>Use {b.name.replace("Tang Sushie · ", "")}</Text>
              </Button>
            ))}
          </View>
          <Field
            label="Address (optional)"
            hint="Street, city"
            icon="location-outline"
            value={address}
            onChangeText={setAddress}
            helper="Add an address to show the event on the map with directions."
          />
          {mapAddress ? <MapPreview address={mapAddress} /> : null}

          <Field
            label="Ticket price"
            hint="0.00"
            prefix={<Text className="text-textMuted">USD $</Text>}
            keyboardType="decimal-pad"
            value={price}
            onChangeText={setPrice}
            error={errors.price}
          />
          <Field
            label="Tickets available"
            hint="e.g. 30"
            keyboardType="number-pad"
            value={quantity}
            onChangeText={setQuantity}
            error={errors.quantity}
            helper="Sales stop automatically when this many are sold."
          />
          {priceNum > 0 ? (
            <Card tone="tint" className="p-3">
              <View className="flex-row justify-between">
                <Text className="text-sm text-textMuted">You receive per ticket</Text>
                <Text className="text-sm font-bold">{money(priceNum - fee, true)}</Text>
              </View>
              <View className="flex-row justify-between mt-1">
                <Text className="text-sm text-textMuted">Sparkr fee (10%)</Text>
                <Text className="text-sm">{money(fee, true)}</Text>
              </View>
              {qtyNum > 0 ? (
                <View className="flex-row justify-between mt-1">
                  <Text className="text-sm text-textMuted">If it sells out</Text>
                  <Text className="text-sm font-bold">{money((priceNum - fee) * qtyNum)}</Text>
                </View>
              ) : null}
            </Card>
          ) : null}

          <InfoBanner text="Drafts stay private until you publish. You can add promo codes and open the event to influencers from its page." />
        </View>
      </BottomSheet>

      <DatePickerSheet
        visible={sheet === "date"}
        onClose={() => setSheet(null)}
        title="Event date"
        value={date}
        minDate={isoDate(new Date())}
        onSelect={setDate}
      />
      <TimePickerSheet visible={sheet === "start"} onClose={() => setSheet(null)} title="Starts at" value={start} onSelect={changeStart} />
      <TimePickerSheet
        visible={sheet === "end"}
        onClose={() => setSheet(null)}
        title="Ends at"
        value={end}
        onSelect={(m) => {
          setEnd(m);
          setErrors((e) => ({ ...e, end: undefined }));
        }}
      />
    </>
  );
}
