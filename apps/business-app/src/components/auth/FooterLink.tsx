import React from "react";
import { Pressable, View } from "react-native";
import { Text } from "@sparkr/ui/components/ui/text";
import { cn } from "@sparkr/ui/lib/utils";

// "Already have an account? Sign in" — muted prompt, brand-coloured bold action. `onBand`
// is the same line in white, for the one that sits over the welcome reel.
type Props = { prompt: string; action: string; onPress: () => void; onBand?: boolean; className?: string };

export default function FooterLink({ prompt, action, onPress, onBand, className }: Props) {
  return (
    <View className={cn("flex-row justify-center items-center", className)}>
      <Text className={cn("text-sm", onBand ? "text-white/75" : "text-textMuted")}>{prompt} </Text>
      {/* Inline text link: a plain Pressable on purpose — a Button would break the line. */}
      <Pressable onPress={onPress} hitSlop={8}>
        <Text className={cn("text-sm font-bold", onBand ? "text-white" : "text-primaryDeep")}>{action}</Text>
      </Pressable>
    </View>
  );
}
