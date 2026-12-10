import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { IconSet, type IconName } from "../components/business/icons";
import { InfluencerProvider } from "../context/InfluencerContext";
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
import { stackOptions, TabIcon, tabBarOptions } from "./BusinessTabNavigator";
import type {
  CampaignsStackParamList,
  DiscoverStackParamList,
  InboxStackParamList,
  InfluencerMoreStackParamList,
  InfluencerTabParamList,
} from "./influencerTypes";

// Influencer side: same shell as the business side (floating white tab bar, blue native
// headers, hub screens with their own band). All tabs share InfluencerContext. Icons are
// Lucide here (`IconSet`): outline at one stroke weight, the active tab marked by its tint
// pill and the brand blue rather than a filled glyph.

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
      <More.Screen name="Events" component={EventsScreen} options={{ title: "Event Promotions" }} />
      <More.Screen name="EventDetail" component={EventDetailScreen} options={{ title: "Event" }} />
      <More.Screen name="Disputes" component={DisputesScreen} options={{ title: "Disputes" }} />
      <More.Screen name="Terms" component={TermsScreen} options={{ title: "Terms & Conditions" }} />
    </More.Navigator>
  );
}

const ICONS: Record<keyof InfluencerTabParamList, [IconName, IconName]> = {
  Home: ["home", "home-outline"],
  Discover: ["compass", "compass-outline"],
  Campaigns: ["megaphone", "megaphone-outline"],
  Inbox: ["chatbubbles", "chatbubbles-outline"],
  More: ["grid", "grid-outline"],
};

const Tab = createBottomTabNavigator<InfluencerTabParamList>();

export default function InfluencerTabNavigator() {
  return (
    <IconSet value="lucide">
    <InfluencerProvider>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          ...tabBarOptions,
          tabBarIcon: ({ focused }) => {
            const [active, inactive] = ICONS[route.name];
            return <TabIcon icon={focused ? active : inactive} focused={focused} />;
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Discover" component={DiscoverStack} />
        <Tab.Screen name="Campaigns" component={CampaignsStack} />
        <Tab.Screen name="Inbox" component={InboxStack} />
        <Tab.Screen name="More" component={MoreStack} />
      </Tab.Navigator>
    </InfluencerProvider>
    </IconSet>
  );
}
