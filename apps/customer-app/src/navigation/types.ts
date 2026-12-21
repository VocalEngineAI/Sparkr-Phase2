import { useNavigation, useRoute, type CompositeNavigationProp, type NavigatorScreenParams, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { BusinessCategory } from "@sparkr/shared";

// Every tab is a native stack: its hub, then the same set of detail screens (a business, an
// event, a ticket, a membership, …) registered in each, so whatever you open stays on the tab
// you opened it from and Back returns there.

export type DetailParamList = {
  Place: { placeId: string };
  Memories: { placeId: string };
  Chat: { placeId: string };
  Event: { eventId: string };
  /** `fresh`: just bought, so the receipt printer plays over the page first. */
  Ticket: { ticketId: string; fresh?: boolean };
  Tickets: undefined;
  Membership: { placeId: string };
  Voucher: { voucherId: string };
  /** A happy hour, deal or promotion being redeemed: its QR for the counter. */
  Redeem: { kind: "deal" | "promotion"; id: string };
  GiftCard: { giftCardId: string };
  Booking: { bookingId: string };
  Bookings: undefined;
  Search: { category?: BusinessCategory; focus?: boolean } | undefined;
  Deals: undefined;
  GiftCards: undefined;
  /** All Stores, or one category (Restaurants, Salons) from Discover's category row. */
  Stores: { category?: BusinessCategory } | undefined;
  /** The full-screen map of every business, opened from Discover's "Near you". */
  /** `radius` / `deals` / `placeId`: the filters and open pin carried over from Discover's map. */
  Map: { radius?: "any" | "5" | "10" | "25"; deals?: "live" | "week"; placeId?: string } | undefined;
  Leaderboard: undefined;
  Notifications: undefined;
  Saved: undefined;
  MyMemories: undefined;
  Account: undefined;
  Settings: undefined;
  Help: undefined;
  Terms: undefined;
  /** Everything saved, posts and reels together, as a grid. */
  SavedPosts: undefined;
  /** One post or reel on its own. */
  Post: { postId: string };
  /** Every voucher the customer owns, Active / Past (Activity → View all). */
  Vouchers: undefined;
  /** Every gift card the customer has, Received / Sent (Activity → View all). */
  MyGiftCards: undefined;
};

export type AppStackParamList = DetailParamList & {
  DiscoverHub: undefined;
  ReelsHub: undefined;
  EventsHub: undefined;
  WalletHub: undefined;
  MeHub: undefined;
};

export type TabParamList = {
  Discover: NavigatorScreenParams<AppStackParamList>;
  Reels: NavigatorScreenParams<AppStackParamList>;
  Events: NavigatorScreenParams<AppStackParamList>;
  Wallet: NavigatorScreenParams<AppStackParamList>;
  Me: NavigatorScreenParams<AppStackParamList>;
};

export type AppNavigation = CompositeNavigationProp<NativeStackNavigationProp<AppStackParamList>, BottomTabNavigationProp<TabParamList>>;

/** The current stack's navigation, able to push any detail screen or switch tabs. */
export const useAppNavigation = () => useNavigation<AppNavigation>();

/** The current route's params. Detail routes always have theirs; hubs' are optional. */
export function useParams<K extends keyof AppStackParamList>() {
  return useRoute<RouteProp<AppStackParamList, K>>().params as AppStackParamList[K];
}
