import React, { useState } from "react";
import { mockBusiness, mockCustomers } from "@sparkr/shared";
import { InfoBanner, ListCard, Screen, Section, SwitchRow, Text } from "../../../components/business/kit";
import MembershipCard, { type CardFields } from "../../../components/business/MembershipCard";
import { memberQrValue } from "../../../lib/memberQr";

// Feature 12: the business-branded virtual card (logo, colours; name, birthday, coin
// balance, QR). Every member gets the same standard card. The design is fixed — info can
// only be added or removed. Joining is free; each business chooses which details it asks for.

type CardField = keyof CardFields;

export default function MembershipCardsScreen() {
  const sample = mockCustomers[0];
  const [fields, setFields] = useState<CardFields>({
    name: true,
    birthday: true,
    coins: true,
    qr: true,
  });
  const [ask, setAsk] = useState({ name: true, phone: true, email: true, dob: true });

  const set = (k: CardField) => (v: boolean) => setFields((f) => ({ ...f, [k]: v }));

  return (
    <Screen jumpLinks={[{ key: "preview", label: "Preview", icon: "card-outline" }, { key: "fields", label: "On the card", icon: "text-outline" }, { key: "join", label: "Join details", icon: "person-add-outline" }]}>
      <Section id="preview" title="Card preview">
        <MembershipCard
          businessName={mockBusiness.name}
          memberName={sample.name}
          birthday={sample.birthday}
          coins={sample.coins}
          memberSince={sample.joined}
          memberNo="0042 0186"
          qrValue={memberQrValue(sample.id)}
          fields={fields}
        />
        <Text className="text-xs text-textMuted mt-4 text-center">
          Every member gets this same card. It updates in real time as their coins change.
        </Text>
      </Section>

      <Section id="fields" title="Shown on the card">
        <ListCard>
          <SwitchRow title="Member name" value={fields.name} onValueChange={set("name")} />
          <SwitchRow title="Birthday" value={fields.birthday} onValueChange={set("birthday")} />
          <SwitchRow title="Coin balance" value={fields.coins} onValueChange={set("coins")} />
          <SwitchRow title="QR code" description="Scanned at checkout to earn and redeem coins" value={fields.qr} onValueChange={set("qr")} last />
        </ListCard>
        <Text className="text-xs text-textMuted mt-2">Phone numbers are never shown on the card.</Text>
      </Section>

      <Section id="join" title="Details you ask for when members join">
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
