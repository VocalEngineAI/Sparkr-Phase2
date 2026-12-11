import React from "react";
import { Platform, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { shadows } from "@sparkr/ui";
import { GoogleLogo } from "../GoogleLogo";
import { Button } from "@sparkr/ui/components/ui/button";
import { Text } from "@sparkr/ui/components/ui/text";
import { cn } from "@sparkr/ui/lib/utils";
import { notYet } from "@sparkr/ui/components/kit";

// Social sign-in is frontend-only for now: the buttons exist so the flow reads right, and
// tapping one says so. Two white pills side by side (Google, Facebook) as in the sample;
// Apple is added on iOS, where App Review expects it alongside other social logins.
const ICON = 20;


/** White pill with a brand mark and the provider's name. */
export function SocialButton({ label, icon, className }: { label: string; icon: React.ReactNode; className?: string }) {
  return (
    <Button
      variant="ghost"
      className={cn("h-12 flex-1 bg-surface active:bg-surface active:opacity-80 gap-2.5", className)}
      style={shadows.card}
      onPress={() => notYet(`Continue with ${label}`, "Social sign-in isn\'t connected yet.")}
      accessibilityLabel={`Continue with ${label}`}
    >
      {icon}
      <Text className="text-sm font-semibold">{label}</Text>
    </Button>
  );
}

export function SocialRow() {
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <SocialButton label="Google" icon={<GoogleLogo size={ICON} />} />
        <SocialButton label="Facebook" icon={<Ionicons name="logo-facebook" size={ICON + 2} color="#0866FF" />} />
      </View>
      {Platform.OS === "ios" ? (
        <View className="flex-row">
          <SocialButton label="Apple" icon={<Ionicons name="logo-apple" size={ICON + 2} color="#000000" />} />
        </View>
      ) : null}
    </View>
  );
}

export function OrDivider({ label, className }: { label: string; className?: string }) {
  return (
    <View className={cn("flex-row items-center", className)}>
      <View className="flex-1 h-px bg-border" />
      <Text className="text-xs text-textMuted mx-4">{label}</Text>
      <View className="flex-1 h-px bg-border" />
    </View>
  );
}
