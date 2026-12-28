import React, { useState } from "react";
import { Alert, Linking, View } from "react-native";
import type { CustomerLanguage } from "@sparkr/shared";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { ListRow, notYet, Screen, Section, SwitchRow, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { useAuth } from "../../context/AuthContext";
import { useCustomer } from "../../context/CustomerContext";
import { AREAS, type Units } from "../../lib/places";

// Settings: only the app's own preferences. The language (English, Simplified Chinese,
// Vietnamese, Spanish, Korean, Japanese, French, Italian, Hindi, Thai), the home area distances
// are measured from, how reels start, the units on distances, which notifications to get,
// payment methods, and the about rows. Anything the phone itself owns — notification and
// location permissions — isn't mirrored as a switch here; one row opens the phone's settings
// for it. Deleting the account sits at the bottom.

const LANGUAGES: { key: CustomerLanguage; label: string }[] = [
  { key: "en", label: "English" },
  { key: "zh", label: "简体中文" },
  { key: "vi", label: "Tiếng Việt" },
  { key: "es", label: "Español" },
  { key: "ko", label: "한국어" },
  { key: "ja", label: "日本語" },
  { key: "fr", label: "Français" },
  { key: "it", label: "Italiano" },
  { key: "hi", label: "हिन्दी" },
  { key: "th", label: "ไทย" },
];

const UNITS: { key: Units; label: string }[] = [
  { key: "mi", label: "Miles" },
  { key: "km", label: "Kilometres" },
];

const { version } = require("../../../app.json").expo as { version: string };

export default function SettingsScreen() {
  const { profile, updateProfile, area, chooseArea, prefs, setPref } = useCustomer();
  const { signOut } = useAuth();
  const toast = useToast();
  const [picking, setPicking] = useState<"language" | "area" | "units" | null>(null);
  const [notify, setNotify] = useState({ deals: true, coins: true, events: true, bookings: true, marketing: false });
  const set = (k: keyof typeof notify) => (v: boolean) => setNotify((n) => ({ ...n, [k]: v }));

  return (
    <Screen
      flat
      jumpLinks={[
        { key: "language", label: "Language" },
        { key: "notifications", label: "Notifications" },
        { key: "phone", label: "Phone" },
        { key: "payments", label: "Payments" },
        { key: "about", label: "About" },
        { key: "account", label: "Account" },
      ]}
    >
      <Section id="language" title="Language & region">
        <View className="gap-2">
          <SelectField label="App language" value={LANGUAGES.find((l) => l.key === profile.language)?.label} onPress={() => setPicking("language")} />
          <SelectField label="Home area" value={area.label} onPress={() => setPicking("area")} />
          <SelectField label="Distance unit" value={UNITS.find((u) => u.key === prefs.units)?.label} onPress={() => setPicking("units")} />
        </View>
      </Section>

      <Section id="notifications" title="Notifications">
        <View>
          <SwitchRow title="Deals from businesses I follow" value={notify.deals} onValueChange={set("deals")} />
          <SwitchRow title="Coins earned and expiring" value={notify.coins} onValueChange={set("coins")} />
          <SwitchRow title="Events and tickets" value={notify.events} onValueChange={set("events")} />
          <SwitchRow title="Booking reminders" value={notify.bookings} onValueChange={set("bookings")} />
          <SwitchRow title="Offers by text and email" value={notify.marketing} onValueChange={set("marketing")} last />
        </View>
      </Section>

      <Section id="phone" title="Phone settings">
        <ListRow title="Notification & location permissions" onPress={() => void Linking.openSettings()} last />
      </Section>

      <Section id="payments" title="Payments">
        <ListRow title="Payment methods" onPress={() => notYet("Payment methods", "Add and manage your cards once payments are connected.")} last />
      </Section>

      <Section id="about" title="About">
        <ListRow title="Rate Sparkr" onPress={() => notYet("Rate Sparkr", "Opens the App Store or Play Store listing.")} last />
      </Section>

      <Section id="account" title="Account">
        <ListRow
          title="Delete account"
          destructive
          chevron={false}
          onPress={() =>
            Alert.alert("Delete your Sparkr account?", "Your memberships, coins and balances go with it. This can't be undone.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: signOut },
            ])
          }
          last
        />
      </Section>

      {/* The build, as a quiet footer rather than a row. */}
      <Text className="text-xs text-textMuted text-center">Sparkr {version}</Text>

      <PickerSheet
        visible={picking === "language"}
        onClose={() => setPicking(null)}
        title="App language"
        options={LANGUAGES}
        value={profile.language}
        onSelect={(k) => {
          updateProfile({ language: k });
          toast.success(`Language set to ${LANGUAGES.find((l) => l.key === k)?.label}`);
        }}
      />
      <PickerSheet
        visible={picking === "area"}
        onClose={() => setPicking(null)}
        title="Home area"
        options={AREAS.map((a) => ({ key: a.key, label: a.label }))}
        value={area.key}
        onSelect={(k) => {
          chooseArea(k);
          setPicking(null);
        }}
      />
      <PickerSheet
        visible={picking === "units"}
        onClose={() => setPicking(null)}
        title="Distance unit"
        options={UNITS}
        value={prefs.units}
        onSelect={(k) => {
          setPref("units", k);
          setPicking(null);
        }}
      />
    </Screen>
  );
}
