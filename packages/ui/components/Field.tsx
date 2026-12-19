import React, { useEffect, useState } from "react";
import { Icon } from "./icons";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";
import Animated, { Easing, interpolate, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme";
import { Text } from "./ui/text";
import { cn } from "../lib/utils";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// The app's one text field, the same everywhere (sign-up cards, business forms, sheets):
// a hairline underneath, the `label` sitting where the text will go while the field is
// empty, lifting to the top on focus (or once there's a value) while the `hint` appears as
// the placeholder so the user knows what to type. Blue line and label while focused, coral
// with an `error`. Optional leading icon / prefix, trailing control, `secure` show/hide
// toggle, `multiline`, and a `helper` line beneath.
export type FieldProps = Omit<TextInputProps, "placeholder"> & {
  label?: string;
  /** Legacy alias for `label` (the auth screens used `placeholder` as the label). */
  placeholder?: string;
  /** Example text shown once the label has lifted, e.g. "name@example.com". */
  hint?: string;
  /** Kept for callers; both values render the underline look now. */
  variant?: "box" | "underline";
  icon?: IconName;
  prefix?: React.ReactNode;
  trailing?: React.ReactNode;
  secure?: boolean;
  error?: string | null;
  /** Muted explanation under the field (replaced by `error` when set). */
  helper?: string;
  /** Multiline only: height of the text area. */
  minHeight?: number;
  className?: string;
};

const HEIGHT = 60;
const MULTILINE_HEIGHT = 112;
const LABEL_TOP = 4; // lifted label
const TEXT_TOP = 26; // where multiline text starts, under the lifted label

export default function Field({
  label,
  placeholder,
  hint,
  icon,
  prefix,
  trailing,
  secure,
  error,
  helper,
  multiline,
  minHeight,
  className,
  value,
  style,
  editable = true,
  ...input
}: FieldProps) {
  const text = label ?? placeholder;
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secure);
  // The prefix's measured width, so the resting label starts right after it ("$" is narrow, a
  // country code wide). 84 is only the guess for the first frame.
  const [prefixWidth, setPrefixWidth] = useState(84);
  const floated = focused || !!value;
  const tint = error ? colors.coral : focused ? colors.primaryDeep : colors.textMuted;
  const height = multiline ? (minHeight ?? MULTILINE_HEIGHT) : HEIGHT;

  const float = useSharedValue(floated ? 1 : 0);
  useEffect(() => {
    float.value = withTiming(floated ? 1 : 0, { duration: 180, easing: Easing.out(Easing.quad) });
  }, [floated]);

  // Resting position: on the text baseline, after the icon / prefix. Lifted: top-left.
  const restingLeft = prefix ? prefixWidth : icon ? 32 : 0;
  const restingTop = multiline ? TEXT_TOP : HEIGHT / 2 - 6;
  const labelStyle = useAnimatedStyle(() => ({
    top: interpolate(float.value, [0, 1], [restingTop, LABEL_TOP]),
    left: interpolate(float.value, [0, 1], [restingLeft, 0]),
    fontSize: interpolate(float.value, [0, 1], [15, 12]),
  }));

  const under = error ? (
    <Text className="text-xs text-coral mt-1.5">{error}</Text>
  ) : helper ? (
    <Text className="text-xs text-textMuted mt-1.5">{helper}</Text>
  ) : null;

  return (
    <View className={cn(!editable && "opacity-60", className)}>
      <View className="relative" style={{ height }}>
        {text ? (
          <Animated.Text
            pointerEvents="none"
            numberOfLines={1}
            style={[
              labelStyle,
              {
                position: "absolute",
                color: floated ? tint : colors.textMuted,
                fontFamily: floated ? "DMSans_500Medium" : "DMSans_400Regular",
              },
            ]}
          >
            {text}
          </Animated.Text>
        ) : null}

        <View className={cn("flex-1 flex-row pb-2.5", multiline ? "items-start" : "items-end")} style={multiline ? { paddingTop: TEXT_TOP } : undefined}>
          {icon ? (
            <View className="pr-3 pb-0.5">
              <Icon name={icon} size={18} color={tint} />
            </View>
          ) : null}
          {prefix ? (
            <View className="flex-row items-center pr-3 pb-0.5" onLayout={(e) => setPrefixWidth(Math.round(e.nativeEvent.layout.width))}>
              {prefix}
            </View>
          ) : null}
          <TextInput
            {...input}
            value={value}
            editable={editable}
            multiline={multiline}
            secureTextEntry={secure ? hidden : input.secureTextEntry}
            // The hint only shows once the label has moved out of the way.
            placeholder={floated ? hint : undefined}
            placeholderTextColor={colors.textMuted}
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
                paddingHorizontal: 0,
                fontSize: 15,
                lineHeight: 20,
                color: colors.text,
                fontFamily: "DMSans_400Regular",
                textAlignVertical: multiline ? "top" : "center",
              },
              multiline ? { alignSelf: "stretch" } : { height: 24 },
              style,
            ]}
          />
          {secure ? (
            <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} className="pl-3 pb-0.5" accessibilityLabel={hidden ? "Show password" : "Hide password"}>
              <Icon name={hidden ? "eye-off-outline" : "eye-outline"} size={18} color={tint} />
            </Pressable>
          ) : trailing ? (
            <View className="pl-3 pb-0.5">{trailing}</View>
          ) : null}
        </View>

        {/* Resting line in the app's control-outline colour (the `control` token, a muted teal);
            focus and error paint over it. The inline colour is only set in those two states:
            an explicit `backgroundColor: undefined` would override the class and hide the
            resting line. */}
        <View className="bg-control" style={[{ height: focused || error ? 1.5 : 1 }, error ? { backgroundColor: colors.coral } : focused ? { backgroundColor: colors.primaryDeep } : null]} />
      </View>
      {under}
    </View>
  );
}
