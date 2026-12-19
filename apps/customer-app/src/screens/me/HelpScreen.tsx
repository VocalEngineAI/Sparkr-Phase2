import React, { useState } from "react";
import { View } from "react-native";
import { colors, radii } from "@sparkr/ui";
import { Icon, ListRow, notYet, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";

// Help & Support: customer FAQs, then the ways to reach Sparkr (which need the backend).

const FAQS = [
  { q: "How do I join a business?", a: "Open its page and tap Join free. Your Sparkr account fills in the details, so it's one tap." },
  { q: "How do coins work?", a: "Show your member card's QR when you pay. The business adds coins for the bill, and each coin is worth $1 off at that business only." },
  { q: "Do coins expire?", a: "Some businesses set an expiry. Your Wallet and the card's page show any coins about to expire." },
  { q: "What's a wallet top-up?", a: "Some businesses let you add money to your card ahead of time, sometimes with a bonus. It's paid to the business and spent there." },
  { q: "Where are my tickets?", a: "Events → My tickets, or Me → My Tickets. Each ticket has its own QR for the door, and a copy is emailed to you." },
  { q: "How do I use a voucher or gift card?", a: "Open it from your Wallet and show the QR at the counter. It works only at the business it's from." },
  { q: "How do I cancel a reservation?", a: "Me → Bookings, open it and tap Cancel booking. Deposits and refunds are handled by the business." },
];

export default function HelpScreen() {
  const [open, setOpen] = useState<number | null>(null);
  return (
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
                {expanded ? <Text className="text-sm text-textMuted leading-5 mt-2">{f.a}</Text> : null}
              </OptionCard>
            );
          })}
        </View>
      </Section>

      <Section title="Contact Sparkr">
        <ListRow icon="chatbubbles-outline" title="Chat with us" onPress={() => notYet("Support chat", "Opens a chat with Sparkr support.")} />
        <ListRow icon="mail-outline" title="Email support" onPress={() => notYet("Email support", "Opens an email to Sparkr support.")} />
        <ListRow icon="bug-outline" title="Report a problem" onPress={() => notYet("Report a problem", "Sends a description and screenshot to Sparkr.")} last />
      </Section>
    </Screen>
  );
}
