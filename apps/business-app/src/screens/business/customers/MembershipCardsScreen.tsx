import React, { useState } from "react";
import { View } from "react-native";
import { mockBusiness, mockCustomers, mockTiers, type MembershipTier } from "@sparkr/shared";
import { InfoBanner, ListCard, money, Screen, Section, Segmented, SwitchRow, Text } from "../../../components/business/kit";
import MembershipCard, { type CardFields } from "../../../components/business/MembershipCard";
import { TIER_COLORS, TIER_LABEL } from "../../../components/business/TierBadge";

// Feature 12: the business-branded virtual card (logo, colours; name, birthday, coin
// balance, QR, tier). The design is fixed — info can only be added or removed. Joining is
// free; each business chooses which details it asks for. The card is coloured by the
// member's tier (bronze / silver / gold metal); the selector previews each tier with a
// demo member from it.

type CardField = keyof CardFields;
const TIERS: MembershipTier[] = ["bronze", "silver", "gold"];
const MEMBER_NO: Record<MembershipTier, string> = { bronze: "0042 7310", silver: "0042 2264", gold: "0042 0186" };

export default function MembershipCardsScreen() {
  const [tier, setTier] = useState<MembershipTier>("gold");
  const sample = mockCustomers.find((c) => c.tier === tier) ?? mockCustomers[0];
  const config = mockTiers.find((t) => t.tier === tier);
  const [fields, setFields] = useState<CardFields>({
    name: true,
    birthday: true,
    coins: true,
    tier: true,
    qr: true,
  });
  const [ask, setAsk] = useState({ name: true, phone: true, email: true, dob: true });

  const set = (k: CardField) => (v: boolean) => setFields((f) => ({ ...f, [k]: v }));

  return (
    <Screen>
      <Section title="Card preview">
        <Segmented
          options={TIERS.map((t) => [t, TIER_LABEL[t]] as const)}
          value={tier}
          onChange={setTier}
          className="mb-4"
        />
        <MembershipCard
          tier={tier}
          businessName={mockBusiness.name}
          memberName={sample.name}
          birthday={sample.birthday}
          coins={sample.coins}
          memberSince={sample.joined}
          memberNo={MEMBER_NO[tier]}
          fields={fields}
        />
        {config ? (
          <View className="flex-row items-center justify-center gap-2 mt-4">
            <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: TIER_COLORS[tier] }} />
            <Text className="text-xs text-textMuted">
              {TIER_LABEL[tier]} · {config.rewardPct}% back in coins · {config.threshold ? `from ${money(config.threshold)} a year` : "every member starts here"} ·{" "}
              {config.members.toLocaleString("en-US")} members
            </Text>
          </View>
        ) : null}
        <Text className="text-xs text-textMuted mt-2 text-center">
          Each member's card takes their tier's colour and updates in real time as coins and tier change.
        </Text>
      </Section>

      <Section title="Shown on the card">
        <ListCard>
          <SwitchRow title="Member name" value={fields.name} onValueChange={set("name")} />
          <SwitchRow title="Birthday" value={fields.birthday} onValueChange={set("birthday")} />
          <SwitchRow title="Coin balance" value={fields.coins} onValueChange={set("coins")} />
          <SwitchRow title="Tier" value={fields.tier} onValueChange={set("tier")} />
          <SwitchRow title="QR code" description="Scanned at checkout to earn and redeem coins" value={fields.qr} onValueChange={set("qr")} last />
        </ListCard>
        <Text className="text-xs text-textMuted mt-2">Phone numbers are never shown on the card.</Text>
      </Section>

      <Section title="Details you ask for when members join">
        <ListCard>
          <SwitchRow title="Name" value={ask.name} onValueChange={(v) => setAsk((a) => ({ ...a, name: v }))} />
          <SwitchRow title="Phone" value={ask.phone} onValueChange={(v) => setAsk((a) => ({ ...a, phone: v }))} />
          <SwitchRow title="Email" value={ask.email} onValueChange={(v) => setAsk((a) => ({ ...a, email: v }))} />
          <SwitchRow title="Date of birth" value={ask.dob} onValueChange={(v) => setAsk((a) => ({ ...a, dob: v }))} last />
        </ListCard>
      </Section>

      <InfoBanner text="Customers register once in Sparkr. “Become a Member” reuses their saved details, so joining is one tap and always free." />
    </Screen>
  );
}
