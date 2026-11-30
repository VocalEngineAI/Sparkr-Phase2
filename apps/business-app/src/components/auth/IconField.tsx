import React, { useEffect, useState } from "react";
import { Pressable, TextInput, TextInputProps, View } from "react-native";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { cn } from "../../lib/utils";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Underlined text field for the sign-up / login cards, as in the sample: no box, a thin
// line beneath the text that turns blue on focus, and a floating label (`placeholder`
// sits on the baseline while the field is empty, then lifts above it). Optional leading
// icon or prefix (a dial code), trailing control; `secure` adds a show/hide toggle.
type Props = TextInputProps & {
  icon?: IconName;
  prefix?: React.ReactNode;
  trailing?: React.ReactNode;
  secure?: boolean;
  className?: string;
};

const FIELD_HEIGHT = 60;

export default function IconField({ icon, prefix, trailing, secure, className, placeholder, value, style, ...input }: Props) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secure);
  const floated = focused || !!value;
  const tint = focused ? colors.primary : colors.textMuted;

  const float = useSharedValue(floated ? 1 : 0);
  useEffect(() => {
    float.value = withTiming(floated ? 1 : 0, { duration: 180, easing: Easing.out(Easing.quad) });
  }, [floated]);

  const restingLeft = prefix ? 84 : icon ? 32 : 0;
  const labelStyle = useAnimatedStyle(() => ({
    top: interpolate(float.value, [0, 1], [FIELD_HEIGHT / 2 - 6, 4]),
    left: interpolate(float.value, [0, 1], [restingLeft, 0]),
    fontSize: interpolate(float.value, [0, 1], [15, 12]),
  }));

  return (
    <View className={cn("relative", className)} style={{ height: FIELD_HEIGHT }}>
      {placeholder ? (
        <Animated.Text
          pointerEvents="none"
          numberOfLines={1}
          style={[
            labelStyle,
            {
              position: "absolute",
              color: floated && focused ? colors.primary : colors.textMuted,
              fontFamily: floated ? "DMSans_500Medium" : "DMSans_400Regular",
            },
          ]}
        >
          {placeholder}
        </Animated.Text>
      ) : null}

      <View className="flex-1 flex-row items-end pb-2.5">
        {icon ? (
          <View className="pr-3 pb-0.5">
            <Ionicons name={icon} size={18} color={tint} />
          </View>
        ) : null}
        {prefix ? <View className="flex-row items-center pr-3 pb-0.5">{prefix}</View> : null}
        <TextInput
          {...input}
          value={value}
          secureTextEntry={secure ? hidden : input.secureTextEntry}
          placeholder={undefined}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[
            {
              flex: 1,
              paddingVertical: 0,
              height: 24,
              fontSize: 15,
              lineHeight: 20,
              color: colors.text,
              fontFamily: "DMSans_400Regular",
            },
            style,
          ]}
        />
        {secure ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} className="pl-3 pb-0.5" accessibilityLabel={hidden ? "Show password" : "Hide password"}>
            <Ionicons name={hidden ? "eye-off-outline" : "eye-outline"} size={18} color={tint} />
          </Pressable>
        ) : trailing ? (
          <View className="pl-3 pb-0.5">{trailing}</View>
        ) : null}
      </View>

      <View className={cn("h-px", focused ? "bg-primary" : "bg-border")} style={focused ? { height: 1.5 } : undefined} />
    </View>
  );
}
