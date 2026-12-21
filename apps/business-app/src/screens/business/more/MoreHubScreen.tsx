import React from "react";
import { Alert, View } from "react-native";
import { mockBusiness, mockOneTab } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Photo } from "@sparkr/ui/components/Photo";
import { Avatar, Badge, Button, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useAuth } from "../../../context/AuthContext";
import { useWallet } from "../../../context/WalletContext";
import type { MoreScreenProps } from "../../../navigation/businessTypes";

// More, laid out like the customer app's Me: the business as the pinned top row (its logo,
// name and owner; the whole row opens Business Profile), then one plain list of what's
// managed here. Wallet, profile, One-Tab, settings and help; Log out last.

const LOGO = 52;

export default function MoreHubScreen({ navigation }: MoreScreenProps<"MoreHub">) {
  const { signOut } = useAuth();
  const { balance } = useWallet();
  const live = mockOneTab.status === "live";

  const logout = () =>
    Alert.alert("Log out?", `You'll need to log in again to manage ${mockBusiness.name}.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: signOut },
    ]);

  // The business as the page's pinned header, in place of a "More" title. The whole row is the
  // button into the profile customers see.
  const header = (
    <Button
      variant="ghost"
      className="h-auto px-0 py-1 flex-row items-center justify-start gap-3 active:bg-transparent active:opacity-80"
      onPress={() => navigation.navigate("BusinessProfile")}
      accessibilityLabel={`${mockBusiness.name}, business profile`}
    >
      {mockBusiness.logo ? (
        <Photo uri={mockBusiness.logo} icon="storefront-outline" style={{ width: LOGO, height: LOGO, borderRadius: LOGO / 2 }} />
      ) : (
        <Avatar name={mockBusiness.name} size={LOGO} solid />
      )}
      <View className="flex-1">
        <Text className="text-xl font-bold" numberOfLines={1}>
          {mockBusiness.name}
        </Text>
        <Text className="text-[13px] text-textMuted" numberOfLines={1}>
          {mockBusiness.ownerName} · Owner
        </Text>
      </View>
      <Icon name="chevron-forward" size={20} color={colors.textMuted} />
    </Button>
  );

  return (
    <Screen hub sticky overlap={false} bandContent={header}>
      {/* Plain outline glyphs, no tiles; colour only on the One-Tab status badge. */}
      <Section title="Manage" tight>
        <ListRow icon="wallet-outline" title="Business Wallet" right={<Text className="text-[15px] font-bold">{money(balance, true)}</Text>} onPress={() => navigation.navigate("Wallet")} />
        <ListRow icon="storefront-outline" title="Business Profile" onPress={() => navigation.navigate("BusinessProfile")} />
        <ListRow
          icon="phone-portrait-outline"
          title="One-Tab Landing Page"
          right={<Badge label={live ? "Live" : "Setup"} tone={live ? "success" : "neutral"} />}
          onPress={() => navigation.navigate("OneTab")}
        />
        <ListRow icon="settings-outline" title="Settings" onPress={() => navigation.navigate("Settings")} />
        <ListRow icon="help-buoy-outline" title="Help & Support" onPress={() => navigation.navigate("Help")} />
        <ListRow icon="log-out-outline" title="Log out" destructive chevron={false} onPress={logout} last />
      </Section>
    </Screen>
  );
}
