import React, { useState } from "react";
import { Image, Linking, ScrollView, View } from "react-native";
import { colors, radii, shadows } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import Field from "@sparkr/ui/components/Field";
import { Button, FieldGroup, Icon, ListRow, OptionCard, PresetChoice, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { pickPhotos } from "../../lib/media";

// Help & Support: customer FAQs, then the ways to reach Sparkr. "Report a problem" is a form
// in the app (what kind, what happened, an optional screenshot); reports land in the admin
// panel once the backend is wired, so for now sending just confirms. "Email support" opens the
// phone's mail app; only the support chat needs the backend.

/** Placeholder until Sparkr's real support inbox is confirmed. */
const SUPPORT_EMAIL = "support@sparkr.app";

const FAQS = [
  { q: "How do I join a business?", a: "Open its page and tap Join free. Your Sparkr account fills in the details, so it's one tap." },
  { q: "How do coins work?", a: "Show your member card's QR when you pay. The business adds coins for the bill, and each coin is worth $1 off at that business only." },
  { q: "Do coins expire?", a: "Some businesses set an expiry. The card's page under Me shows any coins about to expire." },
  { q: "What's a top-up?", a: "Some businesses let you buy coins ahead of time, sometimes with bonus coins. It's paid to the business, and the coins spend there." },
  { q: "Where are my tickets?", a: "Activity → My Tickets. Each ticket has its own QR for the door, and a copy is emailed to you." },
  { q: "How do I use a voucher or gift card?", a: "Open it from Activity and show the QR at the counter. To redeem a voucher you need to be a member of the business, which is free. It works only at the business it's from." },
  { q: "How do I cancel a reservation?", a: "Activity → Bookings, open it and tap Cancel booking. Deposits and refunds are handled by the business." },
];

type Kind = "app" | "business" | "payment" | "other";

const MAX_SHOTS = 5;
const MIN_DETAILS = 10;
const MAX_DETAILS = 500;

const KINDS: readonly (readonly [Kind, string])[] = [
  ["app", "The app"],
  ["business", "A business"],
  ["payment", "A payment"],
  ["other", "Something else"],
];

export default function HelpScreen() {
  const toast = useToast();
  const [open, setOpen] = useState<number | null>(null);
  const [reporting, setReporting] = useState(false);
  const [kind, setKind] = useState<Kind>("app");
  const [details, setDetails] = useState("");
  const [shots, setShots] = useState<string[]>([]);
  const [error, setError] = useState<string | undefined>();

  const email = async () => {
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Sparkr support")}`);
    } catch {
      toast.error("No mail app set up", `Email us at ${SUPPORT_EMAIL}`);
    }
  };

  const closeReport = () => {
    setReporting(false);
    setKind("app");
    setDetails("");
    setShots([]);
    setError(undefined);
  };
  const send = () => {
    if (details.trim().length < MIN_DETAILS) {
      setError("Tell us a little more about what happened.");
      return;
    }
    // Lands in the admin panel's queue once the backend is wired; for now it just confirms.
    closeReport();
    toast.success("Report sent", "Sparkr's team will take a look.");
  };

  return (
    <>
      <Screen flat>
        <Section title="FAQs">
          <View className="gap-3">
            {FAQS.map((f, i) => {
              const expanded = open === i;
              return (
                <OptionCard key={f.q} column selected={expanded} style={{ borderRadius: radii.tile }} onPress={() => setOpen(expanded ? null : i)} accessibilityState={{ expanded }}>
                  <View className="flex-row items-center">
                    <Text className="text-[15px] font-semibold flex-1 mr-3">{f.q}</Text>
                    <Icon name={expanded ? "chevron-up" : "chevron-down"} size={18} color={colors.textMuted} />
                  </View>
                  {expanded ? <Text className="text-sm text-text font-normal leading-5 mt-2">{f.a}</Text> : null}
                </OptionCard>
              );
            })}
          </View>
        </Section>

        {/* Plain outline icons, no tiles, as on Me's rows. */}
        <Section title="Contact Sparkr">
          <ListRow tile={<Icon name="mail-outline" size={22} color={colors.text} />} title="Email support" onPress={() => void email()} />
          <ListRow tile={<Icon name="bug-outline" size={22} color={colors.text} />} title="Report a problem" onPress={() => setReporting(true)} last />
        </Section>
      </Screen>

      <BottomSheet
        visible={reporting}
        onClose={closeReport}
        title="Report a problem"
        footer={
          <Button onPress={send}>
            <Text>Send report</Text>
          </Button>
        }
      >
        <View className="gap-6 pb-2">
          <FieldGroup label="What is it about?">
            <PresetChoice options={KINDS} value={kind} onChange={setKind} />
          </FieldGroup>
          <Field
            label="What happened?"
            hint="e.g. The QR code didn't scan at the counter"
            value={details}
            onChangeText={(t) => {
              setDetails(t);
              if (error) setError(undefined);
            }}
            multiline
            maxLength={MAX_DETAILS}
            helper={details.trim().length < MIN_DETAILS ? `${details.length}/${MAX_DETAILS} · at least ${MIN_DETAILS} characters` : `${details.length}/${MAX_DETAILS}`}
            error={error}
          />
          <View className="gap-3">
            {shots.length ? (
              <ScrollView horizontal overScrollMode="never" alwaysBounceHorizontal={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingTop: 8, paddingRight: 8 }}>
                {shots.map((uri, i) => (
                  <View key={`${uri}-${i}`}>
                    {/* The whole screenshot, tall, not a square crop of it. */}
                    <Image source={{ uri }} style={{ width: 52, height: 104, borderRadius: 10, backgroundColor: colors.muted }} resizeMode="contain" accessibilityIgnoresInvertColors />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-surface active:bg-muted"
                      style={shadows.card}
                      onPress={() => setShots((s) => s.filter((_, j) => j !== i))}
                      accessibilityLabel="Remove screenshot"
                    >
                      <Icon name="close" size={14} color={colors.text} />
                    </Button>
                  </View>
                ))}
              </ScrollView>
            ) : null}
            {shots.length < MAX_SHOTS ? (
              <Button
                variant="secondary"
                size="sm"
                className="self-start"
                onPress={() => void pickPhotos(MAX_SHOTS - shots.length).then((uris) => uris.length && setShots((s) => [...s, ...uris].slice(0, MAX_SHOTS)))}
              >
                <Icon name="image-outline" size={16} color={colors.primaryDeep} />
                <Text>{shots.length ? `Add more (${shots.length}/${MAX_SHOTS})` : "Add screenshots"}</Text>
              </Button>
            ) : null}
          </View>
        </View>
      </BottomSheet>
    </>
  );
}
