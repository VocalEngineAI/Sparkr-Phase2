import React from "react";
import { View } from "react-native";
import { Avatar, Button, EmptyState, HubStats, ListCard, ListRow, Screen, Text, tileTone } from "../../components/business/kit";
import { stageMeta } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InboxScreenProps } from "../../navigation/influencerTypes";

// Inbox (Feature 22 messaging): one chat per campaign, opened once the business hires the
// influencer. Unread chats first, then the most recent.

export default function InboxScreen({ navigation }: InboxScreenProps<"InboxHub">) {
  const { threads, campaign } = useInfluencer();
  const unread = threads.reduce((n, t) => n + t.unread, 0);
  const sorted = [...threads].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0));
  const active = threads.filter((t) => campaign(t.campaignId)?.stage !== "completed").length;

  return (
    <Screen
      hub
      title="Inbox"
      subtitle={unread ? `${unread} unread ${unread === 1 ? "message" : "messages"}` : "You're all caught up"}
      hero={
        <HubStats
          items={[
            { label: "Unread", value: String(unread), icon: "mail-unread-outline", tone: "primary" },
            { label: "Chats", value: String(threads.length), icon: "chatbubbles-outline", tone: "accent" },
            { label: "Active campaigns", value: String(active), icon: "megaphone-outline", tone: "success" },
          ]}
        />
      }
    >
      {sorted.length ? (
        <ListCard>
          {sorted.map((t, i) => {
            const c = campaign(t.campaignId);
            const last = t.messages[t.messages.length - 1];
            return (
              <ListRow
                key={t.campaignId}
                tile={<Avatar name={t.business} size={46} tone={tileTone(i)} />}
                title={t.business}
                subtitle={`${last?.from === "me" ? "You: " : ""}${last?.text ?? ""}`}
                right={
                  <View className="items-end gap-1.5">
                    <Text className="text-[11px] text-textMuted">{last?.at.replace("Today · ", "") ?? ""}</Text>
                    {t.unread ? (
                      <View className="min-w-[20px] h-5 px-1.5 rounded-full bg-primaryDeep items-center justify-center">
                        <Text className="text-[11px] font-bold text-white">{t.unread}</Text>
                      </View>
                    ) : c?.stage ? (
                      <Text className="text-[11px] text-textMuted">{stageMeta(c.stage).label}</Text>
                    ) : null}
                  </View>
                }
                chevron={false}
                onPress={() => navigation.navigate("Chat", { campaignId: t.campaignId })}
                last={i === sorted.length - 1}
              />
            );
          })}
        </ListCard>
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
