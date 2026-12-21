import React from "react";
import { Alert } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { BottomSpaceContext, Button, EmptyState, Screen, Text } from "@sparkr/ui/components/kit";
import { TabBar, useTabBarSpace, type TabSpec } from "@sparkr/ui/components/TabBar";
import { useAuth } from "../context/AuthContext";
import { InfluencerProvider, useInfluencer } from "../context/InfluencerContext";
import HomeScreen from "../screens/influencer/HomeScreen";
import DiscoverScreen from "../screens/influencer/DiscoverScreen";
import CampaignDetailScreen from "../screens/influencer/CampaignDetailScreen";
import CampaignsScreen from "../screens/influencer/CampaignsScreen";
import InboxScreen from "../screens/influencer/InboxScreen";
import ChatScreen from "../screens/influencer/ChatScreen";
import MoreScreen from "../screens/influencer/MoreScreen";
import WalletScreen from "../screens/influencer/WalletScreen";
import LinkedAccountsScreen from "../screens/influencer/LinkedAccountsScreen";
import CreatorProfileScreen from "../screens/influencer/CreatorProfileScreen";
import EventsScreen from "../screens/influencer/EventsScreen";
import EventDetailScreen from "../screens/influencer/EventDetailScreen";
import DisputesScreen from "../screens/influencer/DisputesScreen";
import TermsScreen from "../screens/influencer/TermsScreen";
import { stackOptions, tabScreenOptions } from "./BusinessTabNavigator";
import type {
  CampaignsStackParamList,
  DiscoverStackParamList,
  InboxStackParamList,
  InfluencerMoreStackParamList,
  InfluencerTabParamList,
} from "./influencerTypes";

// Influencer side: the same shell as the business side and the customer app (the floating tab
// bar with Home in the cradle, white native headers, hub screens with their own flat top). All
// tabs share InfluencerContext.

const hub = { headerShown: false } as const;

const Discover = createNativeStackNavigator<DiscoverStackParamList>();
function DiscoverStack() {
  return (
    <Discover.Navigator screenOptions={stackOptions}>
      <Discover.Screen name="DiscoverHub" component={DiscoverScreen} options={hub} />
      <Discover.Screen name="CampaignDetail" component={CampaignDetailScreen} options={{ title: "Campaign" }} />
    </Discover.Navigator>
  );
}

const Campaigns = createNativeStackNavigator<CampaignsStackParamList>();
function CampaignsStack() {
  return (
    <Campaigns.Navigator screenOptions={stackOptions}>
      <Campaigns.Screen name="CampaignsHub" component={CampaignsScreen} options={hub} />
      <Campaigns.Screen name="CampaignDetail" component={CampaignDetailScreen} options={{ title: "Campaign" }} />
    </Campaigns.Navigator>
  );
}

const Inbox = createNativeStackNavigator<InboxStackParamList>();
function InboxStack() {
  return (
    <Inbox.Navigator screenOptions={stackOptions}>
      <Inbox.Screen name="InboxHub" component={InboxScreen} options={hub} />
      <Inbox.Screen name="Chat" component={ChatScreen} options={{ title: "Chat" }} />
    </Inbox.Navigator>
  );
}

const More = createNativeStackNavigator<InfluencerMoreStackParamList>();
function MoreStack() {
  return (
    <More.Navigator screenOptions={stackOptions}>
      <More.Screen name="MoreHub" component={MoreScreen} options={hub} />
      <More.Screen name="Wallet" component={WalletScreen} options={{ title: "Wallet & Payouts" }} />
      <More.Screen name="LinkedAccounts" component={LinkedAccountsScreen} options={{ title: "Linked Accounts" }} />
      <More.Screen name="CreatorProfile" component={CreatorProfileScreen} options={{ title: "Creator Profile" }} />
      <More.Screen name="Events" component={EventsScreen} options={{ title: "Referrals & Events" }} />
      <More.Screen name="EventDetail" component={EventDetailScreen} options={{ title: "Event" }} />
      <More.Screen name="Disputes" component={DisputesScreen} options={{ title: "Disputes" }} />
      <More.Screen name="Terms" component={TermsScreen} options={{ title: "Terms & Conditions" }} />
    </More.Navigator>
  );
}

const ICONS: Record<keyof InfluencerTabParamList, TabSpec> = {
  Home: ["home", "home-outline", "Home"],
  Discover: ["compass", "compass-outline", "Discover"],
  Campaigns: ["megaphone", "megaphone-outline", "Campaigns"],
  Inbox: ["chatbubbles", "chatbubbles-outline", "Inbox"],
  More: ["grid", "grid-outline", "More"],
};

const Tab = createBottomTabNavigator<InfluencerTabParamList>();

const APPROVAL_COPY = {
  pending: { title: "Your profile is in review", detail: "Sparkr's admin checks every creator profile before it can be used. This usually takes a day or two." },
  rejected: { title: "Changes needed", detail: "Sparkr's admin asked for changes to your profile before you can continue. Check your email for details." },
} as const;

/** Feature 20: admin reviews and approves every creator profile before the app can be used —
 *  blocks the tabs until `profile.approval` is "approved". */
function InfluencerGate({ children }: { children: React.ReactNode }) {
  const { signOut } = useAuth();
  const { profile } = useInfluencer();
  if (profile.approval === "approved") return <>{children}</>;
  const copy = APPROVAL_COPY[profile.approval];
  return (
    <Screen title="Profile Status" hub>
      <EmptyState
        icon="hourglass-outline"
        title={copy.title}
        detail={copy.detail}
        action={
          <Button
            variant="outline"
            onPress={() => Alert.alert("Log out?", undefined, [{ text: "Cancel", style: "cancel" }, { text: "Log out", style: "destructive", onPress: signOut }])}
          >
            <Text>Log out</Text>
          </Button>
        }
      />
    </Screen>
  );
}

function InfluencerTabs() {
  const space = useTabBarSpace();
  return (
    <InfluencerGate>
      {/* The bar overlays the screens, so every page is told how much to leave at its end. */}
      <BottomSpaceContext.Provider value={space}>
        <Tab.Navigator initialRouteName="Home" tabBar={(props) => <TabBar {...props} tabs={ICONS} center="Home" />} screenOptions={tabScreenOptions}>
          {/* Bar order: Discover · Campaigns · Home (the centre button) · Inbox · More. */}
          <Tab.Screen name="Discover" component={DiscoverStack} />
          <Tab.Screen name="Campaigns" component={CampaignsStack} />
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Inbox" component={InboxStack} />
          <Tab.Screen name="More" component={MoreStack} />
        </Tab.Navigator>
      </BottomSpaceContext.Provider>
    </InfluencerGate>
  );
}

export default function InfluencerTabNavigator() {
  return (
    <InfluencerProvider>
      <InfluencerTabs />
    </InfluencerProvider>
  );
}
