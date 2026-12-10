import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { Screen, Section, Text, type IconName } from "../../../components/business/kit";
import { cn } from "../../../lib/utils";

// Terms & Conditions (More → Settings → Legal). The one place for how Sparkr's fees and
// payments work per feature, so the feature screens themselves carry no policy banners.
// Static text, so the terms sit flat on the page with a hairline between them.

const TERMS: { id: string; title: string; icon: IconName; terms: string[] }[] = [
  {
    id: "campaigns",
    title: "Influencer campaigns",
    icon: "megaphone-outline",
    terms: [
      "Only verified influencers on the campaign's platforms can apply. You review each profile before hiring.",
      "Influencers post on their own socials and submit the live link. Sparkr never posts for anyone.",
      "You approve posts or request caption and hashtag changes. No response in 7 days means automatic approval.",
      "Posts are due 10 days after the visit unless you agree otherwise.",
      "Barter campaigns have no Sparkr fee and complete on approval, with nothing to pay.",
      "Paid campaigns are paid from your wallet within 72 hours of approving a post.",
      "Sparkr's fee on paid campaigns is 10% under $100, 15% from $100 to $300, and 20% above that.",
      "Cancelling or rescheduling a campaign is always free.",
    ],
  },
  {
    id: "vouchers",
    title: "Vouchers & gift cards",
    icon: "gift-outline",
    terms: [
      "Customers pay in the app and the money goes straight to you through Stripe Connect.",
      "Sparkr takes 5% of each sale, and never holds funds or handles refunds.",
    ],
  },
  {
    id: "deals",
    title: "Happy hours & deals",
    icon: "flash-outline",
    terms: ["Posting deals is free.", "A sponsored top spot in discovery is paid from your wallet."],
  },
  {
    id: "promotions",
    title: "Member promotions",
    icon: "ribbon-outline",
    terms: [
      "Members see your offers on their card in the Sparkr app and use them in store by showing it.",
      "Creating offers is free.",
    ],
  },
  {
    id: "membership",
    title: "Membership & coins",
    icon: "card-outline",
    terms: [
      "Customers register once in Sparkr, so joining your membership is one tap and always free.",
      "Coins can't be bought with money, used at other businesses or refunded.",
    ],
  },
  {
    id: "messaging",
    title: "Messaging",
    icon: "chatbubbles-outline",
    terms: [
      "Messages reach opted-in members only.",
      "An SMS costs about 1¢ and a picture message about 2¢, taken from your credits.",
    ],
  },
  {
    id: "bookings",
    title: "Reservations",
    icon: "calendar-outline",
    terms: ["Any Sparkr user can book a free slot without approval, and gets a confirmation and an SMS reminder."],
  },
  {
    id: "analytics",
    title: "Analytics",
    icon: "stats-chart-outline",
    terms: ["Sparkr tracks visits and sales for its members only. Sales outside Sparkr don't count in your analytics."],
  },
  {
    id: "onetab",
    title: "One-Tab",
    icon: "phone-portrait-outline",
    terms: ["One-Tab is a paid add-on.", "Sparkr approves your page within 5 business days, then mails your NFC tag."],
  },
];

export default function TermsScreen() {
  return (
    <Screen jumpLinks={TERMS.map((t) => ({ key: t.id, label: t.title, icon: t.icon }))}>
      {TERMS.map((t) => (
        <Section key={t.id} id={t.id} title={t.title}>
          <View>
            {t.terms.map((term, i) => (
              <View key={term} className={cn("flex-row items-start gap-3 py-3", i < t.terms.length - 1 && "border-b border-border")}>
                <Ionicons name="checkmark-circle" size={18} color={colors.primaryDeep} style={{ marginTop: 1 }} />
                <Text className="text-sm flex-1 leading-5">{term}</Text>
              </View>
            ))}
          </View>
        </Section>
      ))}
    </Screen>
  );
}
