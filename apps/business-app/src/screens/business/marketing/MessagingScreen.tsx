import React, { useState } from "react";
import { Alert, View } from "react-native";
import { mockSmsAutomations, mockSmsCampaigns, mockSmsCredits, type SmsCampaign } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  compact,
  EmptyState,
  InfoBanner,
  LinkButton,
  ListCard,
  ListRow,
  money,
  Screen,
  Section,
  Segmented,
  SwitchRow,
  Text,
  useHeaderButton,
} from "../../../components/business/kit";
import { SmsComposerSheet } from "../../../components/business/marketing/SmsComposerSheet";
import { contactsOf, SmsThreadViewer } from "../../../components/business/marketing/SmsThreadViewer";
import { useToast } from "../../../components/business/Toast";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Features 4–5: mass SMS to opted-in customers by segment, AI copy, automated triggers, and
// personalised picture messages (AI writes each customer's first name on a real team photo).
// Bundles of 500 / 1,000 or pay per message. Credits, sends and schedules are screen state on
// sample data; Twilio sub-accounts and billing come with the backend.
//
// Laid out like a messaging app: the credits card pulled up over the blue band, then the
// audiences the business has messaged as conversations (avatar, last message, when). Tapping
// one opens the chat with that audience; "View all" opens the whole thread with the audiences
// as contacts across the top. New messages are written in a sheet (header "New").

/** Message bundles (slide 44): final pricing to be confirmed with the client. */
const BUNDLES = [
  { count: 500, price: 10 },
  { count: 1000, price: 18 },
];

type Tab = "messages" | "automations";

export default function MessagingScreen({ navigation }: MarketingScreenProps<"Messaging">) {
  const [tab, setTab] = useState<Tab>("messages");
  const [automations, setAutomations] = useState(mockSmsAutomations);
  const [credits, setCredits] = useState(mockSmsCredits);
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>(mockSmsCampaigns);
  const [composer, setComposer] = useState<{ open: boolean; audienceId?: string }>({ open: false });
  const [thread, setThread] = useState<{ open: boolean; contact: string | null }>({ open: false, contact: null });
  const toast = useToast();

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setComposer({ open: true }) });

  const contacts = contactsOf(campaigns);
  const delivered = campaigns.reduce((n, c) => n + (c.delivered ?? 0), 0);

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

  const sent = (c: SmsCampaign) => {
    setCampaigns((list) => [c, ...list]);
    setCredits((b) => (c.kind === "mms" ? { ...b, mms: b.mms - c.recipients } : { ...b, sms: b.sms - c.recipients }));
    setComposer({ open: false });
    toast.success(`Sent to ${c.recipients.toLocaleString("en-US")} customers`, c.kind === "mms" ? "Each picture is personalised as it goes out." : "Delivery and taps show in the chat as they come in.");
  };

  const scheduled = (c: SmsCampaign) => {
    setCampaigns((list) => [c, ...list]);
    setComposer({ open: false });
    toast.success(`Scheduled for ${c.when}`, `${c.recipients.toLocaleString("en-US")} customers · credits are used when it sends.`);
  };

  // The sheet lives inside the chat modal while that is open (iOS shows one modal tree at a
  // time) and on the screen otherwise.
  const composerSheet = (
    <SmsComposerSheet
      visible={composer.open}
      credits={credits}
      initialAudienceId={composer.audienceId}
      onClose={() => setComposer({ open: false })}
      onSend={sent}
      onSchedule={scheduled}
    />
  );

  return (
    <Screen jumpLinks={[{ key: "conversations", label: "Conversations", icon: "chatbubbles-outline" }, { key: "triggers", label: "Triggers", icon: "flash-outline" }]} overlap>
      {/* Credits, pulled up over the blue band's tail like the Posts profile card. */}
      <Card>
        <View className="flex-row justify-around">
          <Counter value={credits.sms.toLocaleString("en-US")} label="SMS left" />
          <Counter value={credits.mms.toLocaleString("en-US")} label="Pictures left" />
          <Counter value={compact(delivered)} label="Delivered" />
        </View>
        <View className="flex-row gap-2 mt-4">
          {BUNDLES.map((b) => (
            <Button key={b.count} variant="secondary" size="sm" className="flex-1" onPress={() => buy(b.count, b.price)}>
              <Text>
                Buy {b.count.toLocaleString("en-US")} · {money(b.price)}
              </Text>
            </Button>
          ))}
        </View>
      </Card>

      <View className="gap-6">
        <Segmented
          options={[
            ["messages", "Messages"],
            ["automations", "Automations"],
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "messages" ? (
          <Section id="conversations" title="Conversations" action={<LinkButton label="View all" onPress={() => setThread({ open: true, contact: null })} />}>
            {contacts.length ? (
              <ListCard>
                {contacts.map((contact, i) => {
                  const last = campaigns.find((c) => c.audience === contact.key)!;
                  return (
                    <ListRow
                      key={contact.key}
                      tile={<Avatar name={contact.name} size={46} tone={contact.tone} />}
                      title={contact.name}
                      subtitle={last.message}
                      right={
                        <View className="items-end gap-1">
                          <Text className="text-[11px] text-textMuted">{last.when.split(" · ")[0]}</Text>
                          {last.status !== "sent" ? <Badge label={last.status === "draft" ? "Draft" : "Scheduled"} tone={last.status === "draft" ? "neutral" : "accent"} /> : null}
                        </View>
                      }
                      chevron={false}
                      onPress={() => setThread({ open: true, contact: contact.key })}
                      last={i === contacts.length - 1}
                    />
                  );
                })}
              </ListCard>
            ) : (
              <EmptyState icon="chatbubbles-outline" title="No messages yet" detail="Tap New to write your first one." />
            )}
          </Section>
        ) : (
          <Section id="triggers" title="Automated triggers">
            <ListCard>
              {automations.map((a, i) => (
                <SwitchRow
                  key={a.id}
                  title={a.name}
                  description={`${a.description}${a.enabled ? ` · ${a.sentThisMonth} sent this month` : ""}`}
                  value={a.enabled}
                  onValueChange={(v) => setAutomations((list) => list.map((x) => (x.id === a.id ? { ...x, enabled: v } : x)))}
                  last={i === automations.length - 1}
                />
              ))}
            </ListCard>
            <Text className="text-xs text-textMuted mt-2">Triggers only message customers who opted in to SMS, and use SMS credits per send.</Text>
          </Section>
        )}
      </View>

      <InfoBanner text="Only customers opted in to SMS receive messages. Picture messages cost about 2¢ each versus 1¢ for SMS, so they come out of the picture credits." />

      <SmsThreadViewer
        campaigns={campaigns}
        contact={thread.contact}
        visible={thread.open}
        onClose={() => setThread((t) => ({ ...t, open: false }))}
        onContact={(key) => setThread({ open: true, contact: key })}
        onCompose={(audienceId) => setComposer({ open: true, audienceId })}
      >
        {thread.open ? composerSheet : null}
      </SmsThreadViewer>

      {thread.open ? null : composerSheet}
    </Screen>
  );
}

function Counter({ value, label }: { value: string; label: string }) {
  return (
    <View className="items-center">
      <Text className="text-2xl font-extrabold">{value}</Text>
      <Text className="text-xs text-textMuted">{label}</Text>
    </View>
  );
}
