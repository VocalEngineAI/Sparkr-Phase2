import React, { useState } from "react";
import { Alert, View } from "react-native";
import type { CustomerLanguage } from "@sparkr/shared";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { ListRow, Screen, Section, SwitchRow } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { useAuth } from "../../context/AuthContext";
import { useCustomer } from "../../context/CustomerContext";

// Settings: the app's language (the proposal lists English, Spanish, Chinese and Korean) and
// which notifications to get. Deleting the account sits at the bottom.

const LANGUAGES: { key: CustomerLanguage; label: string }[] = [
  { key: "en", label: "English" },
  { key: "es", label: "Español" },
  { key: "zh", label: "中文" },
  { key: "ko", label: "한국어" },
];

export default function SettingsScreen() {
  const { profile, updateProfile } = useCustomer();
  const { signOut } = useAuth();
  const toast = useToast();
  const [picking, setPicking] = useState(false);
  const [notify, setNotify] = useState({ deals: true, coins: true, events: true, bookings: true, marketing: false, location: true });
  const set = (k: keyof typeof notify) => (v: boolean) => setNotify((n) => ({ ...n, [k]: v }));

  return (
    <Screen>
      <Section title="Language">
        <SelectField label="App language" value={LANGUAGES.find((l) => l.key === profile.language)?.label} onPress={() => setPicking(true)} />
      </Section>

      <Section title="Notifications">
        <View>
          <SwitchRow icon="flash-outline" title="Deals from businesses I follow" value={notify.deals} onValueChange={set("deals")} />
          <SwitchRow icon="logo-bitcoin" title="Coins earned and expiring" value={notify.coins} onValueChange={set("coins")} />
          <SwitchRow icon="ticket-outline" title="Events and tickets" value={notify.events} onValueChange={set("events")} />
          <SwitchRow icon="calendar-outline" title="Booking reminders" value={notify.bookings} onValueChange={set("bookings")} />
          <SwitchRow icon="megaphone-outline" title="Offers by text and email" value={notify.marketing} onValueChange={set("marketing")} last />
        </View>
      </Section>

      <Section title="Privacy">
        <SwitchRow icon="navigate-outline" title="Use my location for nearby places" value={notify.location} onValueChange={set("location")} last />
      </Section>

      <Section title="Account">
        <ListRow
          icon="trash-outline"
          title="Delete account"
          destructive
          chevron={false}
          onPress={() =>
            Alert.alert("Delete your Sparkr account?", "Your memberships, coins and wallet balances go with it. This can't be undone.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: signOut },
            ])
          }
          last
        />
      </Section>

      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="App language"
        options={LANGUAGES}
        value={profile.language}
        onSelect={(k) => {
          updateProfile({ language: k });
          toast.success(`Language set to ${LANGUAGES.find((l) => l.key === k)?.label}`);
        }}
      />
    </Screen>
  );
}
