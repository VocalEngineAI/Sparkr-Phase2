import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { createBottomTabNavigator, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { colors, shadows } from "@sparkr/ui";
import { Icon, type IconName } from "@sparkr/ui/components/icons";
import { BottomSpaceContext } from "@sparkr/ui/components/kit";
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
import MemberHistoryScreen from "../screens/wallet/MemberHistoryScreen";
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

// Customer tabs: Discover · Reels · Events · Activity (the `Wallet` route) · Me, in the
// business app's shell (floating white tab bar, plain white native headers, hub screens with
// their own flat cream top — a neat, uncluttered look (Rakuten-style) rather than the business
// app's brand-gradient bands.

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
  MemberHistory: { component: MemberHistoryScreen, title: "History" },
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

const ICONS: Record<keyof TabParamList, [IconName, IconName, string]> = {
  Discover: ["compass", "compass-outline", "Discover"],
  Reels: ["film", "film-outline", "Reels"],
  Events: ["ticket", "ticket-outline", "Events"],
  Wallet: ["time", "time-outline", "Activity"],
  Me: ["person-circle", "person-circle-outline", "Me"],
};

// "Center FAB" bottom nav (per the reference): one white bar whose top edge dips in a smooth
// concave curve around the middle tab (Discover, dead-centre with 5 even tabs), which floats in
// that cradle as a raised circular button. The bar is drawn as a single SVG path so the curve
// joins the two sides properly; the tab buttons sit in a row over it, the middle column empty.
const BAR_H = 56;
const FAB = 58;
const RADIUS = 24;
/** The cradle: the FAB's radius plus the ring of page left showing around it. */
const NOTCH_R = FAB / 2 + 8;
/** How far the top edge eases into the cradle on each side. */
const FILLET = 12;
const CENTER: keyof TabParamList = "Discover";

/** The bar's outline: rounded top corners, then a cradle scooped out of the top edge at `cx`. */
function barPath(w: number, h: number, cx: number) {
  const r = NOTCH_R;
  // Where the fillet hands over to the arc: a little way down the circle on each side.
  const ax = r * 0.9;
  const ay = r * 0.44;
  return [
    `M 0 ${RADIUS}`,
    `Q 0 0 ${RADIUS} 0`,
    `L ${cx - r - FILLET} 0`,
    `Q ${cx - r} 0 ${cx - ax} ${ay}`,
    `A ${r} ${r} 0 0 0 ${cx + ax} ${ay}`,
    `Q ${cx + r} 0 ${cx + r + FILLET} 0`,
    `L ${w - RADIUS} 0`,
    `Q ${w} 0 ${w} ${RADIUS}`,
    `L ${w} ${h}`,
    `L 0 ${h}`,
    "Z",
  ].join(" ");
}

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const activeRoute = state.routes[state.index].name as keyof TabParamList;
  const centerRoute = state.routes.find((r) => r.name === CENTER)!;
  // Only part of the home-indicator inset is kept as padding, so the icons sit lower in the
  // bar instead of leaving a band of empty white under them.
  const pad = Math.max(insets.bottom - 12, 0);
  const height = BAR_H + pad;

  const go = (route: (typeof state.routes)[number]) => {
    const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (activeRoute !== route.name && !event.defaultPrevented) navigation.navigate(route.name);
  };

  return (
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {/* No shadow on the bar: it would bloom up above the top edge, behind the button, where
          the page should show through untouched. A hairline on the outline gives the edge instead. */}
      <View style={{ height }}>
        {width ? (
          <Svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }}>
            <Path d={barPath(width, height, width / 2)} fill={colors.surface} stroke={colors.muted} strokeWidth={1} />
          </Svg>
        ) : null}
        <View style={{ flexDirection: "row", height, paddingBottom: pad }}>
          {state.routes.map((route) => {
            if (route.name === CENTER) return <View key={route.key} style={{ flex: 1 }} />;
            const focused = activeRoute === route.name;
            const [iconOn, iconOff, label] = ICONS[route.name as keyof TabParamList];
            return (
              <Pressable
                key={route.key}
                onPress={() => go(route)}
                accessibilityRole="button"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
                style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
              >
                <Icon name={focused ? iconOn : iconOff} size={22} color={focused ? colors.text : colors.textMuted} />
                <Text style={{ marginTop: 3, fontSize: 11, fontFamily: focused ? "DMSans_700Bold" : "DMSans_500Medium", color: focused ? colors.text : colors.textMuted }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        onPress={() => go(centerRoute)}
        accessibilityRole="button"
        accessibilityState={{ selected: activeRoute === CENTER }}
        accessibilityLabel={ICONS[CENTER][2]}
        style={[
          {
            position: "absolute",
            alignSelf: "center",
            bottom: BAR_H - FAB / 2 + pad,
            width: FAB,
            height: FAB,
            borderRadius: FAB / 2,
            backgroundColor: colors.primaryDeep,
            alignItems: "center",
            justifyContent: "center",
          },
          shadows.card,
        ]}
      >
        <Icon name={activeRoute === CENTER ? ICONS[CENTER][0] : ICONS[CENTER][1]} size={24} color={colors.white} />
      </Pressable>
    </View>
  );
}

const Tab = createBottomTabNavigator<TabParamList>();

/** Height of the overlaying tab bar (plus a little breathing room) for the page under it. */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return BAR_H + Math.max(insets.bottom - 12, 0) + 8;
}

export default function CustomerTabNavigator() {
  const space = useTabBarSpace();
  return (
    <CustomerProvider>
      <CardPopupProvider>
        {/* The bar overlays the screens, so every page is told how much to leave at its end. */}
        <BottomSpaceContext.Provider value={space}>
          <Tab.Navigator
            initialRouteName="Discover"
            tabBar={(props) => <CustomTabBar {...props} />}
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
