import React from "react";
import { DefaultTheme, NavigationContainer, Theme } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { colors } from "@sparkr/ui";
import { useAuth } from "../context/AuthContext";
import AuthNavigator from "./AuthNavigator";
import BusinessTabNavigator from "./BusinessTabNavigator";
import InfluencerTabNavigator from "./InfluencerTabNavigator";

// Cream page, white cards/bars, blue accents (see packages/ui/theme.js).
const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.coral,
  },
};

export default function RootNavigator() {
  const { role } = useAuth();

  return (
    <>
      {/* Signed in, every screen opens on a blue band, so the status bar is light. Signed-out
          screens set their own where they differ (the welcome reel, the camera). */}
      <StatusBar style={role ? "light" : "dark"} />
      <NavigationContainer theme={navTheme}>
        {role === "business" ? (
          <BusinessTabNavigator />
        ) : role === "influencer" ? (
          <InfluencerTabNavigator />
        ) : (
          <AuthNavigator />
        )}
      </NavigationContainer>
    </>
  );
}
