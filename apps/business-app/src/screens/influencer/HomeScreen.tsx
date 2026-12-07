import React from "react";
import { View } from "react-native";
import { Avatar, Badge, Card, IconTile, ListCard, money, Screen, Section, Text } from "../../components/business/kit";

// Mocked data — replace with real queries once the backend exists.
const mockInfluencer = { name: "Sam Rivera", handle: "@sushiwithsam" };
const mockBalance = 128.0;
const mockPending = 60.0;
const mockActions = ["Post due in 3 days — Fall Tasting Menu visit"];
const mockCampaigns = [
  { id: "1", title: "Fall Tasting Menu", business: "Bistro 22", status: "Scheduled", tone: "primary" as const },
  { id: "2", title: "Secret Menu Launch", business: "Noodle House", status: "Posted", tone: "success" as const },
];

export default function InfluencerHomeScreen() {
  return (
    <Screen
      jumpLinks={[{ key: "actions", label: "Action required", icon: "alert-circle-outline" }, { key: "campaigns", label: "My campaigns", icon: "megaphone-outline" }]}
      hub
      eyebrow="Welcome back,"
      title={mockInfluencer.name.split(" ")[0]}
      headerRight={<Avatar name={mockInfluencer.name} size={48} tone="accent" ring />}
      hero={
        <Card className="flex-row items-center">
          <View className="flex-1">
            <Text className="text-xs text-textMuted">Available balance</Text>
            <Text className="text-[28px] leading-9 font-extrabold mt-0.5">{money(mockBalance, true)}</Text>
            <Text className="text-xs text-textMuted mt-0.5">{mockInfluencer.handle}</Text>
          </View>
          <View className="items-end">
            <Text className="text-lg font-extrabold text-peach">{money(mockPending, true)}</Text>
            <Text className="text-[11px] text-textMuted">pending</Text>
          </View>
        </Card>
      }
    >
      <Section id="actions" title="Action required" count={mockActions.length}>
        <View className="gap-3">
          {mockActions.map((a) => (
            <Card key={a} className="flex-row items-center">
              <IconTile icon="time" tone="warning" />
              <Text className="text-sm flex-1 ml-3 leading-5">{a}</Text>
            </Card>
          ))}
        </View>
      </Section>

      <Section id="campaigns" title="My campaigns">
        <ListCard>
          {mockCampaigns.map((c, i) => (
            <View key={c.id} className={`flex-row items-center py-3.5 ${i < mockCampaigns.length - 1 ? "border-b border-border" : ""}`}>
              <IconTile icon="restaurant" tone={c.tone} />
              <View className="flex-1 ml-3">
                <Text className="font-semibold">{c.title}</Text>
                <Text className="text-[13px] text-textMuted">{c.business}</Text>
              </View>
              <Badge label={c.status} tone={c.tone} />
            </View>
          ))}
        </ListCard>
      </Section>
    </Screen>
  );
}
