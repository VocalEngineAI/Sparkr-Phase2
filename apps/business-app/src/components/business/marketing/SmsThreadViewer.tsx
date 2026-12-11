import React, { useEffect, useMemo, useRef } from "react";
import { Modal, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import type { SmsCampaign } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { Avatar, Badge, Button, GUTTER, IconCircle, Text, tileTone, type Tone } from "@sparkr/ui/components/kit";
import { PhotoSign } from "./SmsComposerSheet";
import { cn } from "@sparkr/ui/lib/utils";

// Every message the business has sent, read as a chat: one blue bubble per send, oldest at
// the top, newest at the bottom, with the delivery and tap counts under each. The audiences
// are the contacts: a row of avatars across the top filters the thread to one of them, so
// it's clear what went to whom. The bar at the bottom starts a new message to that contact.
// Sheets that open over the chat (the composer) are passed as children so they stack inside
// this modal — iOS shows only one modal tree at a time.

/** One audience the business has messaged; `key` is the audience label. */
export type Contact = { key: string; name: string; audienceId?: string; tone: Tone; count: number };

/** The audiences in `campaigns`, most recently messaged first. */
export function contactsOf(campaigns: SmsCampaign[]): Contact[] {
  const seen = new Map<string, Contact>();
  for (const c of campaigns) {
    const existing = seen.get(c.audience);
    if (existing) existing.count += 1;
    else seen.set(c.audience, { key: c.audience, name: c.audience, audienceId: c.audienceId, tone: tileTone(seen.size), count: 1 });
  }
  return [...seen.values()];
}

/** Chat order: sent messages oldest → newest, then what's scheduled, then drafts. */
export function threadOrder(campaigns: SmsCampaign[]) {
  const sent = campaigns.filter((c) => c.status === "sent").reverse();
  const scheduled = campaigns.filter((c) => c.status === "scheduled").reverse();
  const drafts = campaigns.filter((c) => c.status === "draft").reverse();
  return [...sent, ...scheduled, ...drafts];
}

/** The day part of a campaign's `when` ("Dec 2 · 11:00 AM" → "Dec 2"). */
const dayOf = (c: SmsCampaign) => (c.when === "Just now" ? "Today" : c.when.split(" · ")[0]);

export function SmsThreadViewer({
  campaigns,
  contact,
  visible,
  onClose,
  onContact,
  onCompose,
  children,
}: {
  campaigns: SmsCampaign[];
  /** Audience label to show, or null for every message. */
  contact: string | null;
  visible: boolean;
  onClose: () => void;
  onContact: (key: string | null) => void;
  /** Start a new message to this audience (undefined = let the sheet ask). */
  onCompose: (audienceId?: string) => void;
  children?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const contacts = useMemo(() => contactsOf(campaigns), [campaigns]);
  const current = contacts.find((c) => c.key === contact) ?? null;
  const shown = useMemo(() => threadOrder(contact ? campaigns.filter((c) => c.audience === contact) : campaigns), [campaigns, contact]);

  // Open at the newest message, like any chat, and stay pinned there as the list lays out or
  // grows, until the user scrolls up themselves. Switching contact pins it again.
  const scroll = useRef<ScrollViewInstance>(null);
  const stick = useRef(true);
  useEffect(() => {
    stick.current = true;
  }, [visible, contact, campaigns.length]);
  const toEnd = () => {
    if (stick.current) scroll.current?.scrollToEnd({ animated: false });
  };

  const tonesByKey = Object.fromEntries(contacts.map((c) => [c.key, c.tone])) as Record<string, Tone>;

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        {/* Header: close, title, how many */}
        <View className="flex-row items-center" style={{ paddingTop: insets.top + 6, paddingHorizontal: 8, paddingBottom: 2 }}>
          <Button variant="ghost" size="icon" onPress={onClose} accessibilityLabel="Back">
            <Ionicons name="chevron-down" size={26} color={colors.text} />
          </Button>
          <View className="flex-1 items-center">
            <Text className="text-xs text-textMuted font-semibold uppercase tracking-wide">Messages</Text>
            <Text className="text-[15px] font-bold" numberOfLines={1}>
              {current?.name ?? "Everyone you've messaged"}
            </Text>
          </View>
          <View className="w-11 items-end pr-2">
            <Text className="text-xs text-textMuted font-semibold">{shown.length}</Text>
          </View>
        </View>

        {/* Contacts: the audiences, as a row of avatars under the title. A ScrollView grows by
            default, so it is pinned to its content height or it would share the screen with
            the thread. */}
        <ScrollView
          overScrollMode="never"
          alwaysBounceHorizontal={false}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
          className="border-b border-border"
          contentContainerStyle={{ paddingHorizontal: GUTTER - 6, paddingTop: 10, paddingBottom: 8, gap: 2, alignItems: "flex-start" }}
        >
          <ContactChip label="All" selected={contact === null} onPress={() => onContact(null)}>
            <IconCircle icon="chatbubbles" size={48} tone="primary" filled={contact === null} />
          </ContactChip>
          {contacts.map((c) => (
            <ContactChip key={c.key} label={c.name} selected={contact === c.key} onPress={() => onContact(c.key)}>
              <Avatar name={c.name} size={48} tone={c.tone} />
            </ContactChip>
          ))}
        </ScrollView>

        {/* The thread */}
        <ScrollView
          overScrollMode="never"
          ref={scroll}
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={toEnd}
          onLayout={toEnd}
          onScrollBeginDrag={() => {
            stick.current = false;
          }}
          onScroll={(e) => {
            // Back at the bottom: pin again so the next send is in view.
            const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
            if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 24) stick.current = true;
          }}
          scrollEventThrottle={32}
        >
          {current ? (
            <Text className="text-xs text-textMuted text-center leading-[18px] mb-4 px-6">
              {current.count === 1 ? "1 message" : `${current.count} messages`} to {current.name}. Only members opted in to SMS receive them.
            </Text>
          ) : null}
          {shown.map((c, i) => {
            const newDay = i === 0 || dayOf(shown[i - 1]) !== dayOf(c);
            return (
              <View key={c.id}>
                {newDay ? <DayLabel label={dayOf(c)} first={i === 0} /> : null}
                <Bubble c={c} showTo={contact === null} tone={tonesByKey[c.audience] ?? "primary"} />
              </View>
            );
          })}
        </ScrollView>

        {/* Compose bar: taps straight into the sheet, addressed to the open contact. */}
        <View className="px-5 pt-2" style={{ paddingBottom: insets.bottom + 10 }}>
          <Button
            variant="ghost"
            className="h-12 justify-start px-4 rounded-full bg-surface active:bg-surface active:opacity-80"
            style={shadows.card}
            onPress={() => onCompose(current?.audienceId)}
            accessibilityLabel={current ? `Message ${current.name}` : "New message"}
          >
            <Text className="flex-1 text-[15px] text-textMuted font-normal" numberOfLines={1}>
              {current ? `Message ${current.name}…` : "New message…"}
            </Text>
            <Ionicons name="paper-plane" size={18} color={colors.primaryDeep} />
          </Button>
        </View>

        {children}
      </View>
    </Modal>
  );
}

function ContactChip({ label, selected, onPress, children }: { label: string; selected: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Button
      variant="ghost"
      className="h-auto w-[76px] flex-col justify-start gap-1.5 px-0 py-1 active:bg-transparent active:opacity-70"
      onPress={onPress}
      accessibilityState={{ selected }}
      accessibilityLabel={label}
    >
      <View className={cn("rounded-full p-[3px] border-2", selected ? "border-primaryDeep" : "border-transparent")}>{children}</View>
      <Text className={cn("text-[11px] leading-[15px] text-center", selected ? "text-text font-bold" : "text-textMuted font-medium")} numberOfLines={2}>
        {label}
      </Text>
    </Button>
  );
}

function DayLabel({ label, first }: { label: string; first?: boolean }) {
  return <Text className={cn("text-[11px] font-semibold text-textMuted text-center uppercase tracking-wide mb-3", !first && "mt-5")}>{label}</Text>;
}

/** One send, as the business's outgoing bubble: blue when sent, tinted when scheduled, dashed when a draft. */
function Bubble({ c, showTo, tone }: { c: SmsCampaign; showTo: boolean; tone: Tone }) {
  const sent = c.status === "sent";
  const draft = c.status === "draft";
  const picture = c.kind === "mms";
  const time = c.when.split(" · ")[1];
  return (
    <View className="items-end mb-3">
      {showTo ? (
        <View className="flex-row items-center gap-1.5 mb-1 mr-1">
          <Text className="text-[11px] text-textMuted">
            To <Text className="text-[11px] font-semibold text-textMuted">{c.audience}</Text>
          </Text>
          <Avatar name={c.audience} size={16} tone={tone} />
        </View>
      ) : null}
      <View
        className={cn(
          "max-w-[84%] rounded-[22px] rounded-br-[6px] px-4 py-3",
          sent ? "bg-primaryDeep" : draft ? "bg-surface border border-dashed border-textMuted" : "bg-primaryTint"
        )}
        style={sent ? shadows.card : undefined}
      >
        {picture ? (
          <View className="w-[220px] max-w-full mb-2.5">
            <PhotoSign name="Maya" compact />
          </View>
        ) : null}
        <Text className={cn("text-[15px] leading-[21px]", sent ? "text-white" : "text-text")}>{c.message}</Text>
      </View>
      <View className="flex-row items-center gap-1.5 mt-1.5 mr-1">
        {!sent ? <Badge label={draft ? "Draft" : "Scheduled"} tone={draft ? "neutral" : "accent"} /> : null}
        <Text className="text-[11px] text-textMuted">
          {sent
            ? `${time ? `${time} · ` : ""}${(c.delivered ?? c.recipients).toLocaleString("en-US")} of ${c.recipients.toLocaleString("en-US")} delivered${
                c.clicks ? ` · ${c.clicks} tapped` : ""
              }`
            : draft
              ? `${c.recipients.toLocaleString("en-US")} recipients`
              : `${c.when} · ${c.recipients.toLocaleString("en-US")} recipients`}
        </Text>
      </View>
    </View>
  );
}
