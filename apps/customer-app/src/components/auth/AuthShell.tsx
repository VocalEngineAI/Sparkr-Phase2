import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import { Button } from "@sparkr/ui/components/ui/button";
import { Text } from "@sparkr/ui/components/ui/text";
import { LinearGradient } from "expo-linear-gradient";
import { bandGradient, Card, Doodles } from "@sparkr/ui/components/kit";

// Frame shared by every signed-out screen, after the sample's "Sign up" page: a blue band
// across the top (back button, optional small title), a white card floating over its edge
// with the form inside, then anything else (social buttons, "already have an account?")
// on the cream page below. `footer` is pinned to the bottom for screens with a number pad.
type Props = {
  onBack?: () => void;
  /** Small white title in the band. */
  title?: string;
  subtitle?: string;
  /** Content inside the floating white card. */
  children: React.ReactNode;
  /** Content on the cream page under the card. */
  below?: React.ReactNode;
  /** Content pinned to the bottom of the screen. */
  footer?: React.ReactNode;
  /** Render children straight on the page instead of inside a card. */
  card?: boolean;
  /** Height of the blue band below the status bar. */
  bandHeight?: number;
};

// How far the white card rides up over the band's edge. The band's copy (back button, title,
// subtitle) takes ~115px, so the default band leaves room above the card.
const CARD_OVERLAP = 60;

export default function AuthShell({ onBack, title, subtitle, children, below, footer, card = true, bandHeight = 190 }: Props) {
  const insets = useSafeAreaInsets();
  const [bandSize, setBandSize] = useState({ w: 0, h: 0 });
  const height = insets.top + bandHeight;

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="light" />
      <ScrollView
        overScrollMode="never"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          className="rounded-b-band overflow-hidden px-6"
          style={{ height, paddingTop: insets.top + 8 }}
          onLayout={(e) => setBandSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        >
          <LinearGradient
            colors={bandGradient(true)}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
          />
          <Doodles variant="band" width={bandSize.w} height={bandSize.h} />
          <View className="flex-row items-center">
            {onBack ? (
              <Button
                variant="ghost"
                size="icon"
                className="w-10 h-10 -ml-2 bg-white/15 active:bg-white/25"
                onPress={onBack}
                hitSlop={12}
                accessibilityLabel="Back"
              >
                <Ionicons name="chevron-back" size={22} color={colors.white} />
              </Button>
            ) : null}
          </View>
          {title ? (
            <View className="mt-3">
              <Text className="text-2xl font-bold text-white">{title}</Text>
              {subtitle ? <Text className="text-sm text-primaryLight mt-1">{subtitle}</Text> : null}
            </View>
          ) : null}
        </View>

        <View className="flex-1 px-6" style={{ marginTop: card ? -CARD_OVERLAP : 24 }}>
          {card ? (
            <Card className="px-6 pt-7 pb-6" style={shadows.raised}>
              {children}
            </Card>
          ) : (
            children
          )}

          {below ? <View className="mt-7">{below}</View> : null}

          {footer ? <View className="mt-auto pt-6">{footer}</View> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
