import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { mockSegments, type SmsCampaign } from "@sparkr/shared";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import Field from "@sparkr/ui/components/Field";
import { PhotoField } from "@sparkr/ui/components/PhotoPicker";
import { Photo } from "@sparkr/ui/components/Photo";
import { Button, FieldGroup, PresetChoice, Segmented, Text } from "@sparkr/ui/components/kit";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { pickPhoto } from "../../../lib/media";
import { cn } from "@sparkr/ui/lib/utils";
import { Icon } from "@sparkr/ui/components/icons";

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

  const changePhoto = async () => {
    const picked = await pickPhoto({ wide: true });
    if (picked) setPhoto(picked);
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
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" onPress={submit} disabled={touched && !valid}>
            <Icon name={timing === "later" ? "calendar-outline" : "paper-plane-outline"} size={16} color={colors.onPrimary} />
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
          {touched && !audience ? <Text className="text-xs text-coral mt-1.5">Choose who gets it.</Text> : null}
        </View>

        {picture ? (
          <View>
            {/* The shared add-photo frame until a photo is picked; then the picture as it goes
                out, with the sign the first name is written on. */}
            {photo ? <PhotoSign uri={photo} name={SAMPLE_NAME} onPick={changePhoto} onRemove={() => setPhoto(null)} /> : <PhotoField uri={null} label="Add team photo" onChange={setPhoto} />}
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
            helper={picture ? `${message.length} characters` : `${message.length}/160${parts > 1 ? ` · sends as ${parts} texts each` : ""}`}
          />
          <View className="flex-row items-center justify-between mt-2">
            <Button variant="secondary" size="sm" className="h-9 px-3.5" onPress={draft}>
              <Icon name="sparkles-outline" size={15} color={colors.primaryDeep} />
              <Text>{drafts ? "Try another" : "Write with AI"}</Text>
            </Button>
          </View>
        </View>

        <FieldGroup label="When">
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
              <FieldGroup label="Repeat">
                <PresetChoice options={REPEATS} value={repeat} onChange={setRepeat} />
              </FieldGroup>
            </View>
          ) : null}
        </FieldGroup>

        {/* The live credit count, or the shortfall. */}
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
        options={AUDIENCES.map((s) => ({
          key: s.id,
          label: `${audienceLabel(s)} · ${s.count.toLocaleString("en-US")}`,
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
 * The picture message: the team photo (the brand gradient until one is picked) with the
 * blank sign AI writes each customer's first name on. In the composer it carries the Change
 * pill and a ✕ like the shared photo field; also used, smaller, in the chat.
 */
export function PhotoSign({
  uri,
  name,
  onPick,
  onRemove,
  compact,
}: {
  uri?: string | null;
  name: string;
  /** Shows the change control. */
  onPick?: () => void;
  /** Shows the ✕ that takes the photo off. */
  onRemove?: () => void;
  /** Small, for chat bubbles. */
  compact?: boolean;
}) {
  return (
    <View className={cn("items-center justify-end overflow-hidden", compact ? "rounded-2xl aspect-[4/3] pb-3" : "rounded-[20px] aspect-[16/10] pb-7")}>
      <Photo uri={uri ?? undefined} fill icon="people-outline" />
      <View className={cn("bg-surface rounded-lg border-2 border-border", compact ? "px-3 py-1" : "px-5 py-2")} style={{ transform: [{ rotate: "-3deg" }] }}>
        <Text className={cn("font-extrabold", compact ? "text-sm" : "text-xl")}>Hi {name}!</Text>
      </View>
      {onPick ? (
        <Button variant="ghost" size="sm" className="absolute bottom-2.5 right-2.5 h-8 px-3 bg-surface active:bg-surface active:opacity-80" onPress={onPick} accessibilityLabel="Change photo">
          <Icon name="camera-outline" size={14} color={colors.text} />
          <Text className="text-xs">Change</Text>
        </Button>
      ) : null}
      {onRemove ? (
        <Button variant="ghost" size="icon" className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-surface active:bg-surface active:opacity-80" onPress={onRemove} accessibilityLabel="Remove photo">
          <Icon name="close" size={16} color={colors.text} />
        </Button>
      ) : null}
    </View>
  );
}
