import React from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Badge, Button, Card, EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../../context/CustomerContext";
import { clock, parseDay, relDay } from "../../lib/format";
import { callPlace, openDirections } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// One reservation (Feature 16): when, how many, the deposit and any request, with directions,
// a call to the business and cancelling. Deposits and refunds are between the customer and the
// business (Terms).

export default function BookingScreen() {
  const nav = useAppNavigation();
  const { bookingId } = useParams<"Booking">();
  const { bookings, placeOf, cancelBooking } = useCustomer();
  const toast = useToast();
  const b = bookings.find((x) => x.id === bookingId);
  if (!b) return <EmptyState icon="calendar-outline" title="Booking not found" />;
  const place = placeOf(b.placeId);
  const upcoming = b.status === "upcoming";

  const cancel = () =>
    Alert.alert("Cancel this booking?", b.deposit ? `Any refund of the ${money(b.deposit)} deposit is up to ${place.name}.` : undefined, [
      { text: "Keep it", style: "cancel" },
      {
        text: "Cancel booking",
        style: "destructive",
        onPress: () => {
          cancelBooking(b.id);
          toast.info("Booking cancelled", place.name);
        },
      },
    ]);

  const rows: [string, string][] = [
    ["Date", parseDay(b.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })],
    ["Time", clock(b.time)],
    ["Party", `${b.party} ${b.party === 1 ? "guest" : "guests"}`],
    ...(b.deposit ? ([["Deposit paid", money(b.deposit, true)]] as [string, string][]) : []),
    ...(b.request ? ([["Request", b.request]] as [string, string][]) : []),
    ["Confirmation", b.confirmation],
  ];

  return (
    <Screen
      overlap={false}
      hero={
        <Card>
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-2">
              <Text className="text-xs text-textMuted">{place.name}</Text>
              <Text className="text-2xl font-extrabold mt-0.5">
                {relDay(b.date)}, {clock(b.time)}
              </Text>
            </View>
            <Badge label={b.status === "upcoming" ? "Confirmed" : b.status === "completed" ? "Done" : "Cancelled"} tone={b.status === "upcoming" ? "success" : "neutral"} />
          </View>
          {b.special ? (
            <View className="flex-row items-center gap-1.5 mt-2">
              <Icon name="sparkles" size={14} color={colors.gold} />
              <Text className="text-xs font-semibold">Special reservation</Text>
            </View>
          ) : null}
        </Card>
      }
    >
      <Section title="Details">
        {rows.map(([k, v], i) => (
          <View key={k} className={cn("flex-row justify-between py-3", i < rows.length - 1 && "border-b border-border")}>
            <Text className="text-sm text-textMuted mr-4">{k}</Text>
            <Text className="text-sm font-semibold flex-1 text-right">{v}</Text>
          </View>
        ))}
      </Section>

      <Section title={place.name}>
        <ListRow icon="navigate-outline" title="Directions" subtitle={place.address} onPress={() => void openDirections(place)} />
        <ListRow icon="call-outline" title="Call" subtitle={place.phone} onPress={() => void callPlace(place)} />
        <ListRow icon="storefront-outline" title="View business" onPress={() => nav.navigate("Place", { placeId: place.id })} last />
      </Section>

      {upcoming ? (
        <Button variant="destructive" onPress={cancel}>
          <Text>Cancel booking</Text>
        </Button>
      ) : null}
    </Screen>
  );
}
