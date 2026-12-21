import React, { useState } from "react";
import { View } from "react-native";
import type { CreatorThread } from "@sparkr/shared";
import { Avatar, Button, EmptyState, HubStats, Screen, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { SearchPill, stageMeta } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InboxScreenProps } from "../../navigation/influencerTypes";

// Inbox (Feature 22 messaging): one chat per campaign, opened once the business hires the
// influencer. Unread chats first, then the most recent, as flat rows with the business's
// avatar and an unread dot.

/** One chat as a flat row (the same shape as the customer Discover's Top visited rows). */
function ThreadRow({ thread, stage, onPress, last }: { thread: CreatorThread; stage?: string; onPress: () => void; last?: boolean }) {
  const lastMessage = thread.messages[thread.messages.length - 1];
  const unread = thread.unread > 0;
  return (
    <Button
      variant="ghost"
      className={cn("h-auto flex-row items-center justify-start gap-0 px-0 py-3 rounded-none active:bg-muted", !last && "border-b border-border")}
      android_ripple={{ color: "transparent" }}
      onPress={onPress}
      accessibilityLabel={`${thread.business}${unread ? `, ${thread.unread} unread` : ""}`}
    >
      <Avatar name={thread.business} size={48} />
      <View className="flex-1 ml-3">
        <View className="flex-row items-center justify-between gap-2">
          <Text className={cn("text-[15px] flex-1", unread ? "font-extrabold" : "font-semibold")} numberOfLines={1}>
            {thread.business}
          </Text>
          <Text className="text-[11px] text-textMuted">{lastMessage?.at.replace("Today · ", "") ?? ""}</Text>
        </View>
        <View className="flex-row items-center justify-between gap-2 mt-0.5">
          <Text className={cn("text-[13px] flex-1", unread ? "text-text font-semibold" : "text-textMuted")} numberOfLines={1}>
            {lastMessage?.from === "me" ? "You: " : ""}
            {lastMessage?.text ?? ""}
          </Text>
          {unread ? <View className="w-2.5 h-2.5 rounded-full bg-primaryDeep" /> : stage ? <Text className="text-[11px] text-textMuted">{stage}</Text> : null}
        </View>
      </View>
    </Button>
  );
}

export default function InboxScreen({ navigation }: InboxScreenProps<"InboxHub">) {
  const { threads, campaign } = useInfluencer();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const unread = threads.reduce((n, t) => n + t.unread, 0);
  const sorted = [...threads]
    .filter((t) => !q || t.business.toLowerCase().includes(q) || t.messages.some((m) => m.text.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0));
  const active = threads.filter((t) => campaign(t.campaignId)?.stage !== "completed").length;

  return (
    <Screen hub sticky overlap={false} title="Inbox">
      <HubStats
        items={[
          { label: "Unread", value: String(unread), icon: "mail-unread-outline", tone: "primary" },
          { label: "Chats", value: String(threads.length), icon: "chatbubbles-outline", tone: "accent" },
          { label: "Active campaigns", value: String(active), icon: "megaphone-outline", tone: "success" },
        ]}
      />

      <SearchPill value={query} onChangeText={setQuery} placeholder="Search chats" />

      {sorted.length ? (
        <View>
          {sorted.map((t, i) => {
            const c = campaign(t.campaignId);
            return (
              <ThreadRow
                key={t.campaignId}
                thread={t}
                stage={c?.stage ? stageMeta(c.stage).label : undefined}
                onPress={() => navigation.navigate("Chat", { campaignId: t.campaignId })}
                last={i === sorted.length - 1}
              />
            );
          })}
        </View>
      ) : q ? (
        <EmptyState icon="search-outline" title="No chats match" detail="Try a different search." />
      ) : (
        <EmptyState
          icon="chatbubbles-outline"
          title="No chats yet"
          detail="A chat opens with a business once they hire you."
          action={
            <Button onPress={() => navigation.navigate("Discover", { screen: "DiscoverHub" })}>
              <Text>Find campaigns</Text>
            </Button>
          }
        />
      )}
    </Screen>
  );
}
