import React from "react";
import { View } from "react-native";
import { Card, Screen, Text } from "./business/kit";

type Props = {
  title: string;
  description?: string;
  /** Bullet list of what this screen will eventually contain, from docs/10-frontend-phase-plan.md */
  upcoming?: string[];
};

/**
 * Stand-in for screens not built yet. Lets navigation/tabs work end-to-end while features
 * are implemented one at a time per the phase plan.
 */
export default function PlaceholderScreen({ title, description, upcoming }: Props) {
  return (
    <Screen hub title={title} subtitle={description}>
      {upcoming && upcoming.length > 0 ? (
        <Card>
          <Text className="text-sm font-semibold text-textMuted mb-3">Coming up on this screen</Text>
          <View className="gap-2.5">
            {upcoming.map((item) => (
              <View key={item} className="flex-row items-start gap-3">
                <View className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                <Text className="text-sm flex-1 leading-5">{item}</Text>
              </View>
            ))}
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}
