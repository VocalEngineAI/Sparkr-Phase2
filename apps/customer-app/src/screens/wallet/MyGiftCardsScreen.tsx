import React, { useState } from "react";
import { EmptyState, Screen, Section } from "@sparkr/ui/components/kit";
import { GiftRow } from "../../components/ActivityRows";
import { SlidingTabs } from "../../components/SlidingTabs";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// Every gift card the customer has (Feature 6), behind Activity's "View all": Received (to
// claim, or in the wallet to spend) and Sent (waiting on the friend, or claimed by them). Each
// opens its page. Gift cards on sale are under Discover → Gift Cards.

const TABS = [
  ["received", "Received"],
  ["sent", "Sent"],
] as const;

export default function MyGiftCardsScreen() {
  const nav = useAppNavigation();
  const { giftCards } = useCustomer();
  const [tab, setTab] = useState<"received" | "sent">("received");
  // What still needs doing first: a card to claim, or one a friend hasn't opened yet.
  const list = giftCards.filter((g) => g.direction === tab).sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  return (
    <Screen flat sticky bandContent={<SlidingTabs bleed options={TABS} value={tab} onChange={setTab} />}>
      {list.length ? (
        <Section title={tab === "received" ? "Sent to you" : "You sent"}>
          {list.map((g, i) => (
            <GiftRow key={g.id} g={g} onPress={() => nav.navigate("GiftCard", { giftCardId: g.id })} last={i === list.length - 1} />
          ))}
        </Section>
      ) : (
        <EmptyState icon="gift-outline" title={tab === "received" ? "No gift cards yet" : "Nothing sent yet"} detail={tab === "received" ? "Gift cards friends send you land here." : "Send one from any business's page."} />
      )}
    </Screen>
  );
}
