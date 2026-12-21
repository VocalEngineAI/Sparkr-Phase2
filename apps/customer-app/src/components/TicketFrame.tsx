import React from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { colors, shadows } from "@sparkr/ui";
import { Button, GUTTER, Icon, Text, type IconName } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { ScrimPhoto } from "./Photo";

// The portrait ticket an event ticket (`TicketStub`) is drawn as: a photo with a white tile in its corner and the title over a scrim, a notch in each
// side, then a short stub with one labelled fact and the business. `TicketStrip` lays them out
// sideways (Activity) and `TicketGrid` two to a row (the full lists).

const RADIUS = 20;
const NOTCH = 20;
const GAP = 12;
/** Close to square on the narrow card, so it reads as portrait without the photo taking over. */
const POSTER_H = 150;
const STRIP_W = 188;

/** Where the stub tears off: a half-circle bitten out of each side edge, no line between them. */
function TearNotches({ page }: { page: string }) {
  const notch = { position: "absolute" as const, top: -NOTCH / 2, width: NOTCH, height: NOTCH, borderRadius: NOTCH / 2, backgroundColor: page };
  return (
    <View style={{ height: 0 }}>
      <View style={[notch, { left: -NOTCH / 2 }]} />
      <View style={[notch, { right: -NOTCH / 2 }]} />
    </View>
  );
}

/** The rubber stamp across a spent card: coral on paper, white (`light`) over a photo. */
export function Stamp({ label, light }: { label: string; light?: boolean }) {
  const c = light ? colors.white : colors.coral;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
      <View style={{ transform: [{ rotate: "-14deg" }], borderWidth: 2.5, borderColor: c, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 3, backgroundColor: light ? "rgba(22,48,74,0.35)" : "rgba(253,252,250,0.75)" }}>
        <Text className="text-[15px] font-extrabold tracking-[3px]" style={{ color: c }}>
          {label}
        </Text>
      </View>
    </View>
  );
}

export function TicketFrame({
  photo,
  icon,
  tile,
  title,
  label,
  detail,
  host,
  stamp,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  width = STRIP_W,
  page = colors.paper,
}: {
  photo?: string;
  /** Shown on the brand gradient when there's no photo. */
  icon: IconName;
  /** The white tile on the photo's corner (the date). */
  tile?: React.ReactNode;
  title: string;
  /** The stub's one fact: small caps over its value ("TIME" / "7:30 PM"). */
  label: string;
  detail: string;
  /** The business. */
  host?: string;
  /** "USED", "PAST": stamped over the photo, and the fact greyed. */
  stamp?: string;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  width?: number;
  /** The page behind the card, which the notches are cut out of. */
  page?: string;
}) {
  return (
    <Button
      variant="ghost"
      className="h-auto p-0 flex-col items-stretch justify-start bg-surface active:bg-surface active:opacity-90"
      style={[shadows.card, { width, borderRadius: RADIUS, overflow: "hidden" }]}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
    >
      <ScrimPhoto uri={photo} style={{ height: POSTER_H }} from={0.3}>
        {!photo ? (
          <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
            <Icon name={icon} size={32} color={colors.white} />
          </View>
        ) : null}
        {tile ? <View style={{ position: "absolute", top: 10, right: 10 }}>{tile}</View> : null}
        <View style={{ position: "absolute", left: 14, right: 14, bottom: 10 }}>
          <Text className="text-[16px] font-extrabold text-white leading-[20px]" numberOfLines={2}>
            {title}
          </Text>
        </View>
        {stamp ? <Stamp label={stamp} light /> : null}
      </ScrimPhoto>

      <TearNotches page={page} />

      <View className="px-4 pt-3.5 pb-4">
        <Text className="text-[9px] font-bold tracking-[1.5px] text-textMuted">{label}</Text>
        <Text className={cn("text-[13px] font-extrabold mt-0.5", stamp && "text-textMuted")} numberOfLines={1}>
          {detail}
        </Text>
        {host ? (
          <Text className="text-xs font-semibold text-text mt-3" numberOfLines={1}>
            {host}
          </Text>
        ) : null}
      </View>
    </Button>
  );
}

/** Tickets in a row that scrolls sideways, edge to edge. */
export function TicketStrip({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -GUTTER }}
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, gap: GAP }}
    >
      {children}
    </ScrollView>
  );
}

/** Tickets two to a row; each child takes the width it's handed. */
export function TicketGrid<T>({ items, render }: { items: T[]; render: (item: T, width: number) => React.ReactNode }) {
  const { width: screen } = useWindowDimensions();
  const width = Math.floor((screen - GUTTER * 2 - GAP) / 2);
  return (
    <View className="flex-row flex-wrap" style={{ gap: GAP }}>
      {items.map((item) => render(item, width))}
    </View>
  );
}
