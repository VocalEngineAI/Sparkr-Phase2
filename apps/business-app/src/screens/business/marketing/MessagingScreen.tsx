import React, { useState } from "react";
import { Alert, View } from "react-native";
import { mockSmsCampaigns, mockSmsCredits, type SmsCampaign } from "@sparkr/shared";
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
  Text,
  useHeaderButton,
} from "../../../components/business/kit";
import { SmsComposerSheet } from "../../../components/business/marketing/SmsComposerSheet";
import { contactsOf, SmsThreadViewer } from "../../../components/business/marketing/SmsThreadViewer";
import { useToast } from "../../../components/business/Toast";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";
import { useWallet } from "../../../context/WalletContext";

// Feature 4–5: the conversations. Broadcasts (deals, promotions, news) go to everyone opted
// in; a message can also target a saved segment (birthdays, not seen in 3 / 6 months, …),
// picked in the composer. Credits sit on top, pulled up over the band. Bundles of 500 /
// 1,000 or pay per message. Credits, sends and schedules are screen state on sample data;
// Twilio sub-accounts, billing and the real segment filters come with the backend.

/** Message bundles (slide 44): final pricing to be confirmed with the client. */
const BUNDLES = [
  { count: 500, price: 10 },
  { count: 1000, price: 18 },
];

export default function MessagingScreen({ navigation }: MarketingScreenProps<"Messaging">) {
  const { balance, spend } = useWallet();
  const [credits, setCredits] = useState(mockSmsCredits);
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>(mockSmsCampaigns);
  const [composer, setComposer] = useState<{ open: boolean; audienceId?: string }>({ open: false });
  const [thread, setThread] = useState<{ open: boolean; contact: string | null }>({ open: false, contact: null });
  const toast = useToast();

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setComposer({ open: true }) });

  const contacts = contactsOf(campaigns);
  const delivered = campaigns.reduce((n, c) => n + (c.delivered ?? 0), 0);

  const buy = (count: number, price: number) => {
    // Bundles are paid from the wallet (slide 10); a short balance sends them to top up instead.
    if (price > balance) {
      toast.error("Top up your wallet", `This bundle costs ${money(price)}. Your balance is ${money(balance)}.`);
      return;
    }
    Alert.alert(`Buy ${count.toLocaleString("en-US")} messages?`, `${money(price)} is paid from your business wallet. Top-ups are non-refundable.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: `Pay ${money(price)}`,
        onPress: () => {
          if (!spend(price, `${count.toLocaleString("en-US")} message bundle`, "sms")) return;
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
    toast.success(`Sent to ${c.recipients.toLocaleString("en-US")} members`, c.kind === "mms" ? "Each picture is personalised as it goes out." : "Delivery and taps show in the chat as they come in.");
  };

  const scheduled = (c: SmsCampaign) => {
    setCampaigns((list) => [c, ...list]);
    setComposer({ open: false });
    toast.success(`Scheduled for ${c.when}`, `${c.recipients.toLocaleString("en-US")} members · credits are used when it sends.`);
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

      <Section title="Conversations" action={<LinkButton label="View all" onPress={() => setThread({ open: true, contact: null })} />}>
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
          <EmptyState
            icon="chatbubbles-outline"
            title="No messages yet"
            detail="Send a deal to everyone opted in, or to a segment like birthdays this month."
            action={
              <Button className="px-5" onPress={() => setComposer({ open: true })}>
                <Text>New message</Text>
              </Button>
            }
          />
        )}
      </Section>

      <InfoBanner text="Only members opted in to SMS receive messages. Pick everyone, or a segment like birthdays this month or members not seen in 3 or 6 months. Picture messages cost about 2¢ each versus 1¢ for SMS and come out of the picture credits." />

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
