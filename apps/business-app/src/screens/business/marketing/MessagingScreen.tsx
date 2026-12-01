import React, { useEffect, useMemo, useState } from "react";
import { Alert, Image, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockSegments, mockSmsAutomations, mockSmsCampaigns, mockSmsCredits, type SmsCampaign } from "@sparkr/shared";
import {
  Actions,
  Badge,
  Button,
  Card,
  Chips,
  InfoBanner,
  ListCard,
  money,
  ProgressBar,
  Screen,
  Section,
  Segmented,
  SwitchRow,
  Text,
} from "../../../components/business/kit";
import { BottomSheet } from "../../../components/business/BottomSheet";
import Field from "../../../components/business/Field";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { pickMedia } from "../../../lib/media";

// Features 4–5: mass SMS to opted-in customers by segment, AI copy assistant, automated
// triggers, and personalised picture messages (AI writes each customer's first name on a
// real team photo). Bundles of 500/1,000 or pay per message. Credits, sends and schedules
// are screen state on sample data; Twilio sub-accounts and billing come with the backend.

const DRAFTS = {
  promo: "Tang Sushie: $5 hand rolls are back, weekdays 4–6 PM. Show this text for a free miso soup. Reply STOP to opt out.",
  birthday: "Happy birthday from Tang Sushie! 🎂 Enjoy a free dessert on us this week. Reply STOP to opt out.",
  winback: "We miss you at Tang Sushie! Here's 10% off your next visit, valid 14 days. Reply STOP to opt out.",
} as const;

const STATUS_TONE = { sent: "success", scheduled: "accent", draft: "neutral" } as const;

/** Message bundles (slide 44): final pricing to be confirmed with the client. */
const BUNDLES = [
  { count: 500, price: 10 },
  { count: 1000, price: 18 },
];

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

let nextId = 1;

/** A campaign name from the first few words of the message. */
function nameFrom(message: string) {
  const words = message.replace(/Reply STOP.*$/i, "").trim().split(/\s+/).slice(0, 5).join(" ");
  return words.replace(/[.,!:]+$/, "") || "SMS campaign";
}

export default function MessagingScreen() {
  const [tab, setTab] = useState<"campaigns" | "automations" | "picture">("campaigns");
  const [automations, setAutomations] = useState(mockSmsAutomations);
  const [credits, setCredits] = useState(mockSmsCredits);
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>(mockSmsCampaigns);
  const toast = useToast();

  const buy = (count: number, price: number) => {
    Alert.alert(`Buy ${count.toLocaleString("en-US")} messages?`, `${money(price)} is paid from your business wallet. Top-ups are non-refundable.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: `Pay ${money(price)}`,
        onPress: () => {
          setCredits((c) => ({ ...c, sms: c.sms + count }));
          toast.success(`${count.toLocaleString("en-US")} messages added`, `${money(price)} paid from your wallet.`);
        },
      },
    ]);
  };

  const addCampaign = (c: Omit<SmsCampaign, "id">) => setCampaigns((list) => [{ ...c, id: `sms_new_${nextId++}` }, ...list]);

  return (
    <Screen>
      <Card tone="primary">
        <Text className="text-sm text-primaryLight">Message credits</Text>
        <View className="flex-row items-end gap-6 mt-1">
          <View>
            <Text className="text-3xl font-extrabold text-white">{credits.sms.toLocaleString("en-US")}</Text>
            <Text className="text-xs text-primaryLight">SMS left</Text>
          </View>
          <View>
            <Text className="text-3xl font-extrabold text-white">{credits.mms.toLocaleString("en-US")}</Text>
            <Text className="text-xs text-primaryLight">Picture messages left</Text>
          </View>
        </View>
        <View className="flex-row gap-2 mt-4">
          {BUNDLES.map((b) => (
            <Button key={b.count} variant="secondary" size="sm" onPress={() => buy(b.count, b.price)}>
              <Text>
                Buy {b.count.toLocaleString("en-US")} · {money(b.price)}
              </Text>
            </Button>
          ))}
        </View>
      </Card>

      <Segmented
        options={[
          ["campaigns", "Campaigns"],
          ["automations", "Automations"],
          ["picture", "Picture msgs"],
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "campaigns" ? (
        <>
          <Composer
            credits={credits.sms}
            onSend={(segmentId, message) => {
              const seg = mockSegments.find((s) => s.id === segmentId)!;
              if (seg.count > credits.sms) {
                toast.error("Not enough credits", `This send needs ${seg.count} messages. Buy a bundle above.`);
                return;
              }
              Alert.alert(`Send to ${seg.count} customers now?`, `${seg.name}. Uses ${seg.count} of your ${credits.sms.toLocaleString("en-US")} SMS credits.`, [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Send",
                  onPress: () => {
                    const delivered = Math.round(seg.count * 0.985);
                    addCampaign({ name: nameFrom(message), kind: "sms", audience: seg.name, status: "sent", when: "Just now", recipients: seg.count, delivered, clicks: 0 });
                    setCredits((c) => ({ ...c, sms: c.sms - seg.count }));
                    toast.success(`Sent to ${seg.count} customers`, "Delivery and clicks show below as they come in.");
                  },
                },
              ]);
            }}
            onSchedule={(segmentId, message, when) => {
              const seg = mockSegments.find((s) => s.id === segmentId)!;
              addCampaign({ name: nameFrom(message), kind: "sms", audience: seg.name, status: "scheduled", when, recipients: seg.count });
              toast.success(`Scheduled for ${when}`, `${seg.count} customers · credits are used when it sends.`);
            }}
          />
          <Section title="Recent & scheduled">
            <View className="gap-3">
              {campaigns.map((c) => (
                <CampaignCard key={c.id} c={c} />
              ))}
            </View>
          </Section>
        </>
      ) : null}

      {tab === "automations" ? (
        <Section title="Automated triggers">
          <ListCard>
            {automations.map((a, i) => (
              <SwitchRow
                key={a.id}
                title={a.name}
                description={`${a.description}${a.enabled ? ` · ${a.sentThisMonth} sent this month` : ""}`}
                value={a.enabled}
                onValueChange={(v) =>
                  setAutomations((list) => list.map((x) => (x.id === a.id ? { ...x, enabled: v } : x)))
                }
                last={i === automations.length - 1}
              />
            ))}
          </ListCard>
          <Text className="text-xs text-textMuted mt-2">
            Triggers only message customers who opted in to SMS.
          </Text>
        </Section>
      ) : null}

      {tab === "picture" ? (
        <PictureMessages
          credits={credits.mms}
          onSend={(segmentId, message) => {
            const seg = mockSegments.find((s) => s.id === segmentId)!;
            if (seg.count > credits.mms) {
              toast.error("Not enough picture-message credits", `This send needs ${seg.count}. Buy a bundle above.`);
              return;
            }
            Alert.alert(`Send ${seg.count} picture messages?`, `${seg.name}. Each one carries the customer's first name on your photo. Uses ${seg.count} picture-message credits.`, [
              { text: "Cancel", style: "cancel" },
              {
                text: "Send",
                onPress: () => {
                  addCampaign({ name: nameFrom(message), kind: "mms", audience: seg.name, status: "sent", when: "Just now", recipients: seg.count, delivered: Math.round(seg.count * 0.97), clicks: 0 });
                  setCredits((c) => ({ ...c, mms: c.mms - seg.count }));
                  setTab("campaigns");
                  toast.success(`Sent to ${seg.count} customers`, "Each picture is personalised as it goes out.");
                },
              },
            ]);
          }}
        />
      ) : null}
    </Screen>
  );
}

function Composer({
  credits,
  onSend,
  onSchedule,
}: {
  credits: number;
  onSend: (segmentId: string, message: string) => void;
  onSchedule: (segmentId: string, message: string, when: string) => void;
}) {
  const [segment, setSegment] = useState(mockSegments[2].id);
  const [message, setMessage] = useState("");
  const [scheduling, setScheduling] = useState(false);
  const audience = mockSegments.find((s) => s.id === segment);
  const over = message.length > 160;

  return (
    <Section title="New SMS campaign">
      <View>
        <Text className="text-sm text-textMuted mb-2">Send to</Text>
        <Chips
          options={mockSegments.map((s) => [s.id, `${s.name} (${s.count})`] as const)}
          value={segment}
          onChange={setSegment}
        />

        <Field
          className="mt-4"
          label="Message"
          hint="Write a message, or let AI draft one below"
          helper={over ? undefined : `${message.length}/160 characters`}
          error={over ? `${message.length}/160 · longer messages are sent as 2 SMS each` : null}
          value={message}
          onChangeText={setMessage}
          multiline
        />

        <Text className="text-xs text-textMuted mt-3 mb-2">AI copy assistant</Text>
        <View className="flex-row gap-2">
          {(
            [
              ["promo", "Promo"],
              ["birthday", "Birthday"],
              ["winback", "Win-back"],
            ] as const
          ).map(([k, label]) => (
            <Button key={k} variant="secondary" size="sm" className="flex-1" onPress={() => setMessage(DRAFTS[k])}>
              <Ionicons name="sparkles-outline" size={14} color={colors.text} />
              <Text>{label}</Text>
            </Button>
          ))}
        </View>

        <Actions className="mt-4">
          <Button variant="outline" size="sm" disabled={!message.trim()} onPress={() => setScheduling(true)}>
            <Text>Schedule</Text>
          </Button>
          <Button size="sm" disabled={!message.trim()} onPress={() => onSend(segment, message.trim())}>
            <Text>Send to {audience?.count ?? 0}</Text>
          </Button>
        </Actions>
        {audience && audience.count > credits ? (
          <Text className="text-xs text-coral mt-2 text-right">Needs {audience.count - credits} more credits.</Text>
        ) : null}
      </View>

      <ScheduleSheet
        visible={scheduling}
        onClose={() => setScheduling(false)}
        audience={audience ? `${audience.name} · ${audience.count}` : ""}
        onConfirm={(when) => {
          setScheduling(false);
          onSchedule(segment, message.trim(), when);
          setMessage("");
        }}
      />
    </Section>
  );
}

const TIMES = ["9:00 AM", "11:00 AM", "12:00 PM", "3:00 PM", "5:00 PM", "6:30 PM"] as const;
const REPEATS = [
  ["once", "Once"],
  ["daily", "Daily"],
  ["weekly", "Weekly"],
  ["monthly", "Monthly"],
] as const;
type Repeat = (typeof REPEATS)[number][0];

// Hourly up to monthly (slide 43): pick a day in the next two weeks, a time, and whether it
// repeats. Repeats are described in the campaign's `when` label.
function ScheduleSheet({ visible, onClose, audience, onConfirm }: { visible: boolean; onClose: () => void; audience: string; onConfirm: (when: string) => void }) {
  const days = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        const label = `${MONTH[d.getMonth()]} ${d.getDate()}`;
        return [label, i === 0 ? "Today" : i === 1 ? "Tomorrow" : label] as const;
      }),
    []
  );
  const [day, setDay] = useState(days[1][0]);
  const [time, setTime] = useState<(typeof TIMES)[number]>("11:00 AM");
  const [repeat, setRepeat] = useState<Repeat>("once");

  useEffect(() => {
    if (!visible) return;
    setDay(days[1][0]);
    setTime("11:00 AM");
    setRepeat("once");
  }, [visible, days]);

  const when = repeat === "once" ? `${day} · ${time}` : `${repeat[0].toUpperCase()}${repeat.slice(1)} from ${day} · ${time}`;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Schedule"
      subtitle={audience}
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" onPress={() => onConfirm(when)}>
            <Ionicons name="calendar-outline" size={16} color={colors.onPrimary} />
            <Text>Schedule</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">DAY</Text>
          <Chips options={days} value={day} onChange={setDay} />
        </View>
        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">TIME</Text>
          <Chips options={TIMES.map((t) => [t, t] as const)} value={time} onChange={setTime} />
        </View>
        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">REPEAT</Text>
          <Segmented options={REPEATS} value={repeat} onChange={setRepeat} />
        </View>
        <Text className="text-xs text-textMuted">
          {repeat === "once" ? "Sends once" : `Repeats ${repeat}`} at {time}, {repeat === "once" ? `on ${day}` : `starting ${day}`}. Only customers opted in at send time receive it; credits are used per send.
        </Text>
      </View>
    </BottomSheet>
  );
}

function CampaignCard({ c }: { c: SmsCampaign }) {
  return (
    <Card>
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <Text className="font-semibold">{c.name}</Text>
          <Text className="text-xs text-textMuted mt-0.5">
            {c.audience} · {c.when}
          </Text>
        </View>
        <View className="items-end gap-1">
          <Badge label={c.status[0].toUpperCase() + c.status.slice(1)} tone={STATUS_TONE[c.status]} />
          {c.kind === "mms" ? <Badge label="Picture" icon="image-outline" /> : null}
        </View>
      </View>
      {c.delivered !== undefined ? (
        <>
          <ProgressBar pct={((c.clicks ?? 0) / c.delivered) * 100} className="mt-3" />
          <Text className="text-xs text-textMuted mt-1.5">
            {c.delivered} of {c.recipients} delivered · {c.clicks} clicks (
            {Math.round(((c.clicks ?? 0) / c.delivered) * 100)}%)
          </Text>
        </>
      ) : (
        <Text className="text-xs text-textMuted mt-2">{c.recipients} recipients</Text>
      )}
    </Card>
  );
}

// Feature 5: one real team photo with a blank sign; AI writes each customer's first name.
function PictureMessages({ credits, onSend }: { credits: number; onSend: (segmentId: string, message: string) => void }) {
  const [name, setName] = useState("Kenny");
  const [photo, setPhoto] = useState<string | null>(null);
  const [message, setMessage] = useState("Hey {first name}, we missed you! 10% off at Tang Sushie today.");
  const [choosing, setChoosing] = useState(false);
  const preview = message.replace(/\{first name\}/gi, name || "there");

  return (
    <>
      <Section title="Team photo">
        <View className="items-center">
          <View className="w-full aspect-[4/3] rounded-card bg-primary items-center justify-end pb-6 overflow-hidden">
            {photo ? (
              <Image source={{ uri: photo }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
            ) : (
              <Ionicons name="people" size={96} color={colors.primaryLight} style={{ position: "absolute", top: 36 }} />
            )}
            <View className="bg-surface rounded-lg px-6 py-3 border-2 border-border" style={{ transform: [{ rotate: "-3deg" }] }}>
              <Text className="text-2xl font-extrabold">Hi {name || "…"}!</Text>
            </View>
          </View>
          <Text className="text-xs text-textMuted mt-3 text-center">
            Preview: AI finds the blank sign and adds each customer's first name. Nothing else in the photo changes.
          </Text>
          <View className="w-full mt-3">
            <Field label="Preview a name" hint="e.g. Kenny" value={name} onChangeText={setName} />
          </View>
          <Button
            variant="outline"
            className="mt-3 w-full"
            onPress={async () => {
              const picked = await pickMedia();
              if (picked) setPhoto(picked.uri);
            }}
          >
            <Ionicons name="camera-outline" size={16} color={colors.text} />
            <Text>{photo ? "Change photo" : "Upload team photo"}</Text>
          </Button>
          {!photo ? (
            <Text className="text-xs text-textMuted mt-2 text-center">One real photo of your team, owner or chef holding a blank white sign.</Text>
          ) : null}
        </View>
      </Section>

      <Section title="Message">
        <Field label="Message" hint="Hey {first name}, …" value={message} onChangeText={setMessage} multiline helper="{first name} becomes each customer's name." />
        <View className="bg-muted rounded-xl p-3 mt-3">
          <Text className="text-xs text-textMuted mb-1">Preview</Text>
          <Text className="text-sm leading-5">{preview}</Text>
        </View>
        <Actions>
          <Button size="sm" disabled={!photo || !message.trim()} onPress={() => setChoosing(true)}>
            <Text>Choose audience</Text>
          </Button>
        </Actions>
        {!photo ? <Text className="text-xs text-textMuted mt-2 text-right">Upload the team photo first.</Text> : null}
      </Section>

      <InfoBanner text={`Picture messages cost about 2¢ each versus 1¢ for SMS, so they use picture-message credits (${credits.toLocaleString("en-US")} left). Plain SMS is always available.`} />

      <PickerSheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        title="Send to"
        subtitle="Only customers opted in to SMS receive picture messages."
        options={mockSegments.map((s) => ({
          key: s.id,
          label: `${s.name} (${s.count})`,
          description: s.description,
          icon: "people-outline" as const,
          tone: s.count > credits ? ("warning" as const) : ("primary" as const),
        }))}
        onSelect={(id) => {
          setChoosing(false);
          setTimeout(() => onSend(id, message.trim()), 250);
        }}
      />
    </>
  );
}
