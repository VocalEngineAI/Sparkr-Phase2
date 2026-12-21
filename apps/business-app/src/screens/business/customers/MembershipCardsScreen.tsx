import React from "react";
import { Alert, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "@sparkr/ui";
import { mockBusiness } from "@sparkr/shared";
import { Button, LinkButton, ListCard, Note, Screen, Section, SwitchRow, Text } from "@sparkr/ui/components/kit";
import MembershipCard, { CARD_COLORS, type CardColor, type CardFields } from "@sparkr/ui/components/MembershipCard";
import { Photo } from "@sparkr/ui/components/Photo";
import { pickPhoto } from "../../../lib/media";
import { memberQrValue } from "../../../lib/memberQr";
import { useToast } from "@sparkr/ui/components/Toast";
import { useCustomers } from "../../../context/CustomersContext";

// Feature 12: the business-branded virtual card (logo, a colour; name, birthday, coin
// balance, QR). Every member gets the same standard card. The layout is fixed — info can
// only be added or removed, and the business picks its logo and one of four colours. Joining
// is free; each business chooses which details it asks for. Everything here is saved in the
// Customers store so the card a member sees matches.

type CardField = keyof CardFields;

export default function MembershipCardsScreen() {
  const { customers, card, updateCard, coinSettings } = useCustomers();
  const toast = useToast();
  const sample = customers[0];
  const { fields, ask } = card;

  const set = (k: CardField) => (v: boolean) => updateCard({ fields: { ...fields, [k]: v } });
  const setAsk = (patch: Partial<typeof ask>) => updateCard({ ask: { ...ask, ...patch } });

  const changeLogo = async () => {
    // A square crop: the logo sits in the card's corner as a tile.
    const uri = await pickPhoto({ square: true });
    if (!uri) return;
    updateCard({ logoUri: uri });
    toast.success("Logo updated", "Every member's card shows it now.");
  };
  const removeLogo = () =>
    Alert.alert("Remove the logo?", "The card shows just your business name until you add one again.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          updateCard({ logoUri: undefined });
          toast.info("Logo removed");
        },
      },
    ]);
  const pickColor = (k: CardColor) => {
    if (k === card.color) return;
    updateCard({ color: k });
    toast.success(`${CARD_COLORS[k].label} card`, "Every member's card changes colour.");
  };

  return (
    <Screen jumpLinks={[{ key: "preview", label: "Preview", icon: "card-outline" }, { key: "branding", label: "Branding", icon: "color-palette-outline" }, { key: "fields", label: "On the card", icon: "text-outline" }, { key: "join", label: "Join details", icon: "person-add-outline" }]}>
      <Section id="preview" title="Preview">
        <MembershipCard
          businessName={mockBusiness.name}
          memberName={sample.name}
          birthday={sample.birthday}
          coins={sample.coins}
          wallet={coinSettings.topUpsEnabled ? 0 : undefined}
          memberNo="0042 0186"
          qrValue={memberQrValue(sample.id)}
          fields={fields}
          logoUri={card.logoUri}
          color={card.color}
        />
      </Section>

      <Section id="branding" title="Branding">
        <View className="flex-row items-center">
          {card.logoUri ? (
            <Photo uri={card.logoUri} style={{ width: 48, height: 48, borderRadius: 14 }} />
          ) : (
            <View className="w-12 h-12 rounded-[14px] bg-muted items-center justify-center">
              <Text className="text-sm font-bold text-textMuted">{mockBusiness.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}</Text>
            </View>
          )}
          <View className="flex-1 ml-3">
            <Text className="text-[15px] font-semibold">Logo</Text>
            <Text className="text-xs text-textMuted">{card.logoUri ? "In the card's corner" : "No logo yet"}</Text>
          </View>
          <View className="flex-row items-center gap-1">
            {card.logoUri ? <LinkButton label="Remove" onPress={removeLogo} /> : null}
            <LinkButton label={card.logoUri ? "Change" : "Add"} onPress={changeLogo} />
          </View>
        </View>

        <Text className="text-[15px] font-semibold mt-5">Colour</Text>
        <View className="flex-row gap-3 mt-2">
          {(Object.keys(CARD_COLORS) as CardColor[]).map((k) => {
            const on = card.color === k;
            return (
              // Each swatch is a round ui Button with the card's own gradient inside; the ring marks the pick.
              <Button
                key={k}
                variant="ghost"
                size="icon"
                className="h-12 w-12 rounded-full p-0 bg-transparent active:bg-transparent"
                style={on ? { borderWidth: 2, borderColor: colors.primaryDeep } : undefined}
                onPress={() => pickColor(k)}
                accessibilityLabel={`${CARD_COLORS[k].label}${on ? ", selected" : ""}`}
                accessibilityState={{ selected: on }}
              >
                <LinearGradient colors={CARD_COLORS[k].gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 36, height: 36, borderRadius: 18 }} />
              </Button>
            );
          })}
        </View>
        <Text className="text-xs text-textMuted mt-2">{CARD_COLORS[card.color].label}</Text>
      </Section>

      <Section id="fields" title="On the card">
        <ListCard>
          <SwitchRow title="Member name" value={fields.name} onValueChange={set("name")} />
          <SwitchRow title="Birthday" value={fields.birthday} onValueChange={set("birthday")} />
          <SwitchRow title="Coin balance" value={fields.coins} onValueChange={set("coins")} />
          <SwitchRow title="QR code" description="Scanned at checkout to earn and redeem coins" value={fields.qr} onValueChange={set("qr")} last />
        </ListCard>
        <Note>Phone numbers are never shown on the card.</Note>
      </Section>

      <Section id="join" title="Join details" subtitle="asked when someone joins">
        <ListCard>
          <SwitchRow title="Name" value={ask.name} onValueChange={(v) => setAsk({ name: v })} />
          <SwitchRow title="Phone" value={ask.phone} onValueChange={(v) => setAsk({ phone: v })} />
          <SwitchRow title="Email" value={ask.email} onValueChange={(v) => setAsk({ email: v })} />
          <SwitchRow title="Date of birth" value={ask.dob} onValueChange={(v) => setAsk({ dob: v })} last />
        </ListCard>
      </Section>
    </Screen>
  );
}
