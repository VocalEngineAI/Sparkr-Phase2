import React, { useState } from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { Avatar, Card, EmptyState, Icon, ListCard, ListRow, Screen, StatGrid, Text, tileTone } from "@sparkr/ui/components/kit";
import { Input } from "@sparkr/ui/components/ui/input";
import { useMarketing } from "../../../context/MarketingContext";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Message influencers you've hired, one thread per hire — the business-side counterpart to
// the influencer app's own Inbox. Threads live in MarketingContext so this list and the chat
// screen read and update the same state.

export default function InfluencerInboxScreen({ navigation }: MarketingScreenProps<"InfluencerInbox">) {
  const { threads } = useMarketing();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const unread = threads.reduce((n, t) => n + t.unread, 0);
  const sorted = [...threads]
    .filter((t) => !q || t.name.toLowerCase().includes(q) || t.handle.toLowerCase().includes(q) || t.campaignTitle.toLowerCase().includes(q))
    .sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0));

  return (
    <Screen overlap>
      <StatGrid
        items={[
          { label: "Unread", value: String(unread), tone: unread ? "warning" : "neutral" },
          { label: "Threads", value: String(threads.length) },
        ]}
      />

      <Card className="flex-row items-center gap-3 p-3">
        <View className="flex-1">
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder="Search influencers"
            className="pl-11 bg-muted border-transparent rounded-full"
            autoCorrect={false}
            returnKeyType="search"
          />
          <View className="absolute left-4 top-0 bottom-0 justify-center" pointerEvents="none">
            <Icon name="search" size={18} color={colors.textMuted} />
          </View>
        </View>
      </Card>

      {sorted.length ? (
        <ListCard>
          {sorted.map((t, i) => {
            const last = t.messages[t.messages.length - 1];
            return (
              <ListRow
                key={t.id}
                tile={<Avatar name={t.name} size={46} tone={tileTone(i)} />}
                title={t.name}
                subtitle={`${last?.from === "me" ? "You: " : ""}${last?.text ?? ""}`}
                right={
                  <View className="items-end gap-1.5">
                    <Text className="text-[11px] text-textMuted">{last?.at.replace("Today · ", "") ?? ""}</Text>
                    {t.unread ? (
                      <View className="min-w-[20px] h-5 px-1.5 rounded-full bg-primaryDeep items-center justify-center">
                        <Text className="text-[11px] font-bold text-white">{t.unread}</Text>
                      </View>
                    ) : (
                      <Text className="text-[11px] text-textMuted" numberOfLines={1}>
                        {t.campaignTitle}
                      </Text>
                    )}
                  </View>
                }
                chevron={false}
                onPress={() => navigation.navigate("InfluencerChat", { threadId: t.id })}
                last={i === sorted.length - 1}
              />
            );
          })}
        </ListCard>
      ) : q ? (
        <EmptyState icon="search-outline" title="No chats match" detail="Try a different search." />
      ) : (
        <EmptyState icon="chatbubbles-outline" title="No chats yet" detail="A chat opens here once you hire an influencer." />
      )}
    </Screen>
  );
}
