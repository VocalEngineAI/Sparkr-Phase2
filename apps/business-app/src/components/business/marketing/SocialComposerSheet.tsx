import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { ScheduledSocialPost, SocialAccount, SocialPlatform } from "@sparkr/shared";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import Field from "@sparkr/ui/components/Field";
import { Button, PlatformIcon, platformLabel, Segmented, Text } from "@sparkr/ui/components/kit";
import { G, GButton, GText } from "../google";
import { pickMedia } from "../../../lib/media";
import { MEDIA_LIBRARY, type LibraryMedia } from "../../../lib/sampleMedia";
import { MediaThumb } from "./MediaThumb";
import { DatePickerSheet, formatMinutes, isoDate, TimePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import { SelectField } from "@sparkr/ui/components/Picker";
import { bestTimes, dateAt, dayLabel, minutesOf, offsetOf } from "./plannerDates";

// Social media management: write once, then post now or schedule to the platforms you tick
// (Facebook + Instagram cross-posting and the rest). The "Post to" list starts from the
// business's default platforms, or from `initialPlatforms` when opened from one account.
// `initialCaption` comes from the AI caption generator; the content planner opens it with
// `initialMedia` and `initialSchedule` (day + best time) already filled in.
/** Platforms that only take video. */
const VIDEO_ONLY: SocialPlatform[] = ["tiktok", "youtube"];

let nextId = 1;

/**
 * A social profile as a round avatar (Later's profile picker): the platform's mark on white,
 * a blue ring and check when selected, a dashed outline and "+" when not connected yet.
 */
export function ProfileAvatar({
  platform,
  size = 48,
  selected,
  connected = true,
  onBand,
}: {
  platform: SocialPlatform;
  size?: number;
  selected?: boolean;
  connected?: boolean;
  /** Drawn on the blue band: white ring when selected. */
  onBand?: boolean;
}) {
  const ring = selected ? (onBand ? colors.white : G.blueText) : "transparent";
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2.5,
          borderColor: ring,
          padding: 2,
        }}
      >
        <View
          style={{
            flex: 1,
            borderRadius: size,
            backgroundColor: colors.white,
            alignItems: "center",
            justifyContent: "center",
            opacity: connected ? (selected || onBand ? 1 : 0.55) : 0.6,
            borderWidth: connected ? 0 : 1.5,
            borderStyle: "dashed",
            borderColor: G.textSecondary,
          }}
        >
          <PlatformIcon platform={platform} size={Math.round(size * 0.44)} />
        </View>
      </View>
      {selected && !onBand ? (
        <View style={{ position: "absolute", right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: G.blueText, borderWidth: 2, borderColor: colors.white, alignItems: "center", justifyContent: "center" }}>
          <MaterialIcons name="check" size={12} color={colors.white} />
        </View>
      ) : !connected ? (
        <View style={{ position: "absolute", right: -2, bottom: -2, width: 20, height: 20, borderRadius: 10, backgroundColor: G.textSecondary, borderWidth: 2, borderColor: colors.white, alignItems: "center", justifyContent: "center" }}>
          <MaterialIcons name="add" size={13} color={colors.white} />
        </View>
      ) : null}
    </View>
  );
}

/**
 * The time a schedule starts at: the day's evening best time, or (today) the next best time
 * still ahead, else the next half hour.
 */
function defaultTime(offset: number) {
  const best = bestTimes(dateAt(offset));
  if (offset > 0) return best[best.length - 1];
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const ahead = best.find((t) => minutesOf(t) > nowMin);
  if (ahead) return ahead;
  const next = Math.min(Math.ceil((nowMin + 15) / 30) * 30, 23 * 60 + 55);
  return formatMinutes(next);
}

/** Stand-in for Later-style AI caption writing until the LLM is wired up. */
function writeCaption(n: number, media: LibraryMedia | null) {
  const subject = media?.label && media.label !== "Upload" ? media.label.toLowerCase() : "tonight at the counter";
  const drafts = [
    `A little peek at ${subject} 👀 Come see it for yourself at Tang Sushie, Grand St.\n\n#nycsushi #omakase #tangsushie`,
    `This is your sign to book the counter this week 🍣 ${subject.charAt(0).toUpperCase() + subject.slice(1)}, fresh fish and good company. Members earn coins on every visit.\n\n#chinatownnyc #sushilover`,
    `Saving you a seat ✨ Tag who you're bringing to Tang Sushie.\n\n#nycfood #handroll #tangsushie`,
  ];
  return drafts[n % drafts.length];
}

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
  library = MEDIA_LIBRARY,
  onConnect,
  onClose,
  onSubmit,
}: {
  /** The media library to pick from (sample media plus this session's uploads). */
  library?: LibraryMedia[];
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
  const [drafts, setDrafts] = useState(0); // AI captions written so far
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setDrafts(0);
    setCaption(initialCaption ?? "");
    setPlatforms((initialPlatforms ?? defaultPlatforms).filter((p) => connected.includes(p)));
    setMedia(initialMedia ?? null);
    setMode(initialSchedule ? "schedule" : "now");
    setDay(String(initialSchedule?.offset ?? 0));
    setTime(initialSchedule?.time ?? defaultTime(initialSchedule?.offset ?? 0));
    setTouched(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, initialCaption, initialPlatforms, initialMedia, initialSchedule]);

  const offset = Number(day);
  const best = bestTimes(dateAt(offset));
  // A scheduled time must still be ahead of now.
  const nowMinutes = (() => {
    const n = new Date();
    return n.getHours() * 60 + n.getMinutes();
  })();
  const inPast = mode === "schedule" && offset === 0 && minutesOf(time) <= nowMinutes;
  const summary = (() => {
    if (offset === 0) {
      const mins = minutesOf(time) - nowMinutes;
      if (mins <= 0) return null;
      return mins < 60 ? `in ${mins} min` : `in about ${Math.round(mins / 60)} hr`;
    }
    return offset === 1 ? "tomorrow" : `in ${offset} days`;
  })();

  const toggle = (p: SocialPlatform) => setPlatforms((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));
  const allOn = connected.length > 0 && connected.every((p) => platforms.includes(p));
  const needsVideo = platforms.filter((p) => VIDEO_ONLY.includes(p));
  const videoMissing = needsVideo.length > 0 && media?.kind !== "video";
  const valid = !!caption.trim() && platforms.length > 0 && !videoMissing && !inPast;

  const submit = () => {
    setTouched(true);
    if (!valid) return;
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
      title="Create post"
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
        {/* Profiles: Later-style avatar row; tap to include or leave out */}
        <View>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
            <View style={{ flex: 1 }}>
              <GText variant="label">Post to</GText>
              <GText variant="caption">{count === 0 ? "Tap a profile to include it" : `${count} of ${connected.length} profiles`}</GText>
            </View>
            {connected.length > 1 ? (
              <GButton label={allOn ? "Clear" : "Select all"} variant="text" compact onPress={() => setPlatforms(allOn ? [] : connected)} />
            ) : null}
          </View>
          <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingRight: 8 }}>
            {accounts.map((a) => {
              const on = platforms.includes(a.platform);
              return (
                <Button
                  key={a.platform}
                  variant="ghost"
                  className="h-auto w-[62px] flex-col gap-1.5 px-0 py-1 rounded-2xl active:bg-transparent active:opacity-80"
                  onPress={() => (a.connected ? toggle(a.platform) : onConnect?.(a.platform))}
                  accessibilityRole={a.connected ? "checkbox" : "button"}
                  accessibilityState={a.connected ? { checked: on } : undefined}
                  accessibilityLabel={a.connected ? `${platformLabel(a.platform)}, ${a.handle ?? ""}` : `Connect ${platformLabel(a.platform)}`}
                >
                  <ProfileAvatar platform={a.platform} size={52} selected={on} connected={a.connected} />
                  <GText variant="caption" numberOfLines={1} color={on ? G.text : G.textSecondary} style={{ fontSize: 11 }}>
                    {a.connected ? platformLabel(a.platform) : "Connect"}
                  </GText>
                </Button>
              );
            })}
          </ScrollView>
          {touched && count === 0 ? <Text className="text-xs text-coral mt-2">Pick at least one profile.</Text> : null}
        </View>

        {/* Media: the chosen photo or clip, or pick one from the library / upload */}
        <View>
          <GText variant="label" style={{ marginBottom: 8 }}>
            Media
          </GText>
          {media ? (
            <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
              <MediaThumb media={media} style={{ width: 96, height: 120, borderRadius: 14 }} iconSize={24} />
              <View style={{ flex: 1, gap: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <MaterialIcons name={media.kind === "video" ? "videocam" : "photo"} size={16} color={G.textSecondary} />
                  <GText variant="body" numberOfLines={1} style={{ flex: 1 }}>
                    {media.label || (media.kind === "video" ? "Your video" : "Your photo")}
                  </GText>
                </View>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <GButton label="Change" icon="swap-horiz" variant="tonal" compact onPress={() => setMedia(null)} />
                  <GButton label="Remove" variant="text" compact onPress={() => setMedia(null)} />
                </View>
              </View>
            </View>
          ) : (
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
              <Button
                variant="ghost"
                className="h-[88px] w-[70px] flex-col gap-1 rounded-xl p-0 bg-primaryTint active:bg-primaryTint active:opacity-80"
                style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: G.blueText }}
                onPress={async () => {
                  const picked = await pickMedia({ video: true });
                  if (picked) setMedia({ id: "picked", kind: picked.kind, label: "", uri: picked.uri });
                }}
                accessibilityLabel="Upload a photo or video"
              >
                <MaterialIcons name="add-photo-alternate" size={22} color={G.blueText} />
                <GText variant="caption" weight="medium" color={G.blueText} style={{ fontSize: 11 }}>
                  Upload
                </GText>
              </Button>
              {library.map((m) => (
                <Button
                  key={m.id}
                  variant="ghost"
                  className="h-[88px] w-[70px] p-0 rounded-xl active:bg-transparent active:opacity-80"
                  style={{ overflow: "hidden" }}
                  onPress={() => setMedia(m)}
                  accessibilityLabel={`Use ${m.kind === "video" ? "clip" : "photo"}: ${m.label}`}
                >
                  <MediaThumb media={m} still={m.kind === "video"} iconSize={16} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                </Button>
              ))}
            </ScrollView>
          )}
          {needsVideo.length && media?.kind !== "video" ? (
            <Text className={touched ? "text-xs text-coral mt-2" : "text-xs text-textMuted mt-2"}>
              {needsVideo.map(platformLabel).join(" and ")} {needsVideo.length > 1 ? "need" : "needs"} a video.
            </Text>
          ) : !media ? (
            <Text className="text-xs text-textMuted mt-2">Optional for Facebook. Required elsewhere.</Text>
          ) : null}
        </View>

        {/* Caption, with the AI caption writer */}
        <View>
          <Field
            label="Caption"
            hint="What's happening at Tang Sushie?"
            value={caption}
            onChangeText={setCaption}
            multiline
            error={touched && !caption.trim() ? "Write a caption." : null}
            helper={caption ? `${caption.length} characters` : undefined}
          />
          <View style={{ flexDirection: "row", marginTop: 8 }}>
            <GButton
              label={drafts ? "Write another" : "Write with AI"}
              icon="auto-awesome"
              variant="tonal"
              compact
              onPress={() => {
                setCaption(writeCaption(drafts, media));
                setDrafts((n) => n + 1);
              }}
            />
          </View>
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
            <View style={{ marginTop: 6 }}>
              {/* Date and time fields, each opening its picker */}
              <View style={{ flexDirection: "row", gap: 16 }}>
                <View style={{ flex: 1.3 }}>
                  <SelectField label="Date" value={dayLabel(offset)} onPress={() => setDateOpen(true)} />
                </View>
                <View style={{ flex: 1 }}>
                  <SelectField label="Time" value={time} onPress={() => setTimeOpen(true)} />
                </View>
              </View>
              {inPast ? <Text className="text-xs text-coral mt-2">That time has passed. Pick a later time.</Text> : null}

              {/* Best times for that day: one tap */}
              <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
                <MaterialIcons name="auto-awesome" size={16} color={G.amberText} />
                <GText variant="caption">Best times</GText>
                {best.map((t) => {
                  const on = t === time;
                  const past = offset === 0 && minutesOf(t) <= nowMinutes;
                  return (
                    <Button
                      key={t}
                      size="sm"
                      variant={on ? "default" : "outline"}
                      className="h-8 px-3"
                      disabled={past}
                      onPress={() => setTime(t)}
                      accessibilityState={{ selected: on, disabled: past }}
                    >
                      <Text className="text-xs">{t}</Text>
                    </Button>
                  );
                })}
              </View>

              {/* Plain-language summary */}
              {!inPast ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14, backgroundColor: G.blueTint, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 }}>
                  <MaterialIcons name="event-available" size={18} color={G.blueText} />
                  <GText variant="body" style={{ flex: 1 }}>
                    Posts {dayLabel(offset) === "Today" || dayLabel(offset) === "Tomorrow" ? dayLabel(offset).toLowerCase() : `on ${dayLabel(offset)}`} at {time}
                    {summary ? <GText variant="body" color={G.textSecondary}>{` · ${summary}`}</GText> : null}
                  </GText>
                </View>
              ) : null}

              {/* Pickers stack inside this sheet (iOS shows one modal tree at a time) */}
              <DatePickerSheet
                visible={dateOpen}
                onClose={() => setDateOpen(false)}
                title="Schedule date"
                value={isoDate(dateAt(offset))}
                minDate={isoDate(dateAt(0))}
                onSelect={(iso) => {
                  const [y, m, d] = iso.split("-").map(Number);
                  const next = offsetOf(new Date(y, m - 1, d));
                  setDay(String(next));
                  // Moving to today with a time already gone: jump to the next open time.
                  if (next === 0 && minutesOf(time) <= nowMinutes) setTime(defaultTime(0));
                }}
              />
              <TimePickerSheet visible={timeOpen} onClose={() => setTimeOpen(false)} title="Schedule time" value={minutesOf(time)} onSelect={(mins) => setTime(formatMinutes(mins))} />
            </View>
          ) : null}
        </View>
      </View>
    </BottomSheet>
  );
}
