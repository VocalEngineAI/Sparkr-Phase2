import React from "react";
import { Icon } from "./icons";
import { Pressable, View } from "react-native";
import { colors } from "../theme";
import { BottomSheet } from "./BottomSheet";
import { CheckCircle, IconTile, OptionCard, Text, type IconName, type Tone } from "./kit";
import { cn } from "../lib/utils";

// The app's "choose one" pattern, replacing system alerts: a bottom sheet listing the
// options as tappable cards (the card rule), a check on the current one, and a field that
// opens it. Chips / Segmented stay the choice for 2–4 short options; this is for longer
// lists, options with descriptions, and action menus.

export type PickerOption<K extends string> = {
  key: K;
  label: string;
  description?: string;
  icon?: IconName;
  /** Custom leading element (about 40px) instead of `icon`, e.g. a brand logo. */
  leading?: React.ReactNode;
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
            <OptionCard
              key={o.key}
              selected={selected}
              className={cn(i < options.length - 1 && "mb-2.5")}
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
              {o.leading ? (
                <View className="mr-3">{o.leading}</View>
              ) : o.icon ? (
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
                <CheckCircle on={selected} />
              ) : (
                <Icon name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
              )}
            </OptionCard>
          );
        })}
      </View>
    </BottomSheet>
  );
}

/**
 * A field that opens a PickerSheet, drawn exactly like `Field`: the label sits on the line
 * while empty and lifts above the value once one is chosen. (`underline` is accepted for
 * older callers; it's the only look now.)
 */
export function SelectField({
  label,
  value,
  placeholder,
  onPress,
  className,
}: {
  label?: string;
  value?: string;
  placeholder?: string;
  onPress: () => void;
  underline?: boolean;
  className?: string;
}) {
  const text = label ?? placeholder;
  return (
    <Pressable onPress={onPress} className={cn("h-[60px] justify-end pb-2.5 border-b border-border", className)} accessibilityRole="button" accessibilityLabel={text}>
      {value && text ? <Text className="absolute top-1 left-0 text-xs font-medium text-textMuted">{text}</Text> : null}
      <View className="flex-row items-center justify-between">
        <Text className={cn("text-[15px]", !value && "text-textMuted")}>{value || text}</Text>
        <Icon name="chevron-down" size={16} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}
