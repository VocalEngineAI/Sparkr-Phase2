import React, { useState } from "react";
import { Alert, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockCustomers, mockSegments, mockSmsCredits } from "@sparkr/shared";
import Field from "../../../components/business/Field";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "../../../components/business/DateTimeSheets";
import {
  Button,
  Card,
  IconCircle,
  InfoBanner,
  LinkButton,
  ListCard,
  ListRow,
  Screen,
  Section,
  Segmented,
  shadows,
  Text,
  type IconName,
} from "../../../components/business/kit";
import { SelectField } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { cn } from "../../../lib/utils";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Feature 10 segments + Features 4–5 messaging. Pick a segment (last check-in 1/3/6 months,
// offers claimed, birthdays, new but not returned, opted in), then message the whole
// segment by SMS or personalised picture message (MMS) right here: AI-drafted copy, send
// now or schedule, and a credit check. Messaging is per segment, never per member, and
// only members who opted in to SMS receive it.

const ICONS: Record<string, IconName> = {
  seg_1: "gift-outline",
  seg_2: "time-outline",
  seg_3: "time-outline",
  seg_4: "time-outline",
  seg_5: "person-outline",
  seg_6: "pricetag-outline",
  seg_7: "chatbubble-outline",
};

// Which demo members fall in each segment (the real filter runs server-side later).
const MATCH: Record<string, (c: (typeof mockCustomers)[number]) => boolean> = {
  seg_1: (c) => c.birthday.startsWith("Dec"),
  seg_2: (c) => /month|months/.test(c.lastVisit),
  seg_3: (c) => /[3-9] months/.test(c.lastVisit),
  seg_4: (c) => /[6-9] months/.test(c.lastVisit),
  seg_5: (c) => c.visits <= 1,
  seg_6: (c) => c.visits >= 10,
  seg_7: (c) => c.smsOptIn,
};

const DRAFTS = {
  promo: "Tang Sushie: $5 hand rolls are back, weekdays 4–6 PM. Show this text for a free miso soup. Reply STOP to opt out.",
  birthday: "Happy birthday from Tang Sushie! 🎂 Enjoy a free dessert on us this week. Reply STOP to opt out.",
  winback: "We miss you at Tang Sushie! Here's 10% off your next visit, valid 14 days. Reply STOP to opt out.",
  welcome: "Thanks for joining Tang Sushie! Come back this month and your second visit earns double coins. Reply STOP to opt out.",
} as const;
type DraftKey = keyof typeof DRAFTS;

// The AI suggestion that fits each segment best, offered first.
const SUGGESTED: Record<string, DraftKey> = {
  seg_1: "birthday",
  seg_2: "winback",
  seg_3: "winback",
  seg_4: "winback",
  seg_5: "welcome",
  seg_6: "promo",
  seg_7: "promo",
};

const DRAFT_LABEL: Record<DraftKey, string> = { promo: "Promo", birthday: "Birthday", winback: "Win-back", welcome: "Welcome back" };

const OPT_IN_RATE = (mockSegments.find((s) => s.id === "seg_7")?.count ?? 0) / mockBusiness.memberCount;
const PREVIEW_LIMIT = 4;

export default function SegmentsScreen({ navigation }: CustomersScreenProps<"Segments">) {
  const [selected, setSelected] = useState(mockSegments[0].id);
  const [showAll, setShowAll] = useState(false);
  const segment = mockSegments.find((s) => s.id === selected)!;
  const members = mockCustomers.filter(MATCH[selected] ?? (() => false));
  const shownMembers = showAll ? members : members.slice(0, PREVIEW_LIMIT);

  return (
    <Screen jumpLinks={[{ key: "members", label: "Members", icon: "people-outline" }, { key: "message", label: "Message", icon: "chatbubble-outline" }]}>
      <InfoBanner
        icon="chatbubbles-outline"
        text="Choose a segment, then send it an SMS or a personalised picture message. Only members who opted in to SMS receive it."
      />

      <View className="gap-3">
        {mockSegments.map((s) => {
          const on = s.id === selected;
          return (
            <Button
              key={s.id}
              variant="outline"
              className={cn("h-auto justify-start gap-0 rounded-card p-4 border-2", on ? "border-primaryDeep" : "border-transparent")}
              style={shadows.card}
              onPress={() => {
                setSelected(s.id);
                setShowAll(false);
              }}
              accessibilityState={{ selected: on }}
            >
              <View className="mr-3">
                <IconCircle icon={ICONS[s.id] ?? "people-outline"} tone="primary" filled={on} size={40} />
              </View>
              <View className="flex-1">
                <Text className="font-semibold text-base">{s.name}</Text>
                <Text className="text-sm text-textMuted">{s.description}</Text>
              </View>
              <Text className="text-lg font-extrabold ml-2">{s.count}</Text>
            </Button>
          );
        })}
      </View>

      <Composer key={segment.id} segmentId={segment.id} segmentName={segment.name} count={segment.count} sampleName={members[0]?.name} onBuyCredits={() => navigation.getParent()?.navigate("Marketing", { screen: "Messaging", initial: false })} />

      <Section
        id="members"
        title="Members in this segment"
        subtitle={`${segment.count.toLocaleString("en-US")} total`}
        action={members.length > PREVIEW_LIMIT ? <LinkButton label={showAll ? "Show less" : "Show all"} onPress={() => setShowAll((v) => !v)} /> : undefined}
      >
        {members.length === 0 ? (
          <Text className="text-sm text-textMuted">No demo members in this segment.</Text>
        ) : (
          <ListCard>
            {shownMembers.map((c, i) => (
              <ListRow
                key={c.id}
                title={c.name}
                subtitle={`Last visit ${c.lastVisit.toLowerCase()} · ${c.smsOptIn ? "gets SMS" : "no SMS consent"}`}
                onPress={() => navigation.navigate("CustomerDetail", { customerId: c.id })}
                last={i === shownMembers.length - 1}
              />
            ))}
          </ListCard>
        )}
      </Section>
    </Screen>
  );
}

/** SMS / picture-message composer for the selected segment. Remounts per segment (keyed). */
function Composer({
  segmentId,
  segmentName,
  count,
  sampleName,
  onBuyCredits,
}: {
  segmentId: string;
  segmentName: string;
  count: number;
  sampleName?: string;
  onBuyCredits: () => void;
}) {
  const toast = useToast();
  const suggested = SUGGESTED[segmentId] ?? "promo";
  const [kind, setKind] = useState<"sms" | "mms">("sms");
  const [message, setMessage] = useState("");
  const [when, setWhen] = useState<"now" | "later">("now");
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return isoDate(d);
  });
  const [time, setTime] = useState(11 * 60); // 11:00 AM
  const [sheet, setSheet] = useState<"date" | "time" | null>(null);

  const recipients = segmentId === "seg_7" ? count : Math.round(count * OPT_IN_RATE);
  const credits = kind === "sms" ? mockSmsCredits.sms : mockSmsCredits.mms;
  const parts = kind === "sms" ? Math.max(1, Math.ceil(message.length / 160)) : 1;
  const needed = recipients * parts;
  const short = needed > credits;
  const firstName = sampleName?.split(" ")[0] ?? "Kenny";
  const label = kind === "sms" ? "SMS" : "picture message";

  const send = () => {
    if (when === "later") {
      toast.success("Message scheduled", `${formatDate(date)} at ${formatMinutes(time)} · ${recipients} members`);
      setMessage("");
      return;
    }
    Alert.alert(
      `Send ${label} to ${recipients} members?`,
      `Uses ${needed} ${kind === "sms" ? "SMS" : "picture-message"} credits. Members without SMS consent are skipped.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: () => {
            toast.success(`Sent to ${recipients} members`, segmentName);
            setMessage("");
          },
        },
      ]
    );
  };

  return (
    <Section id="message" title={`Message “${segmentName}”`}>
      <Card>
        <Segmented
          options={[
            ["sms", "SMS"],
            ["mms", "Picture message"],
          ]}
          value={kind}
          onChange={setKind}
        />

        {kind === "mms" ? (
          <View className="mt-4">
            <View className="w-full aspect-[16/10] rounded-2xl bg-primary items-center justify-end pb-5 overflow-hidden">
              <Ionicons name="people" size={80} color={colors.primaryLight} style={{ position: "absolute", top: 22 }} />
              <View className="bg-surface rounded-lg px-5 py-2 border-2 border-border" style={{ transform: [{ rotate: "-3deg" }] }}>
                <Text className="text-xl font-extrabold">Hi {firstName}!</Text>
              </View>
            </View>
            <Text className="text-xs text-textMuted mt-2">
              Your team photo with each member's first name written on the sign by AI. Preview shows {firstName}.
            </Text>
          </View>
        ) : null}

        <Field
          className="mt-4"
          label="Message"
          hint="Write a message, or let AI draft one below"
          helper={kind === "sms" ? `${message.length}/160 characters${parts > 1 ? ` · sends as ${parts} texts` : ""}` : `${message.length} characters`}
          value={message}
          onChangeText={setMessage}
          multiline
        />

        <Text className="text-xs text-textMuted mt-3 mb-2">AI copy assistant</Text>
        <View className="flex-row flex-wrap gap-2">
          {([suggested, ...(Object.keys(DRAFTS) as DraftKey[]).filter((k) => k !== suggested)] as DraftKey[]).map((k) => (
            <Button key={k} variant="secondary" size="sm" onPress={() => setMessage(DRAFTS[k])}>
              <Ionicons name="sparkles-outline" size={14} color={colors.primaryDeep} />
              <Text>
                {DRAFT_LABEL[k]}
                {k === suggested ? " · suggested" : ""}
              </Text>
            </Button>
          ))}
        </View>

        <Text className="text-xs text-textMuted mt-5 mb-2">When</Text>
        <Segmented
          options={[
            ["now", "Send now"],
            ["later", "Schedule"],
          ]}
          value={when}
          onChange={setWhen}
        />
        {when === "later" ? (
          <View className="flex-row gap-5 mt-2">
            <SelectField className="flex-1" label="Date" value={formatDate(date)} onPress={() => setSheet("date")} />
            <SelectField className="flex-1" label="Time" value={formatMinutes(time)} onPress={() => setSheet("time")} />
          </View>
        ) : null}

        <View className="mt-4 rounded-2xl bg-muted p-3 gap-1.5">
          <Row label="Recipients (opted in)" value={recipients.toLocaleString("en-US")} />
          <Row label={`${kind === "sms" ? "SMS" : "Picture"} credits used`} value={needed.toLocaleString("en-US")} />
          <Row label="Credits left" value={credits.toLocaleString("en-US")} warn={short} />
        </View>

        {short ? (
          <View className="mt-3">
            <InfoBanner tone="warning" text={`Not enough credits: this send needs ${needed.toLocaleString("en-US")}, you have ${credits}. Buy a bundle or pick a smaller segment.`} />
            <Button variant="outline" size="sm" className="mt-2 self-start" onPress={onBuyCredits}>
              <Text>Buy credits</Text>
            </Button>
          </View>
        ) : null}

        <Button className="mt-4" disabled={!message.trim() || short} onPress={send}>
          <Ionicons name={when === "later" ? "calendar-outline" : "paper-plane-outline"} size={16} color={colors.onPrimary} />
          <Text>
            {when === "later" ? "Schedule" : "Send"} to {recipients.toLocaleString("en-US")} members
          </Text>
        </Button>
      </Card>

      <DatePickerSheet visible={sheet === "date"} onClose={() => setSheet(null)} title="Send on" value={date} minDate={isoDate(new Date())} onSelect={setDate} />
      <TimePickerSheet visible={sheet === "time"} onClose={() => setSheet(null)} title="Send at" value={time} onSelect={setTime} />
    </Section>
  );
}

function Row({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <View className="flex-row justify-between">
      <Text className="text-sm text-textMuted">{label}</Text>
      <Text className={cn("text-sm font-semibold", warn && "text-coral")}>{value}</Text>
    </View>
  );
}
