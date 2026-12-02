import React, { useEffect, useMemo, useState } from "react";
import { Image, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { ScheduledSocialPost, SocialAccount, SocialPlatform } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Chips, compact, PlatformIcon, platformLabel, Segmented, Text } from "../kit";
import { G, GButton, GText } from "../google";
import { pickMedia, type PickedMedia } from "../../../lib/media";

// Social media management: write once, then post now or schedule to the platforms you tick
// (Facebook + Instagram cross-posting and the rest). The "Post to" list starts from the
// business's default platforms, or from `initialPlatforms` when opened from one account.
// `initialCaption` comes from the AI caption generator.

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIMES = ["9:00 AM", "11:00 AM", "12:30 PM", "3:30 PM", "5:00 PM", "6:00 PM", "7:30 PM"] as const;
/** Platforms that only take video. */
const VIDEO_ONLY: SocialPlatform[] = ["tiktok", "youtube"];

let nextId = 1;

/**
 * One platform as a checkbox row: icon, name, handle · followers, Material checkbox.
 * Not-connected accounts show greyed out with a "Connect" action instead of the checkbox.
 */
export function PlatformCheckRow({
  account,
  checked,
  onToggle,
  onConnect,
  last,
}: {
  account: SocialAccount;
  checked: boolean;
  onToggle: () => void;
  onConnect?: () => void;
  last?: boolean;
}) {
  const name = platformLabel(account.platform);
  const detail = account.connected
    ? [account.handle, account.followers ? `${compact(account.followers)} followers` : null].filter(Boolean).join(" · ")
    : "Not connected";
  const body = (
    <>
      <View
        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: G.surface, alignItems: "center", justifyContent: "center", opacity: account.connected ? 1 : 0.5 }}
      >
        <PlatformIcon platform={account.platform} size={20} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <GText variant="headline" weight="regular" color={account.connected ? G.text : G.textSecondary}>
          {name}
        </GText>
        <GText variant="caption" numberOfLines={1}>
          {detail}
        </GText>
      </View>
    </>
  );
  const rowStyle = { borderBottomWidth: last ? 0 : 1, borderBottomColor: G.border };

  if (!account.connected) {
    return (
      <View style={[{ flexDirection: "row", alignItems: "center", paddingVertical: 10 }, rowStyle]}>
        {body}
        {onConnect ? <GButton label="Connect" variant="text" compact onPress={onConnect} /> : null}
      </View>
    );
  }
  return (
    <Button
      variant="ghost"
      className="h-auto -mx-2 flex-row items-center justify-start gap-0 rounded-2xl px-2 py-2.5 active:bg-primaryTint"
      style={rowStyle}
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={`${name}, ${detail}`}
    >
      {body}
      <MaterialIcons name={checked ? "check-box" : "check-box-outline-blank"} size={24} color={checked ? G.blueText : G.textSecondary} />
    </Button>
  );
}

export function SocialComposerSheet({
  visible,
  accounts,
  defaultPlatforms,
  initialPlatforms,
  initialCaption,
  onConnect,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  accounts: SocialAccount[];
  /** The business's default "post to" platforms. */
  defaultPlatforms: SocialPlatform[];
  /** Overrides the defaults (e.g. "New post" from one account's menu). */
  initialPlatforms?: SocialPlatform[];
  initialCaption?: string;
  onConnect?: (platform: SocialPlatform) => void;
  onClose: () => void;
  onSubmit: (post: ScheduledSocialPost) => void;
}) {
  const connected = accounts.filter((a) => a.connected).map((a) => a.platform);
  const [caption, setCaption] = useState("");
  const [platforms, setPlatforms] = useState<SocialPlatform[]>([]);
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [day, setDay] = useState("0");
  const [time, setTime] = useState<(typeof TIMES)[number]>("6:00 PM");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setCaption(initialCaption ?? "");
    setPlatforms((initialPlatforms ?? defaultPlatforms).filter((p) => connected.includes(p)));
    setMedia(null);
    setMode("now");
    setDay("0");
    setTime("6:00 PM");
    setTouched(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialCaption, initialPlatforms]);

  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, offset) => {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        return [String(offset), offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : `${DAY[d.getDay()]} ${d.getDate()}`] as const;
      }),
    []
  );

  const toggle = (p: SocialPlatform) => setPlatforms((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));
  const allOn = connected.length > 0 && connected.every((p) => platforms.includes(p));
  const needsVideo = platforms.filter((p) => VIDEO_ONLY.includes(p));
  const videoMissing = needsVideo.length > 0 && media?.kind !== "video";
  const valid = !!caption.trim() && platforms.length > 0 && !videoMissing;

  const submit = () => {
    setTouched(true);
    if (!valid) return;
    const offset = Number(day);
    const dayLabel = days.find((d) => d[0] === day)?.[1] ?? "Today";
    onSubmit({
      id: `sp_new_${nextId++}`,
      platforms: connected.filter((p) => platforms.includes(p)),
      caption: caption.trim(),
      when: mode === "now" ? "Just now" : `${dayLabel} · ${time}`,
      dayOffset: mode === "now" ? 0 : offset,
      status: mode === "now" ? "posted" : "scheduled",
      reach: mode === "now" ? 0 : undefined,
      engagementPct: mode === "now" ? 0 : undefined,
    });
  };

  const action = mode === "now" ? "Post" : "Schedule";
  const count = platforms.length;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="New post"
      subtitle="Write once, post to every platform you tick."
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" onPress={submit} disabled={touched && !valid}>
            <MaterialIcons name={mode === "now" ? "send" : "event"} size={16} color={colors.onPrimary} />
            <Text>{count > 1 ? `${action} to ${count}` : action}</Text>
          </Button>
        </>
      }
    >
      <View className="gap-5 pb-2">
        {/* Post to */}
        <View>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 2 }}>
            <View style={{ flex: 1 }}>
              <GText variant="label">Post to</GText>
              <GText variant="caption">{count === 0 ? "Pick at least one platform" : `${count} of ${connected.length} connected platforms`}</GText>
            </View>
            {connected.length > 1 ? (
              <GButton label={allOn ? "Clear" : "Select all"} variant="text" compact onPress={() => setPlatforms(allOn ? [] : connected)} />
            ) : null}
          </View>
          {accounts.map((a, i) => (
            <PlatformCheckRow
              key={a.platform}
              account={a}
              checked={platforms.includes(a.platform)}
              onToggle={() => toggle(a.platform)}
              onConnect={onConnect ? () => onConnect(a.platform) : undefined}
              last={i === accounts.length - 1}
            />
          ))}
          {touched && count === 0 ? <Text className="text-xs text-coral mt-2">Pick at least one platform.</Text> : null}
        </View>

        <Field
          label="Caption"
          hint="What's happening at Tang Sushie?"
          value={caption}
          onChangeText={setCaption}
          multiline
          error={touched && !caption.trim() ? "Write a caption." : null}
          helper={caption ? `${caption.length} characters` : undefined}
        />

        <View>
          <Button
            variant="ghost"
            className="h-32 rounded-card bg-primaryTint overflow-hidden active:bg-primaryTint active:opacity-80 p-0"
            onPress={async () => {
              const picked = await pickMedia({ video: true });
              if (picked) setMedia(picked);
            }}
            accessibilityLabel={media ? "Change media" : "Add a photo or video"}
          >
            {media ? (
              <>
                <Image source={{ uri: media.uri }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
                <View className="absolute bottom-2.5 right-2.5 flex-row items-center gap-1.5 bg-surface rounded-full px-3 py-1.5">
                  <MaterialIcons name={media.kind === "video" ? "videocam" : "photo-camera"} size={14} color={colors.text} />
                  <Text className="text-xs font-semibold">Change</Text>
                </View>
              </>
            ) : (
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="add-photo-alternate" size={24} color={colors.primary} />
                <View>
                  <Text className="text-sm font-semibold text-text">Add a photo or video</Text>
                  <Text className="text-xs text-textMuted">Optional for Facebook. Required elsewhere.</Text>
                </View>
              </View>
            )}
          </Button>
          {needsVideo.length && media?.kind !== "video" ? (
            <Text className={touched ? "text-xs text-coral mt-2" : "text-xs text-textMuted mt-2"}>
              {needsVideo.map(platformLabel).join(" and ")} {needsVideo.length > 1 ? "need" : "needs"} a video.
            </Text>
          ) : null}
        </View>

        <View>
          <GText variant="label" style={{ marginBottom: 8 }}>
            When
          </GText>
          <Segmented
            options={[
              ["now", "Post now"],
              ["schedule", "Schedule"],
            ]}
            value={mode}
            onChange={setMode}
          />
          {mode === "schedule" ? (
            <View className="gap-3 mt-3">
              <Chips options={days} value={day} onChange={setDay} />
              <Chips options={TIMES.map((t) => [t, t] as const)} value={time} onChange={setTime} />
            </View>
          ) : null}
        </View>
      </View>
    </BottomSheet>
  );
}
