import React from "react";
import { Pressable, View } from "react-native";
import { Text } from "../ui/text";

// "Already have an account? Sign in" — muted prompt, blue bold action.
type Props = { prompt: string; action: string; onPress: () => void };

export default function FooterLink({ prompt, action, onPress }: Props) {
  return (
    <View className="flex-row justify-center items-center">
      <Text className="text-sm text-textMuted">{prompt} </Text>
      <Pressable onPress={onPress} hitSlop={8}>
        <Text className="text-sm font-bold text-primary">{action}</Text>
      </Pressable>
    </View>
  );
}
