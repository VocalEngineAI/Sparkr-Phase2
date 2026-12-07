import React from "react";
import { Alert, View } from "react-native";
import { mockBusiness, mockOneTab } from "@sparkr/shared";
import { useAuth } from "../../../context/AuthContext";
import { Avatar, Badge, Card, ListCard, ListRow, Screen, Text } from "../../../components/business/kit";
import type { MoreScreenProps } from "../../../navigation/businessTypes";

// Account-level and remaining business-management features.

export default function MoreHubScreen({ navigation }: MoreScreenProps<"MoreHub">) {
  const { signOut } = useAuth();

  const logout = () =>
    Alert.alert("Log out?", "You'll need to log in again to manage Tang Sushie.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: signOut },
    ]);

  return (
    <Screen
      hub
      title="More"
      subtitle="Profile, wallet and settings"
      hero={
        <Card className="flex-row items-center">
          <Avatar name={mockBusiness.name} size={56} />
          <View className="flex-1 ml-3">
            <Text className="text-lg font-bold">{mockBusiness.name}</Text>
            <Text className="text-[13px] text-textMuted">{mockBusiness.ownerName} · Owner</Text>
          </View>
          <Badge label={mockOneTab.status === "live" ? "One-Tab live" : "Setup"} tone={mockOneTab.status === "live" ? "success" : "neutral"} />
        </Card>
      }
    >
      {/* Priority order: money first, then the profile customers see and its One-Tab page, settings, help. */}
      <ListCard>
        <ListRow
          icon="wallet"
          iconTone="primary"
          title="Business Wallet"
          subtitle="Top-ups, payments and statements"
          onPress={() => navigation.navigate("Wallet")}
        />
        <ListRow
          icon="storefront"
          iconTone="warning"
          title="Business Profile"
          subtitle="Info, photos, menu, hours and locations"
          onPress={() => navigation.navigate("BusinessProfile")}
        />
        <ListRow
          icon="phone-portrait"
          iconTone="accent"
          title="One-Tab Landing Page"
          subtitle={mockOneTab.status === "live" ? "Live · NFC tags active" : "Set up your landing page"}
          onPress={() => navigation.navigate("OneTab")}
        />
        <ListRow
          icon="settings"
          iconTone="success"
          title="Settings"
          subtitle="Account, notifications, language and integrations"
          onPress={() => navigation.navigate("Settings")}
        />
        <ListRow
          icon="help-buoy"
          iconTone="primary"
          title="Help & Support"
          subtitle="User guide, FAQs, disputes and contact"
          onPress={() => navigation.navigate("Help")}
          last
        />
      </ListCard>

      <ListCard>
        <ListRow icon="log-out" title="Log out" destructive chevron={false} onPress={logout} last />
      </ListCard>
    </Screen>
  );
}
