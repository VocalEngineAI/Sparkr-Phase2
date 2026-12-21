import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { colors } from "@sparkr/ui";
import { BottomSpaceContext } from "@sparkr/ui/components/kit";
import { TabBar, useTabBarSpace, type TabSpec } from "@sparkr/ui/components/TabBar";
import { CustomerProvider } from "../context/CustomerContext";
import { CardPopupProvider } from "../components/CardPopup";
import { pushTransition, tabTransition } from "./transitions";
import type { AppStackParamList, DetailParamList, TabParamList } from "./types";
import DiscoverScreen from "../screens/discover/DiscoverScreen";
import SearchScreen from "../screens/discover/SearchScreen";
import DealsScreen from "../screens/discover/DealsScreen";
import GiftCardsScreen from "../screens/discover/GiftCardsScreen";
import StoresScreen from "../screens/discover/StoresScreen";
import LeaderboardScreen from "../screens/discover/LeaderboardScreen";
import NotificationsScreen from "../screens/discover/NotificationsScreen";
import PlaceScreen from "../screens/place/PlaceScreen";
import MemoriesScreen from "../screens/place/MemoriesScreen";
import ChatScreen from "../screens/place/ChatScreen";
import MapScreen from "../screens/map/MapScreen";
import ReelsScreen from "../screens/reels/ReelsScreen";
import EventsScreen from "../screens/events/EventsScreen";
import EventScreen from "../screens/events/EventScreen";
import TicketScreen from "../screens/events/TicketScreen";
import TicketsScreen from "../screens/events/TicketsScreen";
import WalletScreen from "../screens/wallet/WalletScreen";
import MembershipScreen from "../screens/wallet/MembershipScreen";
import RedeemScreen from "../screens/wallet/RedeemScreen";
import VoucherScreen from "../screens/wallet/VoucherScreen";
import VouchersScreen from "../screens/wallet/VouchersScreen";
import GiftCardScreen from "../screens/wallet/GiftCardScreen";
import MyGiftCardsScreen from "../screens/wallet/MyGiftCardsScreen";
import MeScreen from "../screens/me/MeScreen";
import BookingsScreen from "../screens/me/BookingsScreen";
import BookingScreen from "../screens/me/BookingScreen";
import SavedScreen from "../screens/me/SavedScreen";
import MyMemoriesScreen from "../screens/me/MyMemoriesScreen";
import AccountScreen from "../screens/me/AccountScreen";
import SettingsScreen from "../screens/me/SettingsScreen";
import HelpScreen from "../screens/me/HelpScreen";
import TermsScreen from "../screens/me/TermsScreen";
import SavedPostsScreen from "../screens/reels/SavedPostsScreen";
import PostScreen from "../screens/reels/PostScreen";

// Customer tabs: Reels · Events · Discover (the centre button) · Activity (the `Wallet` route)
// · Me, in the shell both apps share: the floating white tab bar with a cradle for the centre
// button, plain white native headers, hub screens with their own flat top.

export const stackOptions: NativeStackNavigationOptions = {
  headerShadowVisible: false,
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: "DMSans_700Bold", fontSize: 17, color: colors.text },
  headerBackButtonDisplayMode: "minimal",
  headerStyle: { backgroundColor: colors.paper },
  contentStyle: { backgroundColor: colors.paper },
  ...pushTransition,
};

const hub = { headerShown: false } as const;

/**
 * The detail screens every tab can open, with their header titles (`bare`: no native header;
 * `overlay`: a transparent header over the page's own top, which the screen paints in on scroll).
 */
const DETAIL: { [K in keyof DetailParamList]: { component: React.ComponentType<any>; title: string; bare?: boolean; overlay?: boolean } } = {
  Place: { component: PlaceScreen, title: "", overlay: true },
  Memories: { component: MemoriesScreen, title: "Memories" },
  Chat: { component: ChatScreen, title: "Chat" },
  Event: { component: EventScreen, title: "", overlay: true },
  Ticket: { component: TicketScreen, title: "Ticket" },
  Tickets: { component: TicketsScreen, title: "My Tickets" },
  Membership: { component: MembershipScreen, title: "Membership" },
  Voucher: { component: VoucherScreen, title: "Voucher" },
  Redeem: { component: RedeemScreen, title: "Redeem" },
  GiftCard: { component: GiftCardScreen, title: "Gift Card" },
  Booking: { component: BookingScreen, title: "", overlay: true },
  Bookings: { component: BookingsScreen, title: "My Bookings" },
  Search: { component: SearchScreen, title: "Search" },
  Deals: { component: DealsScreen, title: "Hot Deals" },
  GiftCards: { component: GiftCardsScreen, title: "Gift Cards" },
  Stores: { component: StoresScreen, title: "All Stores" },
  Map: { component: MapScreen, title: "Map", bare: true },
  Leaderboard: { component: LeaderboardScreen, title: "Top Visited" },
  Notifications: { component: NotificationsScreen, title: "Notifications" },
  Saved: { component: SavedScreen, title: "Saved deals" },
  MyMemories: { component: MyMemoriesScreen, title: "My Memories" },
  Account: { component: AccountScreen, title: "Account" },
  Settings: { component: SettingsScreen, title: "Settings" },
  Help: { component: HelpScreen, title: "Help & Support" },
  Terms: { component: TermsScreen, title: "Terms & Conditions" },
  SavedPosts: { component: SavedPostsScreen, title: "Saved" },
  Post: { component: PostScreen, title: "Post" },
  Vouchers: { component: VouchersScreen, title: "My Vouchers" },
  MyGiftCards: { component: MyGiftCardsScreen, title: "My Gift Cards" },
};

const Stack = createNativeStackNavigator<AppStackParamList>();

function detailScreens() {
  return (Object.keys(DETAIL) as (keyof DetailParamList)[]).map((name) => (
    <Stack.Screen
      key={name}
      name={name}
      component={DETAIL[name].component}
      options={{
        title: DETAIL[name].title,
        headerShown: !DETAIL[name].bare,
        ...(DETAIL[name].overlay ? { headerTransparent: true, headerStyle: { backgroundColor: "transparent" }, headerTintColor: colors.onPrimary } : null),
      }}
    />
  ));
}

function makeStack(hubName: "DiscoverHub" | "ReelsHub" | "EventsHub" | "WalletHub" | "MeHub", component: React.ComponentType<any>) {
  return function TabStack() {
    return (
      <Stack.Navigator screenOptions={stackOptions}>
        <Stack.Screen name={hubName} component={component} options={hub} />
        {detailScreens()}
      </Stack.Navigator>
    );
  };
}

const DiscoverStack = makeStack("DiscoverHub", DiscoverScreen);
const ReelsStack = makeStack("ReelsHub", ReelsScreen);
const EventsStack = makeStack("EventsHub", EventsScreen);
const WalletStack = makeStack("WalletHub", WalletScreen);
const MeStack = makeStack("MeHub", MeScreen);

const ICONS: Record<keyof TabParamList, TabSpec> = {
  Discover: ["compass", "compass-outline", "Discover"],
  Reels: ["film", "film-outline", "Reels"],
  Events: ["ticket", "ticket-outline", "Events"],
  Wallet: ["time", "time-outline", "Activity"],
  Me: ["person-circle", "person-circle-outline", "Me"],
};

// The shared floating bar (`@sparkr/ui/components/TabBar`): Discover sits in the cradle in the middle.
const CENTER: keyof TabParamList = "Discover";

const Tab = createBottomTabNavigator<TabParamList>();

export default function CustomerTabNavigator() {
  const space = useTabBarSpace();
  return (
    <CustomerProvider>
      <CardPopupProvider>
        {/* The bar overlays the screens, so every page is told how much to leave at its end. */}
        <BottomSpaceContext.Provider value={space}>
          <Tab.Navigator
            initialRouteName="Discover"
            tabBar={(props) => <TabBar {...props} tabs={ICONS} center={CENTER} />}
            screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.paper }, ...tabTransition }}
          >
            {/* Bar order: Reels · Events · Discover (the centre button) · Activity · Me. */}
            <Tab.Screen name="Reels" component={ReelsStack} />
            <Tab.Screen name="Events" component={EventsStack} />
            <Tab.Screen name="Discover" component={DiscoverStack} />
            <Tab.Screen name="Wallet" component={WalletStack} />
            <Tab.Screen name="Me" component={MeStack} />
          </Tab.Navigator>
        </BottomSpaceContext.Provider>
      </CardPopupProvider>
    </CustomerProvider>
  );
}
