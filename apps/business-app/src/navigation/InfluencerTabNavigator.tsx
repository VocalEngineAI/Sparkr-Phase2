import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import HomeScreen from "../screens/influencer/HomeScreen";
import DiscoverScreen from "../screens/influencer/DiscoverScreen";
import CampaignsScreen from "../screens/influencer/CampaignsScreen";
import MoreScreen from "../screens/influencer/MoreScreen";
import { TabIcon, tabBarOptions } from "./BusinessTabNavigator";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const Tab = createBottomTabNavigator();

const ICONS: Record<string, [IconName, IconName]> = {
  Home: ["home", "home-outline"],
  Discover: ["compass", "compass-outline"],
  Campaigns: ["megaphone", "megaphone-outline"],
  More: ["grid", "grid-outline"],
};

export default function InfluencerTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...tabBarOptions,
        tabBarIcon: ({ focused }) => {
          const [active, inactive] = ICONS[route.name] ?? ICONS.More;
          return <TabIcon icon={focused ? active : inactive} focused={focused} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Discover" component={DiscoverScreen} />
      <Tab.Screen name="Campaigns" component={CampaignsScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}
