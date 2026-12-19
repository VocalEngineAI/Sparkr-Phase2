import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { colors } from "@sparkr/ui";
import { Button, GUTTER, Text } from "@sparkr/ui/components/kit";

// The underlined tab switch used across the customer app's page-level toggles (Discover's
// Discover/Following, My Tickets' and Bookings' Upcoming/Past, Top Visited's categories, …):
// split into even columns, each label centered in its own column, with one underline that
// slides between them instead of two static ones or a pill-style Segmented control.

const EASE = Easing.out(Easing.cubic);
const UNDERLINE_INSET = 16;

export function SlidingTabs<K extends string>({
  options,
  value,
  onChange,
  onDark,
  bleed,
}: {
  options: readonly (readonly [K, string])[];
  value: K;
  onChange: (v: K) => void;
  /** Over a dark surface (a reel): white labels and underline. */
  onDark?: boolean;
  /** Inside a `Screen`'s pinned band (which sits in the page gutter): run the hairline edge to
   *  edge, as Discover's does, instead of stopping at the gutter. */
  bleed?: boolean;
}) {
  const [colWidth, setColWidth] = useState(0);
  const x = useSharedValue(UNDERLINE_INSET);
  const index = Math.max(
    0,
    options.findIndex(([k]) => k === value)
  );

  useEffect(() => {
    if (!colWidth) return;
    x.value = withTiming(index * colWidth + UNDERLINE_INSET, { duration: 220, easing: EASE, reduceMotion: ReduceMotion.System });
  }, [index, colWidth, x]);

  const underlineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      className={onDark ? "border-b border-white/30" : "border-b border-border"}
      style={bleed ? { marginHorizontal: -GUTTER } : undefined}
      onLayout={(e) => setColWidth(e.nativeEvent.layout.width / options.length)}
    >
      <View className="flex-row">
        {options.map(([key, label]) => {
          const on = key === value;
          return (
            <Button
              key={key}
              variant="ghost"
              className="flex-1 h-auto rounded-none px-0 pt-3 pb-2.5 active:bg-transparent hover:bg-transparent"
              onPress={() => onChange(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text className={`text-[14px] text-center ${on ? "font-extrabold" : "font-medium"} ${onDark ? (on ? "text-white" : "text-white/70") : on ? "text-text" : "text-textMuted"}`}>{label}</Text>
            </Button>
          );
        })}
      </View>
      {colWidth ? (
        <Animated.View
          pointerEvents="none"
          style={[
            { position: "absolute", left: 0, bottom: -1, height: 3, borderRadius: 2, width: colWidth - UNDERLINE_INSET * 2, backgroundColor: onDark ? colors.white : colors.primaryDeep },
            underlineStyle,
          ]}
        />
      ) : null}
    </View>
  );
}
