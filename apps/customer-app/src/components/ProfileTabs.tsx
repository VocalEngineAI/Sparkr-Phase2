import React from "react";
import { ScrollView, View } from "react-native";
import { colors, shadows } from "@sparkr/ui";
import { Button, Icon, Text, type IconName } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";

// The business profile's two pieces under its name, after the client's reference: rounded
// action tiles (icon over a label) and an underlined tab bar that switches what the page shows.

export type ProfileTab<K extends string> = { key: K; label: string };

/** Tabs as plain labels on a hairline; the picked one is ink and bold over a brand underline.
 *  `scroll` lets a longer row (e.g. the Events page's kinds) slide sideways instead of being
 *  spread across the width. */
export function ProfileTabs<K extends string>({
  tabs,
  value,
  onChange,
  scroll,
}: {
  tabs: ProfileTab<K>[];
  value: K;
  onChange: (key: K) => void;
  scroll?: boolean;
}) {
  const items = tabs.map((t) => {
    const on = t.key === value;
    return (
      <Button
        key={t.key}
        variant="ghost"
        // Each tab is as wide as its label (bold included), so none is ever cut short.
        className="h-auto rounded-none px-0 pt-3 pb-0 flex-col items-stretch gap-0 active:bg-transparent hover:bg-transparent"
        onPress={() => onChange(t.key)}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
      >
        <Text className={cn("text-[14px] pb-2.5 text-center", on ? "font-extrabold text-text" : "font-medium text-textMuted")}>
          {t.label}
        </Text>
        {/* The underline sits on the hairline, as wide as the label. */}
        <View style={{ height: 3, borderRadius: 2, backgroundColor: on ? colors.primaryDeep : "transparent", marginBottom: -1 }} />
      </Button>
    );
  });
  if (!scroll) return <View className="flex-row justify-between border-b border-border px-5">{items}</View>;
  return (
    <View className="border-b border-border">
      <ScrollView
        horizontal
        overScrollMode="never"
        alwaysBounceHorizontal={false}
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-5 gap-6"
      >
        {items}
      </ScrollView>
    </View>
  );
}

/** One rounded action tile: an icon over a short label; `highlight` paints it in the brand tint. */
export function ActionTile({
  icon,
  label,
  onPress,
  highlight,
  disabled,
  accessibilityLabel,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  highlight?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  return (
    <Button
      variant="ghost"
      className={cn(
        "flex-1 h-auto flex-col gap-1.5 rounded-[18px] py-4 px-2",
        highlight ? "bg-primaryTint active:opacity-80 hover:bg-primaryTint" : "bg-surface active:bg-muted hover:bg-surface"
      )}
      // The plain tile is a white card, so it reads apart from the tinted (highlighted) one.
      style={highlight ? undefined : shadows.card}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Icon name={icon} size={24} color={highlight ? colors.primaryDeep : colors.text} />
      <Text className={cn("text-[13px] font-semibold text-center", highlight ? "text-primaryDeep" : "text-text")} numberOfLines={2}>
        {label}
      </Text>
    </Button>
  );
}
