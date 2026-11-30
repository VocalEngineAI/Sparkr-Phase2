import React, { useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { mockBranches, type BusinessEvent } from "@sparkr/shared";
import Field from "../../../components/business/Field";
import { Button, Card, Chips, InfoBanner, money, Screen, Section, Text } from "../../../components/business/kit";
import { useToast } from "../../../components/business/Toast";
import { useBookings } from "../../../context/BookingsContext";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { SPARKR_TICKET_FEE } from "./EventsScreen";

// Create an event with tickets (slides 48–49): title, description, date, start time,
// venue, ticket price and how many tickets are on sale. Save as a private draft or publish
// straight to the customer app. Promo codes and influencer promotion are added from the
// event's page afterwards. Date and time are picked from chips so the label is always valid.

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const TIMES = ["12:00 PM", "2:00 PM", "5:00 PM", "6:00 PM", "7:00 PM", "7:30 PM", "8:00 PM", "9:00 PM"] as const;

type Errors = Partial<Record<"title" | "price" | "quantity", string>>;

export default function NewEventScreen({ navigation }: BookingsScreenProps<"NewEvent">) {
  const { addEvent } = useBookings();
  const toast = useToast();

  // The next four weeks, starting a week out (time to sell tickets).
  const dates = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + 7 + i);
        const label = `${WEEKDAY[d.getDay()]}, ${MONTH[d.getMonth()]} ${d.getDate()}`;
        return [label, label] as const;
      }),
    []
  );

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState<string>(dates[0][0]);
  const [time, setTime] = useState<(typeof TIMES)[number]>("7:00 PM");
  const [venue, setVenue] = useState(mockBranches[0].name);
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  const priceNum = Number(price.replace(/[^0-9.]/g, ""));
  const qtyNum = Number(quantity.replace(/[^0-9]/g, ""));
  const fee = priceNum * SPARKR_TICKET_FEE;

  const validate = () => {
    const e: Errors = {};
    if (!title.trim()) e.title = "Give the event a name";
    if (!price.trim() || !(priceNum > 0)) e.price = "Enter a ticket price above $0";
    if (!quantity.trim() || !(qtyNum > 0)) e.quantity = "How many tickets are on sale?";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const save = (status: BusinessEvent["status"]) => {
    const created = addEvent({
      title: title.trim(),
      description: description.trim(),
      when: `${date} · ${time}`,
      venue,
      status,
      ticketsSold: 0,
      ticketsTotal: qtyNum,
      ticketPrice: priceNum,
      checkedIn: 0,
    });
    toast.success(status === "published" ? "Event published" : "Draft saved", status === "published" ? "Tickets are on sale in the customer app." : undefined);
    navigation.replace("EventDetail", { eventId: created.id });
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
    <Screen>
      <Section title="Event details">
        <View className="gap-4">
          <Field label="Event name" hint="e.g. Omakase Night" value={title} onChangeText={setTitle} error={errors.title} />
          <Field label="Description" hint="What guests get, menu, dress code…" value={description} onChangeText={setDescription} multiline />
        </View>
      </Section>

      <Section title="Date">
        <Chips options={dates} value={date} onChange={setDate} />
      </Section>

      <Section title="Start time">
        <Chips options={TIMES.map((t) => [t, t] as const)} value={time} onChange={setTime} />
      </Section>

      <Section title="Venue">
        <View className="flex-row gap-2">
          {mockBranches.map((b) => (
            <Button
              key={b.id}
              size="sm"
              variant={venue === b.name ? "default" : "secondary"}
              className="flex-1"
              onPress={() => setVenue(b.name)}
              accessibilityState={{ selected: venue === b.name }}
            >
              <Text numberOfLines={1}>{b.name.replace("Tang Sushie · ", "")}</Text>
            </Button>
          ))}
        </View>
      </Section>

      <Section title="Tickets">
        <View className="gap-4">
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
        </View>
        {priceNum > 0 ? (
          <Card tone="tint" className="mt-4 p-3">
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
      </Section>

      <InfoBanner text="Drafts stay private until you publish. You can add promo codes and open the event to influencers from its page." />

      <View className="gap-3">
        <Button size="lg" onPress={publish}>
          <Text>Publish event</Text>
        </Button>
        <Button size="lg" variant="outline" onPress={saveDraft}>
          <Text>Save as draft</Text>
        </Button>
      </View>
    </Screen>
  );
}
