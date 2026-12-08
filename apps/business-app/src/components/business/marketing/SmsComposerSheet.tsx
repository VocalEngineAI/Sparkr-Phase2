import React, { useEffect, useState } from "react";
import { Alert, Image, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockSegments, type SmsCampaign } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "../DateTimeSheets";
import Field from "../Field";
import { Button, Chips, Segmented, Text } from "../kit";
import { PickerSheet, SelectField } from "../Picker";
import { pickMedia } from "../../../lib/media";
import { cn } from "../../../lib/utils";

// Features 4–5: one new message to opted-in customers, as a plain text or a picture message
// (the team photo with each customer's first name written on the sign by AI). Send it to
// everyone (deals, promotions) or to one or more segments, write or AI-draft the copy, then
// send now or schedule it (daily up to monthly repeats). Credits are checked here; the
// screen owns the balances.

/** The "everyone opted in" segment: broadcasts (deals, promotions) go to it. */
const EVERYONE = "seg_7";
const everyone = mockSegments.find((s) => s.id === EVERYONE)!;
/** Everyone first, then the segments in their saved order. */
const AUDIENCES = [everyone, ...mockSegments.filter((s) => s.id !== EVERYONE)];
const audienceLabel = (s: (typeof mockSegments)[number]) => (s.id === EVERYONE ? "Everyone opted in" : s.name);

let nextId = 1;

/** Preview name for the sign and the {first name} tag. */
const SAMPLE_NAME = "Maya";

// Stand-in for the AI copywriter until the LLM is wired up: Tang Sushie drafts, cycled on
// "Try another". Picture drafts carry the {first name} tag the sign uses.
const DRAFTS: Record<SmsCampaign["kind"], string[]> = {
  sms: [
    "Tang Sushie: $5 hand rolls are back, weekdays 4–6 PM. Show this text for a free miso soup. Reply STOP to opt out.",
    "Happy birthday from Tang Sushie! 🎂 Enjoy a free dessert on us this week. Reply STOP to opt out.",
    "We miss you at Tang Sushie! Here's 10% off your next visit, valid 14 days. Reply STOP to opt out.",
    "Omakase Night is Friday and 6 seats are left. Members book first: tap to reserve. Reply STOP to opt out.",
  ],
  mms: [
    "Hey {first name}, we missed you! 10% off at Tang Sushie this week. Reply STOP to opt out.",
    "{first name}, Chef Tang saved you a counter seat. Hand rolls are $5 till 6 PM. Reply STOP to opt out.",
    "Happy birthday, {first name}! 🎂 Dessert is on us any day this week. Reply STOP to opt out.",
  ],
};

const REPEATS = [
  ["once", "Once"],
  ["daily", "Daily"],
  ["weekly", "Weekly"],
  ["monthly", "Monthly"],
] as const;
type Repeat = (typeof REPEATS)[number][0];

/** A campaign name from the first few words of the message. */
function nameFrom(message: string) {
  const words = message
    .replace(/Reply STOP.*$/i, "")
    .replace(/\{first name\},?\s*/gi, "")
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join(" ");
  return words.replace(/[.,!:]+$/, "") || "SMS campaign";
}

/** "YYYY-MM-DD" → "Dec 6" (the campaign's `when` format). */
const shortDate = (iso: string) => formatDate(iso).split(", ")[1];

export function SmsComposerSheet({
  visible,
  credits,
  initialAudienceId,
  initialKind,
  onClose,
  onSend,
  onSchedule,
}: {
  visible: boolean;
  credits: { sms: number; mms: number };
  /** Preselect the audience (opened from that audience's chat). */
  initialAudienceId?: string;
  initialKind?: SmsCampaign["kind"];
  onClose: () => void;
  /** Sends now: the campaign is already marked sent; the caller takes the credits. */
  onSend: (campaign: SmsCampaign) => void;
  onSchedule: (campaign: SmsCampaign) => void;
}) {
  const [kind, setKind] = useState<SmsCampaign["kind"]>("sms");
  const [audienceIds, setAudienceIds] = useState<string[]>([]);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [drafts, setDrafts] = useState(0);
  const [photo, setPhoto] = useState<string | null>(null);
  const [timing, setTiming] = useState<"now" | "later">("now");
  const [date, setDate] = useState(isoDate(new Date()));
  const [time, setTime] = useState(11 * 60);
  const [repeat, setRepeat] = useState<Repeat>("once");
  const [sheet, setSheet] = useState<"date" | "time" | null>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setKind(initialKind ?? "sms");
    setAudienceIds(initialAudienceId ? [initialAudienceId] : []);
    setMessage("");
    setDrafts(0);
    setPhoto(null);
    setTiming("now");
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDate(isoDate(tomorrow));
    setTime(11 * 60);
    setRepeat("once");
    setTouched(false);
  }, [visible, initialAudienceId, initialKind]);

  const chosen = AUDIENCES.filter((s) => audienceIds.includes(s.id));
  const audience = chosen.length ? chosen : null;
  const several = chosen.length > 1;
  const audienceName = chosen.length <= 2 ? chosen.map(audienceLabel).join(" + ") : `${audienceLabel(chosen[0])} + ${chosen.length - 1} more`;
  const picture = kind === "mms";
  const available = picture ? credits.mms : credits.sms;
  // Members in several segments get it once, and nobody beyond everyone opted in. The real
  // de-duplicated count comes from the backend; until then, the sum capped at everyone.
  const needed = Math.min(
    chosen.reduce((n, s) => n + s.count, 0),
    everyone.count
  );

  /** Everyone already covers every segment, so picking it clears the rest and vice versa. */
  const toggleAudience = (id: string) =>
    setAudienceIds((list) => {
      if (list.includes(id)) return list.filter((x) => x !== id);
      if (id === EVERYONE) return [EVERYONE];
      return [...list.filter((x) => x !== EVERYONE), id];
    });
  const short = needed > available;
  const parts = picture ? 1 : Math.max(1, Math.ceil(message.length / 160));
  const valid = !!audience && !!message.trim() && (!picture || !!photo) && !short;

  const draft = () => {
    const list = DRAFTS[kind];
    setMessage(list[drafts % list.length]);
    setDrafts((n) => n + 1);
  };

  const choosePhoto = async () => {
    const picked = await pickMedia();
    if (picked) setPhoto(picked.uri);
  };

  const when =
    timing === "now"
      ? "Just now"
      : repeat === "once"
        ? `${shortDate(date)} · ${formatMinutes(time)}`
        : `${repeat[0].toUpperCase()}${repeat.slice(1)} from ${shortDate(date)} · ${formatMinutes(time)}`;

  const build = (status: SmsCampaign["status"]): SmsCampaign => ({
    id: `sms_new_${nextId++}`,
    name: nameFrom(message),
    message: message.trim(),
    kind,
    audience: chosen.length === 1 ? chosen[0].name : audienceName,
    audienceId: chosen.length === 1 ? chosen[0].id : undefined,
    status,
    when,
    recipients: needed,
    ...(status === "sent" ? { delivered: Math.round(needed * (picture ? 0.97 : 0.985)), clicks: 0 } : {}),
  });

  const submit = () => {
    setTouched(true);
    if (!valid || !audience) return;
    if (timing === "later") {
      onSchedule(build("scheduled"));
      return;
    }
    Alert.alert(
      `Send to ${needed.toLocaleString("en-US")} customers now?`,
      picture
        ? `${audienceName}. Each picture carries the customer's first name on your photo and uses ${needed} picture credits.`
        : `${audienceName}. Uses ${needed * parts} of your ${available.toLocaleString("en-US")} SMS credits.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Send", onPress: () => onSend(build("sent")) },
      ]
    );
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="New message"
      subtitle="Goes to customers who opted in to SMS."
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" onPress={submit} disabled={touched && !valid}>
            <Ionicons name={timing === "later" ? "calendar-outline" : "paper-plane-outline"} size={16} color={colors.onPrimary} />
            <Text>{timing === "later" ? "Schedule" : audience ? `Send to ${needed.toLocaleString("en-US")}` : "Send"}</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        <Segmented
          options={[
            ["sms", "Text"],
            ["mms", "Picture"],
          ]}
          value={kind}
          onChange={(k) => {
            setKind(k);
            setDrafts(0);
          }}
        />

        <View>
          <SelectField label="Send to" value={audience ? `${audienceName} · ${needed.toLocaleString("en-US")}` : undefined} onPress={() => setAudienceOpen(true)} />
          {several ? <Text className="text-xs text-textMuted mt-1.5">Members in more than one segment get it once.</Text> : null}
          {touched && !audience ? <Text className="text-xs text-coral mt-1.5">Choose who gets it.</Text> : null}
        </View>

        {picture ? (
          <View>
            <PhotoSign uri={photo} name={SAMPLE_NAME} onPick={choosePhoto} />
            {touched && !photo ? <Text className="text-xs text-coral mt-1.5">Add the team photo.</Text> : null}
          </View>
        ) : null}

        <View>
          <Field
            label="Message"
            hint={picture ? "Hey {first name}, …" : "e.g. $5 hand rolls are back, weekdays 4–6 PM."}
            value={message}
            onChangeText={setMessage}
            multiline
            error={touched && !message.trim() ? "Write the message." : null}
            helper={
              picture
                ? `${message.length} characters · {first name} becomes each customer's name.`
                : `${message.length}/160${parts > 1 ? ` · sends as ${parts} texts each` : ""}`
            }
          />
          <View className="flex-row items-center justify-between mt-2">
            <Button variant="secondary" size="sm" className="h-9 px-3.5" onPress={draft}>
              <Ionicons name="sparkles-outline" size={15} color={colors.primaryDeep} />
              <Text>{drafts ? "Try another" : "Write with AI"}</Text>
            </Button>
            {picture && message ? <Text className="text-xs text-textMuted">Shown under the photo.</Text> : null}
          </View>
        </View>

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">WHEN</Text>
          <Segmented
            options={[
              ["now", "Send now"],
              ["later", "Schedule"],
            ]}
            value={timing}
            onChange={setTiming}
          />
          {timing === "later" ? (
            <View className="mt-1 gap-3">
              <View className="flex-row gap-5">
                <SelectField className="flex-1" label="Date" value={formatDate(date)} onPress={() => setSheet("date")} />
                <SelectField className="flex-1" label="Time" value={formatMinutes(time)} onPress={() => setSheet("time")} />
              </View>
              <View>
                <Text className="text-xs font-semibold text-textMuted mb-2">REPEAT</Text>
                <Chips options={REPEATS} value={repeat} onChange={setRepeat} />
              </View>
            </View>
          ) : null}
        </View>

        {audience ? (
          <Text className={cn("text-xs leading-[18px]", short ? "text-coral" : "text-textMuted")}>
            {short
              ? `Needs ${(needed - available).toLocaleString("en-US")} more ${picture ? "picture" : "SMS"} credits. Buy a bundle or pick a smaller audience.`
              : `${needed.toLocaleString("en-US")} recipients · uses ${(needed * parts).toLocaleString("en-US")} of ${available.toLocaleString("en-US")} ${picture ? "picture" : "SMS"} credits${
                  timing === "later" ? " when it sends" : ""
                }.`}
          </Text>
        ) : null}
      </View>

      <PickerSheet
        visible={audienceOpen}
        onClose={() => setAudienceOpen(false)}
        title="Send to"
        subtitle="Everyone for deals and promotions, or pick one or more segments. Only opted-in members are counted."
        options={AUDIENCES.map((s) => ({
          key: s.id,
          label: `${audienceLabel(s)} · ${s.count.toLocaleString("en-US")}`,
          description: s.id === EVERYONE ? "Deals, promotions and news for all SMS subscribers" : s.description,
          tone: s.count > available ? ("warning" as const) : ("primary" as const),
        }))}
        values={audienceIds}
        onToggle={toggleAudience}
      />

      <DatePickerSheet visible={sheet === "date"} onClose={() => setSheet(null)} title="Send on" value={date} minDate={isoDate(new Date())} onSelect={setDate} />
      <TimePickerSheet visible={sheet === "time"} onClose={() => setSheet(null)} title="Send at" value={time} onSelect={setTime} />
    </BottomSheet>
  );
}

/**
 * The picture message: the team photo (or a blue stand-in until one is picked) with the
 * blank sign AI writes each customer's first name on. Also used, smaller, in the chat.
 */
export function PhotoSign({
  uri,
  name,
  onPick,
  compact,
}: {
  uri?: string | null;
  name: string;
  /** Shows the add / change control. */
  onPick?: () => void;
  /** Small, for chat bubbles. */
  compact?: boolean;
}) {
  return (
    <View className={cn("rounded-2xl bg-primary items-center justify-end overflow-hidden", compact ? "aspect-[4/3] pb-3" : "aspect-[16/10] pb-7")}>
      {uri ? (
        <Image source={{ uri }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
      ) : (
        <Ionicons name="people" size={compact ? 54 : 84} color={colors.primaryLight} style={{ position: "absolute", top: compact ? 12 : 22 }} />
      )}
      <View className={cn("bg-surface rounded-lg border-2 border-border", compact ? "px-3 py-1" : "px-5 py-2")} style={{ transform: [{ rotate: "-3deg" }] }}>
        <Text className={cn("font-extrabold", compact ? "text-sm" : "text-xl")}>Hi {name}!</Text>
      </View>
      {onPick ? (
        <View className="absolute top-3 right-3">
          <Button variant="ghost" size="sm" className="h-8 px-3 bg-surface active:bg-surface active:opacity-80" onPress={onPick}>
            <Ionicons name="camera-outline" size={14} color={colors.text} />
            <Text className="text-xs font-semibold">{uri ? "Change" : "Add team photo"}</Text>
          </Button>
        </View>
      ) : null}
      {!uri && onPick ? (
        <Text className="absolute bottom-1.5 text-[11px] text-primaryLight">One real photo of your team holding a blank sign</Text>
      ) : null}
    </View>
  );
}
