import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@sparkr/ui";
import Field from "@sparkr/ui/components/Field";
import { BottomSpaceContext, Button, EmptyState, Icon, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { PlaceMark } from "../../components/PlaceCards";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// Chat with a business, opened from its profile (the Chat tile, or the Reservations tab): the
// business strip on top (tap for its profile), bubbles, quick replies and the underline field,
// the same shape as the influencer side's campaign chat. Replies are mocked until the backend.

const QUICK_REPLIES = ["Do you have a table tonight?", "Can I change my booking?", "Is there parking nearby?", "Do you cater for allergies?", "Thank you!"];

export default function ChatScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"Chat">();
  const { placeOf, chatWith, sendChat } = useCustomer();
  const place = placeOf(placeId);
  const messages = chatWith(placeId);
  const [draft, setDraft] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  // The tab bar overlays the screen, so the composer sits above it.
  const bottomSpace = useContext(BottomSpaceContext);

  useLayoutEffect(() => nav.setOptions({ title: place.name }), [nav, place.name]);
  useEffect(() => {
    const id = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(id);
  }, [messages.length]);

  const send = (text: string) => {
    const body = text.trim();
    if (!body) return;
    sendChat(placeId, body);
    setDraft("");
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={insets.top + 44}>
      <Button
        variant="ghost"
        className="h-auto flex-row items-center justify-start gap-3 px-5 py-3 rounded-none border-b border-border bg-surface active:bg-surface active:opacity-80"
        onPress={() => nav.goBack()}
        accessibilityLabel={`Back to ${place.name}`}
      >
        <PlaceMark place={place} size={40} />
        <View className="flex-1">
          <Text className="font-bold">{place.name}</Text>
          <Text className="text-xs text-textMuted">
            {place.neighborhood} · Usually replies within an hour
          </Text>
        </View>
        <Icon name="chevron-forward" size={16} color={colors.textMuted} />
      </Button>

      <ScrollView overScrollMode="never" ref={scroll} className="flex-1" contentContainerClassName="px-5 py-4 gap-2 flex-grow" keyboardShouldPersistTaps="handled">
        {messages.length ? (
          messages.map((m) => {
            const mine = m.from === "me";
            return (
              <View key={m.id} className={cn("max-w-[80%]", mine ? "self-end items-end" : "self-start items-start")}>
                <View className={cn("rounded-2xl px-3.5 py-2.5", mine ? "bg-primaryDeep rounded-br-md" : "bg-surface rounded-bl-md")}>
                  <Text className={cn("text-[15px]", mine ? "text-onPrimary" : "text-text")}>{m.text}</Text>
                </View>
                <Text className="text-[11px] text-textMuted mt-1 mx-1">{m.at}</Text>
              </View>
            );
          })
        ) : (
          <View className="flex-1 justify-center">
            <EmptyState icon="chatbubbles-outline" title={`Message ${place.name}`} detail="Ask about a booking, the menu or anything else." />
          </View>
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
          <Field className="flex-1" label="Message" hint={`Message ${place.name}`} value={draft} onChangeText={setDraft} onSubmitEditing={() => send(draft)} returnKeyType="send" />
          <Button size="icon" className="rounded-full mb-1" disabled={!draft.trim()} onPress={() => send(draft)} accessibilityLabel="Send message">
            <Icon name="send" size={18} color={colors.onPrimary} />
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
