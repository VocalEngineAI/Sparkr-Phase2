import React from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Button, EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { CoverTop, COVER_SCREEN_STYLE, useCoverHeader } from "../../components/CoverTop";
import { useCustomer } from "../../context/CustomerContext";
import { clock, parseDay } from "../../lib/format";
import { callPlace, openDirections } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// One reservation (Feature 16): the business's name on its cover photo, then when, how many, the
// deposit, any request and the confirmation, then directions, a call, the chat and cancelling. Deposits and refunds are between the customer and the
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

  const plain = (name: React.ComponentProps<typeof Icon>["name"]) => <Icon name={name} size={22} color={colors.text} />;
  const status = upcoming && b.pending ? "Pending" : upcoming ? "Confirmed" : b.status === "completed" ? "Done" : "Cancelled";

  const rows: [string, string][] = [
    ["Date", parseDay(b.date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })],
    ["Time", clock(b.time)],
    ["Party", `${b.party} ${b.party === 1 ? "guest" : "guests"}`],
    ...(b.deposit ? ([["Deposit paid", money(b.deposit, true)]] as [string, string][]) : []),
    ...(b.request ? ([["Request", b.request]] as [string, string][]) : []),
    ["Confirmation", b.confirmation],
  ];

  return (
    // Like an event page: the business's cover photo with its name on the bottom-left corner
    // (no round logo), then the booking's details table and the plain-icon contact rows.
    <Screen band={false} onScroll={onScroll} scrollEventThrottle={16} style={COVER_SCREEN_STYLE}>
      <CoverTop
        place={place}
        logo={false}
        coverHeight={coverHeight}
        subtitle={
          <Text className="text-[13px] font-semibold text-white/85 mt-1" numberOfLines={1}>
            {status}
            {b.special ? " · Special reservation" : ""}
          </Text>
        }
      />

      <Section title="Details">
        {rows.map(([k, v], i) => (
          <View key={k} className={cn("flex-row justify-between py-3", i < rows.length - 1 && "border-b border-border")}>
            <Text className="text-sm text-textMuted mr-4">{k}</Text>
            <Text className="text-sm font-semibold flex-1 text-right">{v}</Text>
          </View>
        ))}
      </Section>

      <Section title="Get in touch">
        <ListRow tile={plain("navigate-outline")} title="Directions" subtitle={place.address} onPress={() => void openDirections(place)} />
        <ListRow tile={plain("call-outline")} title="Call" subtitle={place.phone} onPress={() => void callPlace(place)} />
        <ListRow tile={plain("chatbubbles-outline")} title="Chat" subtitle="Ask about your booking" onPress={() => nav.navigate("Chat", { placeId: b.placeId })} last />
      </Section>

      {upcoming ? (
        <Button variant="destructive" onPress={cancel}>
          <Text>Cancel booking</Text>
        </Button>
      ) : null}
    </Screen>
  );
}
