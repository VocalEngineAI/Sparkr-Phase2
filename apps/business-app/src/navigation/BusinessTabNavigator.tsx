import React from "react";
import { View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { Icon } from "@sparkr/ui/components/icons";
import { colors, shadows } from "@sparkr/ui";
import type {
  BookingsStackParamList,
  BusinessTabParamList,
  CustomersStackParamList,
  MarketingStackParamList,
  MoreStackParamList,
} from "./businessTypes";
import { modalTransition, pushTransition, tabTransition } from "./transitions";

import HomeScreen from "../screens/business/HomeScreen";

import MarketingHubScreen from "../screens/business/marketing/MarketingHubScreen";
import CampaignsScreen from "../screens/business/marketing/CampaignsScreen";
import AnalyticsScreen from "../screens/business/marketing/AnalyticsScreen";
import GoogleScreen from "../screens/business/marketing/GoogleScreen";
import SocialScreen from "../screens/business/marketing/SocialScreen";
import MessagingScreen from "../screens/business/marketing/MessagingScreen";
import VouchersScreen from "../screens/business/marketing/VouchersScreen";
import DealsScreen from "../screens/business/marketing/DealsScreen";
import PostsScreen from "../screens/business/marketing/PostsScreen";
import InfluencerInboxScreen from "../screens/business/marketing/InfluencerInboxScreen";
import InfluencerChatScreen from "../screens/business/marketing/InfluencerChatScreen";

import CustomersHubScreen from "../screens/business/customers/CustomersHubScreen";
import CustomerDatabaseScreen from "../screens/business/customers/CustomerDatabaseScreen";
import CustomerDetailScreen from "../screens/business/customers/CustomerDetailScreen";
import ImportCustomersScreen from "../screens/business/customers/ImportCustomersScreen";
import MembershipCardsScreen from "../screens/business/customers/MembershipCardsScreen";
import MemberPromotionsScreen from "../screens/business/marketing/MemberPromotionsScreen";
import CoinsScreen from "../screens/business/customers/CoinsScreen";
import CoinSettingsScreen from "../screens/business/customers/CoinSettingsScreen";
import CoinScannerScreen from "../screens/business/customers/CoinScannerScreen";
import SegmentsScreen from "../screens/business/customers/SegmentsScreen";
import SegmentDetailScreen from "../screens/business/customers/SegmentDetailScreen";

import BookingsHubScreen from "../screens/business/bookings/BookingsHubScreen";
import ReservationsScreen from "../screens/business/bookings/ReservationsScreen";
import ReservationSettingsScreen from "../screens/business/bookings/ReservationSettingsScreen";
import EventsScreen from "../screens/business/bookings/EventsScreen";
import EventDetailScreen from "../screens/business/bookings/EventDetailScreen";
import EventGuestsScreen from "../screens/business/bookings/EventGuestsScreen";
import TicketScannerScreen from "../screens/business/bookings/TicketScannerScreen";
import ReservationChatScreen from "../screens/business/bookings/ReservationChatScreen";
import { BookingsProvider } from "../context/BookingsContext";
import { CustomersProvider } from "../context/CustomersContext";
import { MarketingProvider } from "../context/MarketingContext";
import { MemberPromotionsProvider } from "../context/MemberPromotionsContext";
import { WalletProvider } from "../context/WalletContext";

import MoreHubScreen from "../screens/business/more/MoreHubScreen";
import WalletScreen from "../screens/business/more/WalletScreen";
import OneTabScreen from "../screens/business/more/OneTabScreen";
import BusinessProfileScreen from "../screens/business/more/BusinessProfileScreen";
import SettingsScreen from "../screens/business/more/SettingsScreen";
import HelpScreen from "../screens/business/more/HelpScreen";
import TermsScreen from "../screens/business/more/TermsScreen";

export type { BusinessTabParamList } from "./businessTypes";

// Feature screens sit under a blue native header with white type; the kit's `Screen` draws
// the band's rounded tail beneath it so header and page read as one shape. Hub screens hide
// the header and draw their own big-title band.
export const stackOptions: NativeStackNavigationOptions = {
  headerShadowVisible: false,
  headerTintColor: colors.onPrimary,
  headerTitleStyle: { fontFamily: "DMSans_700Bold", fontSize: 17, color: colors.onPrimary },
  headerBackButtonDisplayMode: "minimal",
  headerStyle: { backgroundColor: colors.primaryDeep },
  contentStyle: { backgroundColor: colors.background },
  ...pushTransition,
};
const hub = { headerShown: false } as const;
const scanner: NativeStackNavigationOptions = { headerShown: false, ...modalTransition };

const Marketing = createNativeStackNavigator<MarketingStackParamList>();
function MarketingStack() {
  return (
    <MarketingProvider>
      <Marketing.Navigator screenOptions={stackOptions}>
        <Marketing.Screen name="MarketingHub" component={MarketingHubScreen} options={hub} />
        <Marketing.Screen name="Campaigns" component={CampaignsScreen} options={{ title: "Influencer Campaigns" }} />
        <Marketing.Screen name="Analytics" component={AnalyticsScreen} options={{ title: "Analytics & ROI" }} />
        <Marketing.Screen name="Google" component={GoogleScreen} options={{ title: "Google Management" }} />
        <Marketing.Screen name="Social" component={SocialScreen} options={{ title: "Social Media" }} />
        <Marketing.Screen name="Messaging" component={MessagingScreen} options={{ title: "Promotional Messages & Segments" }} />
        <Marketing.Screen name="Vouchers" component={VouchersScreen} options={{ title: "Vouchers & Gift Cards" }} />
        <Marketing.Screen name="Deals" component={DealsScreen} options={{ title: "Happy Hours & Deals" }} />
        <Marketing.Screen name="MemberPromotions" component={MemberPromotionsScreen} options={{ title: "Member Promotions" }} />
        <Marketing.Screen name="Posts" component={PostsScreen} options={{ title: "Business Posts" }} />
        <Marketing.Screen name="InfluencerInbox" component={InfluencerInboxScreen} options={{ title: "Influencer Inbox" }} />
        <Marketing.Screen name="InfluencerChat" component={InfluencerChatScreen} options={{ title: "Chat" }} />
      </Marketing.Navigator>
    </MarketingProvider>
  );
}

const Customers = createNativeStackNavigator<CustomersStackParamList>();
function CustomersStack() {
  return (
    <Customers.Navigator screenOptions={stackOptions}>
      <Customers.Screen name="CustomersHub" component={CustomersHubScreen} options={hub} />
      <Customers.Screen name="CustomerDatabase" component={CustomerDatabaseScreen} options={{ title: "Customer Data" }} />
      <Customers.Screen name="CustomerDetail" component={CustomerDetailScreen} options={{ title: "Member" }} />
      <Customers.Screen name="ImportCustomers" component={ImportCustomersScreen} options={{ title: "Import Customers" }} />
      <Customers.Screen name="MembershipCards" component={MembershipCardsScreen} options={{ title: "Member Card" }} />
      <Customers.Screen name="Coins" component={CoinsScreen} options={{ title: "Coins & Rewards" }} />
      <Customers.Screen name="CoinSettings" component={CoinSettingsScreen} options={{ title: "Coin Settings" }} />
      <Customers.Screen name="CoinScanner" component={CoinScannerScreen} options={scanner} />
      <Customers.Screen name="Segments" component={SegmentsScreen} options={{ title: "Segments" }} />
      <Customers.Screen name="SegmentDetail" component={SegmentDetailScreen} options={{ title: "Segment" }} />
    </Customers.Navigator>
  );
}

const Bookings = createNativeStackNavigator<BookingsStackParamList>();
function BookingsStack() {
  return (
    <BookingsProvider>
      <Bookings.Navigator screenOptions={stackOptions}>
        <Bookings.Screen name="BookingsHub" component={BookingsHubScreen} options={hub} />
        <Bookings.Screen name="Reservations" component={ReservationsScreen} options={{ title: "Reservations & Waitlist" }} />
        <Bookings.Screen name="ReservationChat" component={ReservationChatScreen} options={{ title: "Message guest" }} />
        <Bookings.Screen name="ReservationSettings" component={ReservationSettingsScreen} options={{ title: "Booking Settings" }} />
        <Bookings.Screen name="Events" component={EventsScreen} options={{ title: "Events & Tickets" }} />
        <Bookings.Screen name="EventDetail" component={EventDetailScreen} options={{ title: "Event" }} />
        <Bookings.Screen name="EventGuests" component={EventGuestsScreen} options={{ title: "Guest list" }} />
        <Bookings.Screen name="TicketScanner" component={TicketScannerScreen} options={scanner} />
      </Bookings.Navigator>
    </BookingsProvider>
  );
}

const More = createNativeStackNavigator<MoreStackParamList>();
function MoreStack() {
  return (
    <More.Navigator screenOptions={stackOptions}>
      <More.Screen name="MoreHub" component={MoreHubScreen} options={hub} />
      <More.Screen name="Wallet" component={WalletScreen} options={{ title: "Wallet" }} />
      <More.Screen name="OneTab" component={OneTabScreen} options={{ title: "One-Tab Landing Page" }} />
      <More.Screen name="BusinessProfile" component={BusinessProfileScreen} options={{ title: "Business Profile" }} />
      <More.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
      <More.Screen name="Help" component={HelpScreen} options={{ title: "Help & Support" }} />
      <More.Screen name="Terms" component={TermsScreen} options={{ title: "Terms & Conditions" }} />
    </More.Navigator>
  );
}

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Filled glyph for the active tab, outline for the rest.
const TAB_ICONS: Record<keyof BusinessTabParamList, [IconName, IconName]> = {
  Home: ["home", "home-outline"],
  Marketing: ["megaphone", "megaphone-outline"],
  Customers: ["people", "people-outline"],
  Bookings: ["calendar", "calendar-outline"],
  More: ["grid", "grid-outline"],
};

/** Icon-only tab item: the active one sits in a light-blue pill, like the sample's bottom bar. */
export function TabIcon({ icon, focused }: { icon: IconName; focused: boolean }) {
  return (
    <View
      style={{
        width: 48,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? colors.primaryTint : "transparent",
      }}
    >
      <Icon name={icon} size={22} color={focused ? colors.primaryDeep : colors.textMuted} />
    </View>
  );
}

/** Shared bottom-bar styling for both role navigators: white, rounded top, floating on a shadow. */
export const tabBarOptions = {
  headerShown: false,
  tabBarShowLabel: false,
  tabBarActiveTintColor: colors.primaryDeep,
  tabBarInactiveTintColor: colors.textMuted,
  // No explicit height: the navigator adds the home-indicator inset to its default height,
  // and a fixed height would replace that.
  tabBarStyle: {
    backgroundColor: colors.surface,
    borderTopWidth: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    ...shadows.bar,
  },
  tabBarItemStyle: { paddingVertical: 4 },
  sceneStyle: { backgroundColor: colors.background },
  ...tabTransition,
} as const;

const Tab = createBottomTabNavigator<BusinessTabParamList>();

export default function BusinessTabNavigator() {
  return (
    // Stores that more than one tab reads wrap the whole navigator: the wallet (Home shows the
    // balance, Marketing spends from it), the customers (Member Promotions shows how many
    // members see an offer) and the member offers (the Marketing hub counts what's live).
    <WalletProvider>
      <CustomersProvider>
      <MemberPromotionsProvider>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          ...tabBarOptions,
          tabBarIcon: ({ focused }) => {
            const [active, inactive] = TAB_ICONS[route.name];
            return <TabIcon icon={focused ? active : inactive} focused={focused} />;
          },
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Marketing" component={MarketingStack} />
        <Tab.Screen name="Customers" component={CustomersStack} />
        <Tab.Screen name="Bookings" component={BookingsStack} />
        <Tab.Screen name="More" component={MoreStack} />
      </Tab.Navigator>
      </MemberPromotionsProvider>
      </CustomersProvider>
    </WalletProvider>
  );
}
