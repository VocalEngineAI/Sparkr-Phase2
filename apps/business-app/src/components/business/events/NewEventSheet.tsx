import React, { useEffect, useState } from "react";
import { Alert, Image, View } from "react-native";
import { colors } from "@sparkr/ui";
import { mockBranches, mockBusiness, type Branch, type BusinessEvent } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "../DateTimeSheets";
import { Button, Card, InfoBanner, LinkButton, money, Text } from "../kit";
import MapPreview from "../map/MapPreview";
import { SelectField } from "../Picker";
import { useToast } from "../Toast";
import { pickMedia } from "../../../lib/media";
import { useBookings } from "../../../context/BookingsContext";
import { SPARKR_TICKET_FEE } from "./common";

// Create or edit an event with tickets (slides 48–49), as a sheet like the rest of the app's
// create/edit flows: title, description, photos, date, start and end time, venue name (or one
// of the business's branches) and optional street address, ticket price and how many tickets
// are on sale. Date opens a calendar and times open a time picker (DateTimeSheets). An
// address shows a live map preview. A new event is saved as a private draft or published
// straight to the customer app; pass `event` to edit one instead (a published event can't
// drop its quantity below what's already sold). Publishing needs Stripe Connect linked, since
// that's where the ticket money goes. Promo codes and influencer promotion are on the
// event's page afterwards.

type Errors = Partial<Record<"title" | "venue" | "end" | "price" | "quantity", string>>;
type Sheet = "date" | "start" | "end" | null;

const LATEST = 23 * 60 + 55;
const hm = (mins: number) => `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
const toMins = (s?: string, fallback = 19 * 60) => {
  if (!s) return fallback;
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};

/** Publishing is blocked until Stripe Connect is linked; says where to do it. */
export function requirePayouts() {
  if (mockBusiness.payoutsConnected) return true;
  Alert.alert("Connect Stripe first", "Ticket money is paid to you through Stripe Connect. Link it under More → Settings → Integrations, then publish.");
  return false;
}

export function NewEventSheet({
  visible,
  onClose,
  event,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  /** Edit this event instead of creating one. */
  event?: BusinessEvent;
  /** Fires after a new event is saved, with its id, so the caller can open it. */
  onCreated?: (eventId: string) => void;
}) {
  const { addEvent, updateEvent } = useBookings();
  const toast = useToast();
  const editing = !!event;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [date, setDate] = useState(() => isoDate(new Date()));
  const [start, setStart] = useState(19 * 60); // 7:00 PM
  const [end, setEnd] = useState(22 * 60); // 10:00 PM
  const [sheet, setSheet] = useState<Sheet>(null);
  const [venue, setVenue] = useState("");
  const [branchId, setBranchId] = useState<string | undefined>(undefined);
  const [address, setAddress] = useState("");
  const [mapAddress, setMapAddress] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  // Each time the sheet opens: the event's values when editing, otherwise a blank form a
  // week out (time to sell tickets).
  useEffect(() => {
    if (!visible) return;
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setTitle(event?.title ?? "");
    setDescription(event?.description ?? "");
    setPhotos(event?.photos ?? []);
    setDate(event?.date ?? isoDate(d));
    setStart(toMins(event?.startTime));
    setEnd(toMins(event?.endTime, 22 * 60));
    setVenue(event?.venue ?? "");
    setBranchId(event?.branchId);
    setAddress(event?.address ?? "");
    setMapAddress(event?.address ?? "");
    setPrice(event ? String(event.ticketPrice) : "");
    setQuantity(event ? String(event.ticketsTotal) : "");
    setErrors({});
  }, [visible, event]);

  const priceNum = Number(price.replace(/[^0-9.]/g, ""));
  const qtyNum = Number(quantity.replace(/[^0-9]/g, ""));
  const fee = priceNum * SPARKR_TICKET_FEE;
  const sold = event?.ticketsSold ?? 0;
  const published = event?.status === "published";

  // Only redraw the map once typing pauses, and only for something address-shaped.
  useEffect(() => {
    const t = setTimeout(() => setMapAddress(address.trim().length >= 6 ? address.trim() : ""), 700);
    return () => clearTimeout(t);
  }, [address]);

  const addPhoto = async () => {
    const picked = await pickMedia();
    if (picked) setPhotos((list) => [...list, picked.uri]);
  };

  const fillFromBranch = (b: Branch) => {
    setVenue(b.name);
    setAddress(b.address);
    setBranchId(b.id);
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
    else if (qtyNum < sold) e.quantity = `${sold} tickets are already sold`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const fields = () => ({
    title: title.trim(),
    description: description.trim(),
    when: `${formatDate(date)} · ${formatMinutes(start)} – ${formatMinutes(end)}`,
    date,
    startTime: hm(start),
    endTime: hm(end),
    venue: venue.trim(),
    // The branch only sticks while the venue still matches it.
    branchId: branchId && mockBranches.some((b) => b.id === branchId && b.name === venue.trim()) ? branchId : undefined,
    address: address.trim() || undefined,
    photos: photos.length ? photos : undefined,
    ticketsTotal: qtyNum,
    ticketPrice: priceNum,
  });

  const save = (status: BusinessEvent["status"]) => {
    if (event) {
      const moved = event.date !== date || event.startTime !== hm(start);
      updateEvent(event.id, { ...fields(), status });
      toast.success(
        status === "published" && event.status === "draft" ? "Event published" : "Event updated",
        published && sold > 0 && moved ? "Ticket holders are told about the new time." : status === "published" && event.status === "draft" ? "Tickets are on sale in the customer app." : undefined
      );
      onClose();
      return;
    }
    const created = addEvent({ ...fields(), status, ticketsSold: 0, checkedIn: 0 });
    toast.success(status === "published" ? "Event published" : "Draft saved", status === "published" ? "Tickets are on sale in the customer app." : undefined);
    onClose();
    onCreated?.(created.id);
  };

  const publish = () => {
    if (!validate() || !requirePayouts()) return;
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

  const saveChanges = () => {
    if (!validate()) return;
    save(event?.status ?? "draft");
  };

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={onClose}
        title={editing ? "Edit event" : "New event"}
        subtitle={editing ? (published ? "Changes show in the customer app right away." : "Still a private draft.") : "Sell tickets to it in the Sparkr app."}
        footer={
          <>
            <Button variant="ghost" onPress={onClose}>
              <Text>Cancel</Text>
            </Button>
            {published ? (
              <Button className="px-5" onPress={saveChanges}>
                <Text>Save changes</Text>
              </Button>
            ) : (
              <>
                <Button variant="outline" onPress={saveDraft}>
                  <Text>{editing ? "Save draft" : "Save draft"}</Text>
                </Button>
                <Button className="px-5" onPress={publish}>
                  <Text>Publish</Text>
                </Button>
              </>
            )}
          </>
        }
      >
        <View className="gap-4 pb-2">
          <Field label="Event name" hint="e.g. Omakase Night" value={title} onChangeText={setTitle} error={errors.title} />
          <Field label="Description" hint="What guests get, menu, dress code…" value={description} onChangeText={setDescription} multiline />

          {/* Photos: the first one is the cover customers see in the Events & Tickets section. */}
          <View>
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold">Photos</Text>
              <LinkButton label={photos.length ? "Add another" : "Add photo"} onPress={addPhoto} />
            </View>
            {photos.length ? (
              <View className="flex-row flex-wrap gap-2 mt-1">
                {photos.map((uri, i) => (
                  <View key={`${uri}-${i}`} style={{ width: 84 }}>
                    <Image source={{ uri }} style={{ width: 84, height: 63, borderRadius: 12, backgroundColor: colors.muted }} />
                    <View className="flex-row items-center justify-between mt-0.5">
                      <Text className="text-[11px] text-textMuted">{i === 0 ? "Cover" : ""}</Text>
                      <LinkButton label="Remove" onPress={() => setPhotos((list) => list.filter((_, j) => j !== i))} />
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="text-xs text-textMuted mt-1">The first photo is the cover customers see when they browse events.</Text>
            )}
          </View>

          <SelectField label="Date" value={formatDate(date)} onPress={() => setSheet("date")} />
          <View className="flex-row gap-5">
            <SelectField className="flex-1" label="Starts" value={formatMinutes(start)} onPress={() => setSheet("start")} />
            <SelectField className="flex-1" label="Ends" value={formatMinutes(end)} onPress={() => setSheet("end")} />
          </View>
          {errors.end ? <Text className="text-xs text-coral -mt-2">{errors.end}</Text> : null}

          <Field label="Venue name" hint="e.g. Tang Sushie, or a rooftop bar" value={venue} onChangeText={setVenue} error={errors.venue} />
          <View className="flex-row flex-wrap gap-2 -mt-1">
            {mockBranches.map((b) => (
              <Button key={b.id} size="sm" variant={branchId === b.id && venue === b.name ? "default" : "secondary"} onPress={() => fillFromBranch(b)}>
                <Text numberOfLines={1}>{b.name.replace("Tang Sushie · ", "")}</Text>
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
            helper={published && sold > 0 ? `Tickets already sold keep the price they were bought at.` : undefined}
          />
          <Field
            label="Tickets available"
            hint="e.g. 30"
            keyboardType="number-pad"
            value={quantity}
            onChangeText={setQuantity}
            error={errors.quantity}
            helper={sold > 0 ? `${sold} sold so far. Sales stop automatically when this many are sold.` : "Sales stop automatically when this many are sold."}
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

          {editing ? null : <InfoBanner text="Drafts stay private until you publish. You can add promo codes and open the event to influencers from its page." />}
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
