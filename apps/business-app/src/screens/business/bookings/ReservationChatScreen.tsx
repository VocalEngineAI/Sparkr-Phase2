import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@sparkr/ui";
import Field from "@sparkr/ui/components/Field";
import { Avatar, Badge, BottomSpaceContext, Button, EmptyState, Text } from "@sparkr/ui/components/kit";
import { useBookings } from "../../../context/BookingsContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { Icon } from "@sparkr/ui/components/icons";

// Feature 16's business-initiated chat: message the guest on a reservation when something
// changes (running late, table moved, overbooking). App bookings chat in-app; phone bookings
// go out as SMS to the number on file. Quick replies cover the common cases. Mocked: the
// guest sends one canned reply to the first message so the thread feels alive. The same
// shape as the customer app's chat: our bubbles brand blue, theirs on the soft fill.

const QUICK_REPLIES = [
  "Your table is ready!",
  "We're running about 15 minutes behind, sorry!",
  "Could we move you to a slightly later time?",
  "See you soon!",
];

const GUEST_REPLY = "Thanks for letting us know!";

export default function ReservationChatScreen({ route, navigation }: BookingsScreenProps<"ReservationChat">) {
  const { reservations, messages, sendMessage } = useBookings();
  const r = reservations.find((x) => x.id === route.params.reservationId);
  const [draft, setDraft] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);
  const replied = useRef(false);
  const insets = useSafeAreaInsets();
  // The tab bar overlays the screen, so the composer sits above it.
  const bottomSpace = useContext(BottomSpaceContext);

  useLayoutEffect(() => {
    if (r) navigation.setOptions({ title: r.guestName });
  }, [navigation, r]);

  const thread = messages.filter((m) => m.reservationId === r?.id);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [thread.length]);

  if (!r) return <EmptyState icon="chatbubbles-outline" title="Reservation not found" />;

  const viaSms = r.source === "phone";

  const send = (text: string) => {
    const body = text.trim();
    if (!body) return;
    sendMessage(r.id, body);
    setDraft("");
    if (!replied.current) {
      replied.current = true;
      setTimeout(() => sendMessage(r.id, GUEST_REPLY, "guest"), 1500);
    }
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-background"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={insets.top + 44}
    >
      <View className="flex-row items-center gap-3 px-5 py-3 border-b border-border bg-surface">
        <Avatar name={r.guestName} size={40} />
        <View className="flex-1">
          <Text className="font-bold">{r.guestName}</Text>
          <Text className="text-xs text-textMuted">
            {r.when} · party of {r.partySize}
            {r.table ? ` · ${r.table}` : ""}
          </Text>
        </View>
        <Badge label={viaSms ? "SMS" : "In-app"} icon={viaSms ? "call-outline" : "chatbubble-outline"} />
      </View>

      <ScrollView overScrollMode="never" ref={scroll} className="flex-1" contentContainerClassName="px-5 py-4 gap-2 flex-grow" keyboardShouldPersistTaps="handled">
        {thread.length === 0 ? (
          <View className="flex-1 justify-center">
            <EmptyState
              icon="chatbubbles-outline"
              title={`Message ${r.guestName}`}
              detail={viaSms ? `Sent as SMS to ${r.phone ?? "the number on file"}.` : "Arrives in their Sparkr app."}
            />
          </View>
        ) : (
          thread.map((m) => {
            const mine = m.from === "business";
            return (
              <View key={m.id} className={cn("max-w-[80%]", mine ? "self-end items-end" : "self-start items-start")}>
                <View className={cn("rounded-2xl px-3.5 py-2.5", mine ? "bg-primaryDeep rounded-br-md" : "bg-muted rounded-bl-md")}>
                  <Text className={cn("text-[15px]", mine ? "text-onPrimary" : "text-text")}>{m.text}</Text>
                </View>
                <Text className="text-[11px] text-textMuted mt-1 mx-1">{m.at}</Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <View className="border-t border-border bg-surface pt-2" style={{ paddingBottom: 12 + bottomSpace }}>
        <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-5 gap-2" keyboardShouldPersistTaps="handled">
          {QUICK_REPLIES.map((q) => (
            <Button key={q} variant="secondary" size="sm" onPress={() => send(q)}>
              <Text>{q}</Text>
            </Button>
          ))}
        </ScrollView>
        <View className="flex-row items-end gap-3 px-5">
          <Field
            className="flex-1"
            label={viaSms ? "Text message" : "Message"}
            hint={`Message ${r.guestName}`}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => send(draft)}
            returnKeyType="send"
          />
          <Button size="icon" className="rounded-full mb-1" disabled={!draft.trim()} onPress={() => send(draft)} accessibilityLabel="Send message">
            <Icon name="send" size={18} color={colors.onPrimary} />
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
