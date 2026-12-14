import React from "react";
import { DefaultTheme, NavigationContainer, Theme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { useAuth } from "../context/AuthContext";
import AuthNavigator from "./AuthNavigator";
import BusinessTabNavigator from "./BusinessTabNavigator";
import InfluencerTabNavigator from "./InfluencerTabNavigator";
import { switchTransition } from "./transitions";
import { Button } from "@sparkr/ui/components/ui/button";
import { Text } from "@sparkr/ui/components/ui/text";

// TEMP (testing only): skip sign-in entirely, pick a role and drop straight into its tabs.
// Remove this and restore `<Root.Screen name="Auth" component={AuthNavigator} />` below.
function DevRolePicker() {
  const { signInAs } = useAuth();
  return (
    <View className="flex-1 items-center justify-center gap-3 bg-background px-8">
      <Text className="text-lg font-bold mb-2">Dev: choose a role</Text>
      <Button size="lg" className="w-full" onPress={() => signInAs("business")}>
        <Text>Business</Text>
      </Button>
      <Button size="lg" variant="secondary" className="w-full" onPress={() => signInAs("influencer")}>
        <Text>Influencer</Text>
      </Button>
    </View>
  );
}

// Cream page, white cards/bars, blue accents (see packages/ui/theme.js).
const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primaryDeep,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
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
      {/* Signed in, every screen opens on a blue band, so the status bar is light. Signed-out
          screens set their own where they differ (the welcome reel, the camera). */}
      <StatusBar style={role ? "light" : "dark"} />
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
            <Root.Screen name="Auth" component={DevRolePicker} />
          )}
        </Root.Navigator>
      </NavigationContainer>
    </>
  );
}
