import React from "react";
import { DefaultTheme, NavigationContainer, Theme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { colors } from "@sparkr/ui";
import { useAuth } from "../context/AuthContext";
import AuthNavigator from "./AuthNavigator";
import BusinessTabNavigator from "./BusinessTabNavigator";
import InfluencerTabNavigator from "./InfluencerTabNavigator";
import { switchTransition } from "./transitions";

// Near-white page, white cards/bars, brand blue accents (see packages/ui/theme.js).
const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primaryDeep,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.muted,
    notification: colors.coral,
  },
};

type RootStackParamList = {
  Auth: undefined;
  BusinessTabs: undefined;
  InfluencerTabs: undefined;
};

const Root = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { role } = useAuth();

  return (
    <>
      {/* Signed in, every screen opens on the plain page, so the status bar is dark. Signed-out
          screens set their own where they differ (the gradient AuthShell, the welcome reel, the camera). */}
      <StatusBar style="dark" />
      <NavigationContainer theme={navTheme}>
        {/* The role decides which single screen this stack holds. Swapping it (log in, log out)
            is a replace, so the whole tree cross-fades instead of snapping. */}
        <Root.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            ...switchTransition,
          }}
        >
          {role === "business" ? (
            <Root.Screen name="BusinessTabs" component={BusinessTabNavigator} />
          ) : role === "influencer" ? (
            <Root.Screen name="InfluencerTabs" component={InfluencerTabNavigator} />
          ) : (
            <Root.Screen name="Auth" component={AuthNavigator} />
          )}
        </Root.Navigator>
      </NavigationContainer>
    </>
  );
}
