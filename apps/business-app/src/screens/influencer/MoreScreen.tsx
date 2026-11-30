import React from "react";
import { Alert } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { ListCard, ListRow, notYet, Screen, tileTone, type IconName } from "../../components/business/kit";

const ITEMS: { icon: IconName; title: string; subtitle: string }[] = [
  { icon: "share-social", title: "Linked social accounts", subtitle: "Instagram, TikTok, YouTube, RedNote" },
  { icon: "wallet", title: "Wallet & payouts", subtitle: "Balance and payout status" },
  { icon: "ticket", title: "Events open for promotion", subtitle: "Earn commission on ticket sales" },
  { icon: "person", title: "Profile settings", subtitle: "Name, photo, categories and location" },
];

export default function InfluencerMoreScreen() {
  const { signOut } = useAuth();

  const logout = () =>
    Alert.alert("Log out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: signOut },
    ]);

  return (
    <Screen hub title="More" subtitle="Accounts, payouts and settings">
      <ListCard>
        {ITEMS.map((it, i) => (
          <ListRow key={it.title} icon={it.icon} iconTone={tileTone(i)} title={it.title} subtitle={it.subtitle} onPress={() => notYet(it.title)} last={i === ITEMS.length - 1} />
        ))}
      </ListCard>
      <ListCard>
        <ListRow icon="log-out" title="Switch role / Log out" destructive chevron={false} onPress={logout} last />
      </ListCard>
    </Screen>
  );
}
