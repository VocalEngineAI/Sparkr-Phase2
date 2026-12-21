import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "@sparkr/ui/components/icons";
import { colors } from "@sparkr/ui";
import Field from "@sparkr/ui/components/Field";
import { Avatar, BottomSpaceContext, Button, EmptyState, Text } from "@sparkr/ui/components/kit";
import { useInfluencer } from "../../context/InfluencerContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { InboxScreenProps } from "../../navigation/influencerTypes";

// Chat with a business about one campaign (Feature 22), in the same shape as the customer
// app's chat with a business: campaign strip on top (tap for the campaign), bubbles (ours
// brand blue, theirs the soft tint), quick replies and the underline field. Only opens after
// the business hires the influencer.

const QUICK_REPLIES = ["On my way!", "Running about 10 minutes late", "My post is live!", "Could we move my visit?", "Thank you!"];

export default function ChatScreen({ navigation, route }: InboxScreenProps<"Chat">) {
  const { threads, campaign, sendMessage, markRead } = useInfluencer();
  const t = threads.find((x) => x.campaignId === route.params.campaignId);
  const c = campaign(route.params.campaignId);
  const [draft, setDraft] = useState("");
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  // The tab bar overlays the screen, so the composer sits above it.
  const bottomSpace = useContext(BottomSpaceContext);

  useLayoutEffect(() => {
    if (t) navigation.setOptions({ title: t.business });
  }, [navigation, t?.business]);

  useEffect(() => {
    if (t?.unread) markRead(t.campaignId);
    const id = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(id);
  }, [t?.messages.length]);

  if (!t) return <EmptyState icon="chatbubbles-outline" title="Chat not found" />;

  const send = (text: string) => {
    const body = text.trim();
    if (!body) return;
    sendMessage(t.campaignId, body);
    setDraft("");
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={insets.top + 44}>
      <Button
        variant="ghost"
        className="h-auto flex-row items-center justify-start gap-3 px-5 py-3 rounded-none border-b border-border bg-surface active:bg-surface active:opacity-80"
        onPress={() => navigation.navigate("Campaigns", { screen: "CampaignDetail", params: { campaignId: t.campaignId }, initial: false })}
        accessibilityLabel={`Open campaign ${c?.title ?? ""}`}
      >
        <Avatar name={t.business} size={40} />
        <View className="flex-1">
          <Text className="font-bold">{c?.title ?? t.business}</Text>
          <Text className="text-xs text-textMuted">
            {t.contact} · {t.business}
          </Text>
        </View>
        <Icon name="chevron-forward" size={16} color={colors.textMuted} />
      </Button>

      <ScrollView overScrollMode="never" ref={scroll} className="flex-1" contentContainerClassName="px-5 py-4 gap-2 flex-grow" keyboardShouldPersistTaps="handled">
        {t.messages.map((m) => {
          const mine = m.from === "me";
          return (
            <View key={m.id} className={cn("max-w-[80%]", mine ? "self-end items-end" : "self-start items-start")}>
              <View className={cn("rounded-2xl px-3.5 py-2.5", mine ? "bg-primaryDeep rounded-br-md" : "bg-muted rounded-bl-md")}>
                <Text className={cn("text-[15px]", mine ? "text-onPrimary" : "text-text")}>{m.text}</Text>
              </View>
              <Text className="text-[11px] text-textMuted mt-1 mx-1">{m.at}</Text>
            </View>
          );
        })}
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
          <Field className="flex-1" label="Message" hint={`Message ${t.business}`} value={draft} onChangeText={setDraft} onSubmitEditing={() => send(draft)} returnKeyType="send" />
          <Button size="icon" className="rounded-full mb-1" disabled={!draft.trim()} onPress={() => send(draft)} accessibilityLabel="Send message">
            <Icon name="send" size={18} color={colors.onPrimary} />
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
