import React, { useEffect, useMemo, useState } from "react";
import { Image, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { ScheduledSocialPost, SocialAccount, SocialPlatform } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Chips, PlatformIcon, platformLabel, Segmented, Text } from "../kit";
import { pickMedia, type PickedMedia } from "../../../lib/media";
import { cn } from "../../../lib/utils";

// Social media management: write once, then post now or schedule to several connected
// platforms together (Facebook + Instagram cross-posting). `initialCaption` comes from the AI
// caption generator.

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIMES = ["9:00 AM", "11:00 AM", "12:30 PM", "3:30 PM", "5:00 PM", "6:00 PM", "7:30 PM"] as const;

let nextId = 1;

export function SocialComposerSheet({
  visible,
  accounts,
  initialCaption,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  accounts: SocialAccount[];
  initialCaption?: string;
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
    setPlatforms(connected.filter((p) => p === "instagram" || p === "facebook"));
    setMedia(null);
    setMode("now");
    setDay("0");
    setTime("6:00 PM");
    setTouched(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialCaption]);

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
  const valid = !!caption.trim() && platforms.length > 0;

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

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="New post"
      subtitle="Write once, post everywhere you pick."
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" onPress={submit} disabled={touched && !valid}>
            <Ionicons name={mode === "now" ? "paper-plane-outline" : "calendar-outline"} size={16} color={colors.onPrimary} />
            <Text>{mode === "now" ? "Post now" : "Schedule"}</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">POST TO</Text>
          <View className="flex-row flex-wrap gap-2">
            {connected.map((p) => {
              const on = platforms.includes(p);
              return (
                <Button
                  key={p}
                  size="sm"
                  variant={on ? "default" : "secondary"}
                  className="h-9 px-3"
                  onPress={() => toggle(p)}
                  accessibilityState={{ checked: on }}
                >
                  <PlatformIcon platform={p} size={14} />
                  <Text className={cn("text-[13px]", on && "text-white")}>{platformLabel(p)}</Text>
                </Button>
              );
            })}
          </View>
          {touched && platforms.length === 0 ? <Text className="text-xs text-coral mt-2">Pick at least one platform.</Text> : null}
        </View>

        <Field
          label="Caption"
          hint="What's happening at Tang Sushie?"
          value={caption}
          onChangeText={setCaption}
          multiline
          error={touched && !caption.trim() ? "Write a caption." : null}
          helper={platforms.includes("tiktok") || platforms.includes("youtube") ? "TikTok and YouTube need a video." : undefined}
        />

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
                <Ionicons name={media.kind === "video" ? "videocam" : "camera"} size={14} color={colors.text} />
                <Text className="text-xs font-semibold">Change</Text>
              </View>
            </>
          ) : (
            <View className="flex-row items-center gap-3">
              <Ionicons name="images-outline" size={22} color={colors.primary} />
              <View>
                <Text className="text-sm font-semibold text-text">Add a photo or video</Text>
                <Text className="text-xs text-textMuted">Optional for Facebook. Required elsewhere.</Text>
              </View>
            </View>
          )}
        </Button>

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">WHEN</Text>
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
