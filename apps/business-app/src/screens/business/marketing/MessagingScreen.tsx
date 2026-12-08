import React, { useState } from "react";
import { Alert, View } from "react-native";
import { mockCustomers, mockSegments, mockSmsCampaigns, mockSmsCredits, type Customer, type SmsCampaign } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  compact,
  EmptyState,
  IconCircle,
  InfoBanner,
  LinkButton,
  ListCard,
  ListRow,
  money,
  OptionCard,
  Screen,
  Section,
  Segmented,
  Text,
  useHeaderButton,
  type IconName,
} from "../../../components/business/kit";
import { SmsComposerSheet } from "../../../components/business/marketing/SmsComposerSheet";
import { contactsOf, SmsThreadViewer } from "../../../components/business/marketing/SmsThreadViewer";
import { useToast } from "../../../components/business/Toast";
import type { MarketingScreenProps, MessagingTab } from "../../../navigation/businessTypes";

// Features 4–5 + Feature 10 segments, on one page because every message goes to a segment:
//  · Messages — the conversations. Broadcasts (deals, promotions, news) go to everyone opted
//    in; segmented messages go to one group (birthdays, not seen in 3 / 6 months, …).
//  · Segments — the saved groups with their member counts. Tap one to see who's in it and
//    message it; "New" in the header then starts with that segment picked. A message can go
//    to several segments at once (picked in the composer).
// Credits sit on top, pulled up over the band. Bundles of 500 / 1,000 or pay per message.
// Credits, sends and schedules are screen state on sample data; Twilio sub-accounts,
// billing and the real segment filters come with the backend. Customers → Customer Segments
// opens this screen on the Segments tab.

/** Message bundles (slide 44): final pricing to be confirmed with the client. */
const BUNDLES = [
  { count: 500, price: 10 },
  { count: 1000, price: 18 },
];

/** The "everyone opted in" segment: the audience for broadcasts. */
const EVERYONE = "seg_7";

const ICONS: Record<string, IconName> = {
  seg_1: "gift-outline",
  seg_2: "time-outline",
  seg_3: "time-outline",
  seg_4: "time-outline",
  seg_5: "person-outline",
  seg_6: "pricetag-outline",
  seg_7: "megaphone-outline",
  seg_8: "trending-up-outline",
};

// Which demo members fall in each segment (the real filter runs server-side later).
const MATCH: Record<string, (c: Customer) => boolean> = {
  seg_1: (c) => c.birthday.startsWith("Dec"),
  seg_2: (c) => /month|months/.test(c.lastVisit),
  seg_3: (c) => /[3-9] months/.test(c.lastVisit),
  seg_4: (c) => /[6-9] months/.test(c.lastVisit),
  seg_5: (c) => c.visits <= 1,
  seg_6: (c) => c.visits >= 10,
  seg_7: (c) => c.smsOptIn,
  seg_8: (c) => c.spend12m >= 750,
};

const PREVIEW_LIMIT = 3;

/** Broadcast audience first, then the segments in their saved order. */
const SEGMENTS = [...mockSegments.filter((s) => s.id === EVERYONE), ...mockSegments.filter((s) => s.id !== EVERYONE)];

export default function MessagingScreen({ navigation, route }: MarketingScreenProps<"Messaging">) {
  const [tab, setTab] = useState<MessagingTab>(route.params?.tab ?? "messages");
  const [credits, setCredits] = useState(mockSmsCredits);
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>(mockSmsCampaigns);
  const [segmentId, setSegmentId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [composer, setComposer] = useState<{ open: boolean; audienceId?: string }>({ open: false });
  const [thread, setThread] = useState<{ open: boolean; contact: string | null }>({ open: false, contact: null });
  const toast = useToast();

  // Opened again from Customers → Customer Segments while already in the stack.
  const paramTab = route.params?.tab;
  React.useEffect(() => {
    if (paramTab) setTab(paramTab);
  }, [paramTab]);

  // On the Segments tab, "New" starts with the open segment picked.
  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setComposer({ open: true, audienceId: tab === "segments" ? (segmentId ?? undefined) : undefined }) });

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
    setTab("messages");
    toast.success(`Sent to ${c.recipients.toLocaleString("en-US")} customers`, c.kind === "mms" ? "Each picture is personalised as it goes out." : "Delivery and taps show in the chat as they come in.");
  };

  const scheduled = (c: SmsCampaign) => {
    setCampaigns((list) => [c, ...list]);
    setComposer({ open: false });
    setTab("messages");
    toast.success(`Scheduled for ${c.when}`, `${c.recipients.toLocaleString("en-US")} customers · credits are used when it sends.`);
  };

  const openCustomer = (customerId: string) => navigation.getParent()?.navigate("Customers", { screen: "CustomerDetail", params: { customerId }, initial: false });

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
    <Screen overlap>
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
            ["segments", "Segments"],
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
            <Text className="text-xs text-textMuted mt-2">
              Send deals and promotions to everyone opted in, or pick a segment, like birthdays this month or customers not seen in 3 or 6 months.
            </Text>
          </Section>
        ) : (
          <Section id="segments" title="Segments" subtitle="Tap a segment to see who's in it and message it.">
            <View className="gap-3">
              {SEGMENTS.map((s) => {
                const open = s.id === segmentId;
                const members = open ? mockCustomers.filter(MATCH[s.id] ?? (() => false)) : [];
                const shown = showAll ? members : members.slice(0, PREVIEW_LIMIT);
                return (
                  <OptionCard
                    key={s.id}
                    column
                    selected={open}
                    onPress={() => {
                      setSegmentId(open ? null : s.id);
                      setShowAll(false);
                    }}
                    accessibilityState={{ expanded: open }}
                  >
                    <View className="flex-row items-center">
                      <View className="mr-3">
                        <IconCircle icon={ICONS[s.id] ?? "people-outline"} tone={s.id === EVERYONE ? "accent" : "primary"} filled={open} size={40} />
                      </View>
                      <View className="flex-1">
                        <Text className="font-semibold text-base">{s.id === EVERYONE ? "Everyone opted in" : s.name}</Text>
                        <Text className="text-sm text-textMuted">{s.id === EVERYONE ? "Deals, promotions and news for all SMS subscribers" : s.description}</Text>
                      </View>
                      <Text className="text-lg font-extrabold ml-2">{s.count.toLocaleString("en-US")}</Text>
                    </View>

                    {open ? (
                      <View className="mt-3 pt-1">
                        {members.length ? (
                          <ListCard>
                            {shown.map((c, i) => (
                              <ListRow
                                key={c.id}
                                title={c.name}
                                subtitle={`Last visit ${c.lastVisit.toLowerCase()} · ${c.smsOptIn ? "gets SMS" : "no SMS consent"}`}
                                onPress={() => openCustomer(c.id)}
                                last={i === shown.length - 1}
                              />
                            ))}
                          </ListCard>
                        ) : (
                          <Text className="text-sm text-textMuted">No demo members in this segment.</Text>
                        )}
                        <View className="flex-row items-center justify-between mt-3">
                          {members.length > PREVIEW_LIMIT ? (
                            <LinkButton label={showAll ? "Show less" : `Show all ${members.length}`} onPress={() => setShowAll((v) => !v)} />
                          ) : (
                            <View />
                          )}
                          <Button size="sm" onPress={() => setComposer({ open: true, audienceId: s.id })}>
                            <Text>Message {s.count.toLocaleString("en-US")}</Text>
                          </Button>
                        </View>
                      </View>
                    ) : null}
                  </OptionCard>
                );
              })}
            </View>
            <Text className="text-xs text-textMuted mt-2">Counts include only members who opted in to SMS. Members without consent are always skipped.</Text>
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
