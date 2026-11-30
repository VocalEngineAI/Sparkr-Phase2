import React from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import { BottomSheet } from "./BottomSheet";
import { Button, IconTile, Text, type IconName, type Tone } from "./kit";
import { cn } from "../../lib/utils";

// The app's "choose one" pattern, replacing system alerts: a bottom sheet listing the
// options as tappable cards (the card rule), a check on the current one, and a field that
// opens it. Chips / Segmented stay the choice for 2–4 short options; this is for longer
// lists, options with descriptions, and action menus.

export type PickerOption<K extends string> = {
  key: K;
  label: string;
  description?: string;
  icon?: IconName;
  tone?: Tone;
  /** Coral label, for "Disconnect" / "Delete" in an action menu. */
  destructive?: boolean;
};

export function PickerSheet<K extends string>({
  visible,
  onClose,
  title,
  subtitle,
  options,
  value,
  values,
  onSelect,
  onToggle,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  options: PickerOption<K>[];
  /** Single select: the current option. Omit for an action menu. */
  value?: K | null;
  /** Multi select: the current options; the sheet stays open and `onToggle` fires per tap. */
  values?: K[];
  onSelect?: (key: K) => void;
  onToggle?: (key: K) => void;
}) {
  const multi = !!values;
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title} subtitle={subtitle} contentClassName="pb-3">
      <View>
        {options.map((o, i) => {
          const selected = multi ? values!.includes(o.key) : value === o.key;
          const fg = o.destructive ? colors.coral : colors.text;
          return (
            <Button
              key={o.key}
              variant="ghost"
              className={cn(
                "h-auto flex-row items-center justify-start gap-0 rounded-card bg-surface p-4 border-2 active:bg-surface active:opacity-80",
                selected ? "border-primary" : "border-transparent",
                i < options.length - 1 && "mb-2.5"
              )}
              style={shadows.card}
              onPress={() => {
                if (multi) onToggle?.(o.key);
                else {
                  onSelect?.(o.key);
                  onClose();
                }
              }}
              accessibilityRole={multi ? "checkbox" : "radio"}
              accessibilityState={{ selected, checked: selected }}
            >
              {o.icon ? (
                <View className="mr-3">
                  <IconTile icon={o.icon} tone={o.destructive ? "warning" : (o.tone ?? "primary")} size={40} />
                </View>
              ) : null}
              <View className="flex-1">
                <Text className="text-[15px] font-semibold" style={{ color: fg }}>
                  {o.label}
                </Text>
                {o.description ? <Text className="text-[13px] text-textMuted mt-0.5 leading-[18px]">{o.description}</Text> : null}
              </View>
              {value !== undefined || multi ? (
                <View
                  className={cn(
                    "w-6 h-6 rounded-full items-center justify-center ml-3 border-2",
                    selected ? "bg-primary border-primary" : "border-border"
                  )}
                >
                  {selected ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
                </View>
              ) : (
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
              )}
            </Button>
          );
        })}
      </View>
    </BottomSheet>
  );
}

/**
 * A field that opens a PickerSheet. `underline` matches the auth cards' IconField (floating
 * label, hairline beneath); the default box matches the business screens' Input.
 */
export function SelectField({
  label,
  value,
  placeholder,
  onPress,
  underline,
  className,
}: {
  /** Field label (floats above the value in the underline variant, sits above the box otherwise). */
  label?: string;
  value?: string;
  placeholder?: string;
  onPress: () => void;
  underline?: boolean;
  className?: string;
}) {
  if (underline) {
    const floated = !!value;
    return (
      <Pressable onPress={onPress} className={cn("h-[60px] justify-end pb-2.5 border-b border-border", className)} accessibilityRole="button" accessibilityLabel={label ?? placeholder}>
        {floated && (label ?? placeholder) ? (
          <Text className="absolute top-1 left-0 text-xs font-medium text-textMuted">{label ?? placeholder}</Text>
        ) : null}
        <View className="flex-row items-center justify-between">
          <Text className={cn("text-[15px]", !value && "text-textMuted")}>{value || placeholder || label}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
        </View>
      </Pressable>
    );
  }
  return (
    <View className={className}>
      {label ? <Text className="text-sm font-semibold mb-1.5">{label}</Text> : null}
      <Pressable
        onPress={onPress}
        className="h-12 rounded-2xl bg-surface border border-border px-4 flex-row items-center justify-between"
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
      >
        <Text className={cn("text-base", !value && "text-textMuted")}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
      </Pressable>
    </View>
  );
}
