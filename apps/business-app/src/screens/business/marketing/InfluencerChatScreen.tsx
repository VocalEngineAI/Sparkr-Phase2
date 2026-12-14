import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import Field from "@sparkr/ui/components/Field";
import { Avatar, Button, EmptyState, Text } from "@sparkr/ui/components/kit";
import { useMarketing } from "../../../context/MarketingContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Chat with one hired influencer, in the same shape as the reservation guest chat and the
// influencer app's own Inbox: header strip (name + campaign), bubbles, quick replies and the
// underline field.

const QUICK_REPLIES = ["Thanks for the update!", "Looking forward to your visit", "Let us know if you need anything", "Post looks great!"];

export default function InfluencerChatScreen({ navigation, route }: MarketingScreenProps<"InfluencerChat">) {
  const { threads, sendMessage, markRead } = useMarketing();
  const t = threads.find((x) => x.id === route.params.threadId);
  const [draft, setDraft] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();

  useLayoutEffect(() => {
    if (t) navigation.setOptions({ title: t.name });
  }, [navigation, t?.name]);

  useEffect(() => {
    if (t?.unread) markRead(t.id);
    const id = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(id);
  }, [t?.messages.length]);

  if (!t) return <EmptyState icon="chatbubbles-outline" title="Chat not found" />;

  const send = (text: string) => {
    const body = text.trim();
    if (!body) return;
    sendMessage(t.id, body);
    setDraft("");
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={insets.top + 44}>
      <View className="flex-row items-center gap-3 px-5 py-3 border-b border-border bg-surface">
        <Avatar name={t.name} size={40} />
        <View className="flex-1">
          <Text className="font-bold">{t.name}</Text>
          <Text className="text-xs text-textMuted">
            {t.handle} · {t.campaignTitle}
          </Text>
        </View>
      </View>

      <ScrollView overScrollMode="never" ref={scroll} className="flex-1" contentContainerClassName="px-5 py-4 gap-2" keyboardShouldPersistTaps="handled">
        {t.messages.map((m) => {
          const mine = m.from === "me";
          return (
            <View key={m.id} className={cn("max-w-[80%]", mine ? "self-end items-end" : "self-start items-start")}>
              <View className={cn("rounded-2xl px-3.5 py-2.5", mine ? "bg-primaryDeep rounded-br-md" : "bg-surface rounded-bl-md")}>
                <Text className={cn("text-[15px]", mine ? "text-onPrimary" : "text-text")}>{m.text}</Text>
              </View>
              <Text className="text-[11px] text-textMuted mt-1 mx-1">{m.at}</Text>
            </View>
          );
        })}
      </ScrollView>

      <View className="border-t border-border bg-surface pt-2 pb-3">
        <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-5 gap-2" keyboardShouldPersistTaps="handled">
          {QUICK_REPLIES.map((q) => (
            <Button key={q} variant="secondary" size="sm" onPress={() => send(q)}>
              <Text>{q}</Text>
            </Button>
          ))}
        </ScrollView>
        <View className="flex-row items-end gap-3 px-5">
          <Field className="flex-1" label="Message" hint={`Message ${t.name}`} value={draft} onChangeText={setDraft} onSubmitEditing={() => send(draft)} returnKeyType="send" />
          <Button size="icon" className="rounded-full mb-1" disabled={!draft.trim()} onPress={() => send(draft)} accessibilityLabel="Send message">
            <Ionicons name="send" size={18} color={colors.onPrimary} />
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
