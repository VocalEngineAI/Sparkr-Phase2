import type { NavigatorScreenParams, CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

// Influencer tabs: Home · Discover · Campaigns · Inbox · More. Like the business side, every
// tab except Home is a native stack (hub screen → feature screens under the blue header).
// Campaign detail is registered in Discover and Campaigns so back returns to where you were;
// chats live in the Inbox stack and are opened cross-tab with `initial: false`.

export type DiscoverStackParamList = {
  DiscoverHub: undefined;
  CampaignDetail: { campaignId: string };
};

export type MyCampaignsView = "pipeline" | "calendar" | "saved";

export type CampaignsStackParamList = {
  CampaignsHub: { view?: MyCampaignsView } | undefined;
  CampaignDetail: { campaignId: string };
};

export type InboxStackParamList = {
  InboxHub: undefined;
  Chat: { campaignId: string };
};

export type InfluencerMoreStackParamList = {
  MoreHub: undefined;
  Wallet: undefined;
  LinkedAccounts: undefined;
  CreatorProfile: undefined;
  /** Referrals & Events: your codes, `active` or `completed`. */
  Events: { tab?: "active" | "completed" } | undefined;
  EventDetail: { eventId: string };
  Disputes: undefined;
  Terms: undefined;
};

export type InfluencerTabParamList = {
  Home: undefined;
  Discover: NavigatorScreenParams<DiscoverStackParamList>;
  Campaigns: NavigatorScreenParams<CampaignsStackParamList>;
  Inbox: NavigatorScreenParams<InboxStackParamList>;
  More: NavigatorScreenParams<InfluencerMoreStackParamList>;
};

type Tab<T extends keyof InfluencerTabParamList> = BottomTabScreenProps<InfluencerTabParamList, T>;

export type InfluencerHomeProps = Tab<"Home">;
export type DiscoverScreenProps<S extends keyof DiscoverStackParamList> = CompositeScreenProps<NativeStackScreenProps<DiscoverStackParamList, S>, Tab<"Discover">>;
export type CampaignsScreenProps<S extends keyof CampaignsStackParamList> = CompositeScreenProps<NativeStackScreenProps<CampaignsStackParamList, S>, Tab<"Campaigns">>;
export type InboxScreenProps<S extends keyof InboxStackParamList> = CompositeScreenProps<NativeStackScreenProps<InboxStackParamList, S>, Tab<"Inbox">>;
export type InfluencerMoreScreenProps<S extends keyof InfluencerMoreStackParamList> = CompositeScreenProps<
  NativeStackScreenProps<InfluencerMoreStackParamList, S>,
  Tab<"More">
>;
