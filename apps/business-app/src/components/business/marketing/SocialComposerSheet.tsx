import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { ScheduledSocialPost, SocialAccount, SocialPlatform } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Chips, PlatformIcon, platformLabel, Segmented, Text } from "../kit";
import { G, GButton, GText } from "../google";
import { pickMedia } from "../../../lib/media";
import type { LibraryMedia } from "../../../lib/sampleMedia";
import { MediaThumb } from "./MediaThumb";
import { bestTimes, dateAt, DAY, dayLabel, TIMES } from "./plannerDates";

// Social media management: write once, then post now or schedule to the platforms you tick
// (Facebook + Instagram cross-posting and the rest). The "Post to" list starts from the
// business's default platforms, or from `initialPlatforms` when opened from one account.
// `initialCaption` comes from the AI caption generator; the content planner opens it with
// `initialMedia` and `initialSchedule` (day + best time) already filled in.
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
  const detail = account.connected ? account.handle ?? "Connected" : "Not connected";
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
  initialMedia,
  initialSchedule,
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
  /** Media chosen in the planner's library. */
  initialMedia?: LibraryMedia;
  /** Opens in Schedule mode on this day (and time, if given). */
  initialSchedule?: { offset: number; time?: string };
  onConnect?: (platform: SocialPlatform) => void;
  onClose: () => void;
  onSubmit: (post: ScheduledSocialPost) => void;
}) {
  const connected = accounts.filter((a) => a.connected).map((a) => a.platform);
  const [caption, setCaption] = useState("");
  const [platforms, setPlatforms] = useState<SocialPlatform[]>([]);
  const [media, setMedia] = useState<LibraryMedia | null>(null);
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [day, setDay] = useState("0");
  const [time, setTime] = useState("6:00 PM");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setCaption(initialCaption ?? "");
    setPlatforms((initialPlatforms ?? defaultPlatforms).filter((p) => connected.includes(p)));
    setMedia(initialMedia ?? null);
    setMode(initialSchedule ? "schedule" : "now");
    setDay(String(initialSchedule?.offset ?? 0));
    setTime(initialSchedule?.time ?? bestTimes(dateAt(initialSchedule?.offset ?? 0))[1]);
    setTouched(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialCaption, initialPlatforms, initialMedia, initialSchedule]);

  // Two weeks of days, plus the planner's day when it is further out.
  const days = useMemo(() => {
    const offsets = Array.from({ length: 14 }, (_, i) => i);
    const extra = initialSchedule?.offset;
    if (extra !== undefined && extra > 13) offsets.push(extra);
    return offsets.map((offset) => {
      const d = dateAt(offset);
      return [String(offset), offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : `${DAY[d.getDay()]} ${d.getDate()}`] as const;
    });
  }, [initialSchedule]);
  const best = bestTimes(dateAt(Number(day)));

  const toggle = (p: SocialPlatform) => setPlatforms((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));
  const allOn = connected.length > 0 && connected.every((p) => platforms.includes(p));
  const needsVideo = platforms.filter((p) => VIDEO_ONLY.includes(p));
  const videoMissing = needsVideo.length > 0 && media?.kind !== "video";
  const valid = !!caption.trim() && platforms.length > 0 && !videoMissing;

  const submit = () => {
    setTouched(true);
    if (!valid) return;
    const offset = Number(day);
    onSubmit({
      id: `sp_new_${nextId++}`,
      platforms: connected.filter((p) => platforms.includes(p)),
      caption: caption.trim(),
      when: mode === "now" ? "Just now" : `${dayLabel(offset)} · ${time}`,
      dayOffset: mode === "now" ? 0 : offset,
      status: mode === "now" ? "posted" : "scheduled",
      reach: mode === "now" ? 0 : undefined,
      engagementPct: mode === "now" ? 0 : undefined,
      mediaId: media && !media.uri ? media.id : undefined,
      mediaUri: media?.uri,
      mediaKind: media?.uri ? media.kind : undefined,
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
              if (picked) setMedia({ id: "picked", kind: picked.kind, label: "", uri: picked.uri });
            }}
            accessibilityLabel={media ? "Change media" : "Add a photo or video"}
          >
            {media ? (
              <>
                <MediaThumb media={media} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                <View className="absolute bottom-2.5 right-2.5 flex-row items-center gap-1.5 bg-surface rounded-full px-3 py-1.5">
                  <MaterialIcons name={media.kind === "video" ? "videocam" : "photo-camera"} size={14} color={colors.text} />
                  <Text className="text-xs font-semibold">Change</Text>
                </View>
              </>
            ) : (
              <View className="flex-row items-center gap-3">
                <MaterialIcons name="add-photo-alternate" size={24} color={colors.primaryDeep} />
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
              <Chips options={TIMES.map((t) => [t, best.includes(t) ? `✨ ${t}` : t] as const)} value={time} onChange={setTime} />
              <GText variant="caption">✨ Best times to post that day, when your audience is most active.</GText>
            </View>
          ) : null}
        </View>
      </View>
    </BottomSheet>
  );
}
