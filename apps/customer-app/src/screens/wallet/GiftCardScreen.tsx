import React from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { Badge, Button, Card, EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { QrBlock } from "../../components/QrBlock";
import { shareGiftLink } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// A gift card (Feature 6). Received: claim it into the wallet, then show its QR in store at that
// one business. Sent: who it went to, whether they've claimed it, and the link to send again.

export default function GiftCardScreen() {
  const nav = useAppNavigation();
  const { giftCardId } = useParams<"GiftCard">();
  const { giftCards, placeOf, claimGiftCard } = useCustomer();
  const toast = useToast();
  const g = giftCards.find((x) => x.id === giftCardId);
  if (!g) return <EmptyState icon="gift-outline" title="Gift card not found" />;
  const place = placeOf(g.placeId);
  const received = g.direction === "received";
  const claimed = g.status === "claimed";

  const hero = (
    <Card tone="accent" className="p-5">
      <View className="flex-row items-start justify-between">
        <View>
          <Text className="text-[11px] font-bold tracking-[1.5px] text-white/80">GIFT CARD</Text>
          <Text className="text-lg font-extrabold text-white mt-0.5">{place.name}</Text>
        </View>
        <Icon name="gift" size={26} color={colors.white} />
      </View>
      <Text className="text-4xl font-extrabold text-white mt-5">{money(g.amount)}</Text>
      <Text className="text-sm text-white/85 mt-1">
        {received ? `From ${g.person}` : `To ${g.person}`} · {g.date}
      </Text>
      {g.message ? <Text className="text-sm text-white mt-3 italic">"{g.message}"</Text> : null}
    </Card>
  );

  return (
    <Screen flat overlap={false} hero={hero}>
      {received ? (
        claimed ? (
          <QrBlock value={g.code} label="Show at the counter" caption={`Spend at ${place.name}`} />
        ) : (
          <Button
            size="lg"
            onPress={() => {
              claimGiftCard(g.id);
              toast.success("Gift card claimed", `${money(g.amount)} to spend at ${place.name}`);
            }}
          >
            <Icon name="download-outline" size={18} color={colors.white} />
            <Text className="font-bold">Claim {money(g.amount)}</Text>
          </Button>
        )
      ) : (
        <Card>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-3">
              <Text className="font-bold">{claimed ? `${g.person.split(" ")[0]} claimed it` : `Waiting for ${g.person.split(" ")[0]}`}</Text>
              <Text className="text-xs text-textMuted mt-0.5">Sent to {g.contact}</Text>
            </View>
            <Badge label={claimed ? "Claimed" : "Sent"} tone={claimed ? "success" : "neutral"} />
          </View>
          {!claimed ? (
            <Button variant="secondary" className="mt-4" onPress={() => void shareGiftLink(g.code, place.name)}>
              <Icon name="share-outline" size={16} color={colors.primaryDeep} />
              <Text>Send the link again</Text>
            </Button>
          ) : null}
        </Card>
      )}

      <Section title="Details">
        {[
          ["Amount", money(g.amount)],
          ["Code", g.code],
          ["Where", `${place.name} only, in store`],
        ].map(([k, v], i, a) => (
          <View key={k} className={cn("flex-row justify-between py-3", i < a.length - 1 && "border-b border-border")}>
            <Text className="text-sm text-textMuted">{k}</Text>
            <Text className="text-sm font-semibold">{v}</Text>
          </View>
        ))}
        <View className="mt-3">
          <ListRow tile={<Icon name="storefront-outline" size={22} color={colors.text} />} title={place.name} subtitle={place.address} onPress={() => nav.navigate("Place", { placeId: place.id })} last />
        </View>
      </Section>
    </Screen>
  );
}
