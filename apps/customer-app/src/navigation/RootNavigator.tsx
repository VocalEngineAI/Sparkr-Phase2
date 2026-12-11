import React from "react";
import { DefaultTheme, NavigationContainer, Theme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import { colors } from "@sparkr/ui";
import { useAuth } from "../context/AuthContext";
import LoginScreen from "../screens/auth/LoginScreen";
import CustomerTabNavigator from "./CustomerTabNavigator";
import { switchTransition } from "./transitions";

// Cream page, white cards/bars, brand blue accents (see packages/ui/theme.js).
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

type RootStackParamList = { Login: undefined; Tabs: undefined };

const Root = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { signedIn } = useAuth();
  return (
    <>
      {/* Every screen, signed in or out, opens on the blue band, so the status bar is light. */}
      <StatusBar style="light" />
      <NavigationContainer theme={navTheme}>
        {/* Signing in or out replaces the one screen this stack holds, so the tree cross-fades. */}
        <Root.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background }, ...switchTransition }}>
          {signedIn ? <Root.Screen name="Tabs" component={CustomerTabNavigator} /> : <Root.Screen name="Login" component={LoginScreen} />}
        </Root.Navigator>
      </NavigationContainer>
    </>
  );
}
