import React from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Badge, Button, EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { CoverTop, COVER_SCREEN_STYLE, useCoverHeader } from "../../components/CoverTop";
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
  // Transparent header over the cover; solid with "Booking" once it has scrolled away.
  const { coverHeight, onScroll } = useCoverHeader(nav, "Booking");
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
    // The business profile's look: the business's cover photo up top under a transparent
    // header, the cream page riding over it with the round logo, then the booking itself.
    <Screen band={false} onScroll={onScroll} scrollEventThrottle={16} style={COVER_SCREEN_STYLE}>
      <CoverTop
        place={place}
        coverHeight={coverHeight}
        // Chat with the business, at the right end of its name.
        aside={
          <Button variant="secondary" size="icon" className="w-11 h-11" onPress={() => nav.navigate("Chat", { placeId: b.placeId })} accessibilityLabel={`Chat with ${place.name}`}>
            <Icon name="chatbubbles-outline" size={20} color={colors.primaryDeep} />
          </Button>
        }
        subtitle={
          <Text className="text-[15px] font-bold text-primaryDeep mt-1">
            {relDay(b.date)}, {clock(b.time)}
          </Text>
        }
      >
        <View className="flex-row flex-wrap gap-2 mt-3">
          {upcoming && b.pending ? (
            <Badge label="Pending" tone="warning" />
          ) : (
            <Badge label={upcoming ? "Confirmed" : b.status === "completed" ? "Done" : "Cancelled"} tone={upcoming ? "success" : "neutral"} />
          )}
          {b.special ? <Badge label="Special reservation" tone="accent" icon="sparkles" /> : null}
        </View>
      </CoverTop>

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
