import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@sparkr/ui";
import Field from "@sparkr/ui/components/Field";
import { Avatar, BottomSpaceContext, Button, EmptyState, Icon, Text } from "@sparkr/ui/components/kit";
import { useMarketing } from "../../../context/MarketingContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Chat with one hired influencer, the same shape as the customer app's chat with a business:
// a strip on top (name + campaign), bubbles (ours brand blue, theirs a soft tint), quick
// replies and the underline field above the floating tab bar.

const QUICK_REPLIES = ["Thanks for the update!", "Looking forward to your visit", "Let us know if you need anything", "Post looks great!"];

export default function InfluencerChatScreen({ navigation, route }: MarketingScreenProps<"InfluencerChat">) {
  const { threads, sendMessage, markRead } = useMarketing();
  const t = threads.find((x) => x.id === route.params.threadId);
  const [draft, setDraft] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  // The tab bar overlays the screen, so the composer sits above it.
  const bottomSpace = useContext(BottomSpaceContext);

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
        <Avatar name={t.name} size={40} solid />
        <View className="flex-1">
          <Text className="font-bold">{t.name}</Text>
          <Text className="text-xs text-textMuted">
            {t.handle} · {t.campaignTitle}
          </Text>
        </View>
      </View>

      <ScrollView overScrollMode="never" ref={scroll} className="flex-1" contentContainerClassName="px-5 py-4 gap-2 flex-grow" keyboardShouldPersistTaps="handled">
        {t.messages.length ? (
          t.messages.map((m) => {
            const mine = m.from === "me";
            return (
              <View key={m.id} className={cn("max-w-[80%]", mine ? "self-end items-end" : "self-start items-start")}>
                <View className={cn("rounded-2xl px-3.5 py-2.5", mine ? "bg-primaryDeep rounded-br-md" : "bg-muted rounded-bl-md")}>
                  <Text className={cn("text-[15px]", mine ? "text-onPrimary" : "text-text")}>{m.text}</Text>
                </View>
                <Text className="text-[11px] text-textMuted mt-1 mx-1">{m.at}</Text>
              </View>
            );
          })
        ) : (
          <View className="flex-1 justify-center">
            <EmptyState icon="chatbubbles-outline" title={`Message ${t.name}`} detail="Ask about their visit, their post or anything else." />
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
          <Field className="flex-1" label="Message" hint={`Message ${t.name}`} value={draft} onChangeText={setDraft} onSubmitEditing={() => send(draft)} returnKeyType="send" />
          <Button size="icon" className="rounded-full mb-1" disabled={!draft.trim()} onPress={() => send(draft)} accessibilityLabel="Send message">
            <Icon name="send" size={18} color={colors.onPrimary} />
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
