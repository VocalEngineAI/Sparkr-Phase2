import React, { useState } from "react";
import { Alert, View } from "react-native";
import { mockBusiness } from "@sparkr/shared";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import Field from "@sparkr/ui/components/Field";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";
import { Badge, Button, LinkButton, ListRow, notYet, Screen, Section, SwitchRow, Text } from "@sparkr/ui/components/kit";
import type { MoreScreenProps } from "../../../navigation/businessTypes";

// Account info, notifications, language (multi-language like One-Tab), and integrations:
// Google Business Profile, Stripe Connect. Social accounts live on the Business Profile,
// since they show on the customer-facing page. A flat stack screen like the customer app's
// Settings: sections of rows, switches and select fields, with jump links above.

const LANGUAGES = [
  { key: "en", label: "English" },
  { key: "zh", label: "中文" },
  { key: "es", label: "Español" },
  { key: "ko", label: "한국어" },
] as const;
type Language = (typeof LANGUAGES)[number]["key"];

// The three editable account details; each opens the same one-field sheet.
type AccountKey = "name" | "email" | "phone";
const ACCOUNT_FIELD: Record<AccountKey, { title: string; label: string; hint: string; keyboard?: "email-address" | "phone-pad" }> = {
  name: { title: "Your name", label: "Full name", hint: "e.g. Kenny Moy" },
  email: { title: "Login email", label: "Email", hint: "name@example.com", keyboard: "email-address" },
  phone: { title: "Your phone", label: "Mobile number", hint: "(917) 555-0132", keyboard: "phone-pad" },
};

export default function SettingsScreen({ navigation }: MoreScreenProps<"Settings">) {
  const toast = useToast();
  const [account, setAccount] = useState({ name: mockBusiness.ownerName, email: mockBusiness.ownerEmail, phone: mockBusiness.ownerPhone });
  const [editing, setEditing] = useState<AccountKey | null>(null);
  const [draft, setDraft] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });

  const openEdit = (k: AccountKey) => {
    setDraft(account[k]);
    setEditing(k);
  };
  const draftError = (() => {
    const v = draft.trim();
    if (!editing) return null;
    if (!v) return "Can't be empty.";
    if (editing === "email" && !/^\S+@\S+\.\S+$/.test(v)) return "That email doesn't look right.";
    if (editing === "phone" && v.replace(/\D/g, "").length < 10) return "Enter a full phone number.";
    return null;
  })();
  // A new login email has to be proven first: a 6-digit code goes to the new address and the
  // change only lands once it's typed back. The send and check are the backend's; here the
  // code is "sent" instantly and any 6 digits pass.
  const [verify, setVerify] = useState<{ sentTo: string; code: string } | null>(null);
  const sendCode = (to: string) => {
    setVerify({ sentTo: to, code: "" });
    toast.info("Code sent", `Check ${to} for a 6-digit code.`);
  };
  const closeEdit = () => {
    setEditing(null);
    setVerify(null);
  };
  const saveEdit = () => {
    if (!editing || draftError) return;
    if (editing === "email") {
      sendCode(draft.trim());
      return;
    }
    setAccount((a) => ({ ...a, [editing]: draft.trim() }));
    toast.success(editing === "phone" ? "Phone updated" : "Name updated");
    closeEdit();
  };
  const confirmCode = () => {
    if (!verify || verify.code.length !== 6) return;
    setAccount((a) => ({ ...a, email: verify.sentTo }));
    toast.success("Login email updated", `You'll log in with ${verify.sentTo} from now on.`);
    closeEdit();
  };

  const pwError = pw.next && pw.next.length < 8 ? "Use at least 8 characters." : pw.confirm && pw.confirm !== pw.next ? "Passwords don't match." : null;
  const pwReady = pw.current.length > 0 && pw.next.length >= 8 && pw.confirm === pw.next;
  const savePassword = () => {
    if (!pwReady) return;
    // The real check happens on the backend; here it just succeeds.
    setPw({ current: "", next: "", confirm: "" });
    setPasswordOpen(false);
    toast.success("Password changed", "Use it next time you log in.");
  };

  const [notif, setNotif] = useState({
    bookings: true,
    reviews: true,
    applicants: true,
    payments: true,
    wallet: true,
    marketing: false,
  });
  const [lang, setLang] = useState<Language>("en");
  const [langOpen, setLangOpen] = useState(false);
  const [google, setGoogle] = useState(true);
  const [stripe, setStripe] = useState(true);
  const [integration, setIntegration] = useState<"google" | "stripe" | null>(null);
  const disconnect = (which: "google" | "stripe") =>
    Alert.alert(
      which === "google" ? "Disconnect Google?" : "Disconnect Stripe?",
      which === "google"
        ? "Reviews, posts and performance stop syncing until you connect again. Nothing is deleted on Google."
        : "Voucher, gift card and ticket sales can't pay out until you connect again.",
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: () => {
            (which === "google" ? setGoogle : setStripe)(false);
            toast.info(which === "google" ? "Google disconnected" : "Stripe disconnected");
          },
        },
      ]
    );
  const toggle = (k: keyof typeof notif) => (v: boolean) => setNotif((n) => ({ ...n, [k]: v }));

  return (
    <Screen
      jumpLinks={[
        { key: "account", label: "Account" },
        { key: "notifications", label: "Notifications" },
        { key: "language", label: "Language" },
        { key: "integrations", label: "Integrations" },
        { key: "legal", label: "Legal" },
      ]}
    >
      <Section id="account" title="Account">
        <ListRow icon="person-outline" title={account.name} subtitle="Owner" onPress={() => openEdit("name")} />
        <ListRow icon="mail-outline" title={account.email} subtitle="Login email" onPress={() => openEdit("email")} />
        <ListRow icon="call-outline" title={account.phone} subtitle="Your phone" onPress={() => openEdit("phone")} />
        <ListRow icon="lock-closed-outline" title="Change password" onPress={() => setPasswordOpen(true)} last />
      </Section>

      <Section id="notifications" title="Notifications">
        <View>
          <SwitchRow title="New bookings & waitlist" value={notif.bookings} onValueChange={toggle("bookings")} />
          <SwitchRow title="Google reviews" value={notif.reviews} onValueChange={toggle("reviews")} />
          <SwitchRow title="Campaign applicants & posts" value={notif.applicants} onValueChange={toggle("applicants")} />
          <SwitchRow title="Payments due" value={notif.payments} onValueChange={toggle("payments")} />
          <SwitchRow title="Low wallet balance" value={notif.wallet} onValueChange={toggle("wallet")} />
          <SwitchRow title="Sparkr news & tips" value={notif.marketing} onValueChange={toggle("marketing")} last />
        </View>
      </Section>

      <Section id="language" title="Language">
        <SelectField label="App language" value={LANGUAGES.find((l) => l.key === lang)?.label} onPress={() => setLangOpen(true)} />
      </Section>

      <Section id="integrations" title="Integrations">
        <ListRow
          icon="logo-google"
          title="Google Business Profile"
          subtitle="1 location · AI replies on"
          right={<Badge label={google ? "Connected" : "Not connected"} tone={google ? "success" : "neutral"} />}
          onPress={() => setIntegration("google")}
        />
        <ListRow
          icon="card-outline"
          title="Stripe Connect"
          subtitle="Payouts for vouchers, gift cards and tickets"
          right={<Badge label={stripe ? "Connected" : "Not connected"} tone={stripe ? "success" : "neutral"} />}
          onPress={() => setIntegration("stripe")}
          last
        />
      </Section>

      <Section id="legal" title="Legal">
        <ListRow icon="document-text-outline" title="Terms & Conditions" onPress={() => navigation.navigate("Terms")} last />
      </Section>

      {/* One-field edit for name / email / phone; a new email adds a code-check step */}
      <BottomSheet
        visible={editing !== null}
        onClose={closeEdit}
        title={verify ? "Check your email" : editing ? ACCOUNT_FIELD[editing].title : ""}
        subtitle={verify ? `We sent a 6-digit code to ${verify.sentTo}` : undefined}
        footer={
          verify ? (
            <Button onPress={confirmCode} disabled={verify.code.length !== 6}>
              <Text>Verify & update</Text>
            </Button>
          ) : (
            <Button onPress={saveEdit} disabled={!!draftError || !editing || draft.trim() === account[editing]}>
              <Text>{editing === "email" ? "Send code" : "Save"}</Text>
            </Button>
          )
        }
      >
        {verify ? (
          <View>
            <Field
              label="6-digit code"
              hint="123456"
              value={verify.code}
              onChangeText={(v) => setVerify({ ...verify, code: v.replace(/[^0-9]/g, "").slice(0, 6) })}
              keyboardType="number-pad"
              autoFocus
            />
            <View className="flex-row justify-end mt-2">
              <LinkButton label="Resend code" onPress={() => sendCode(verify.sentTo)} />
            </View>
          </View>
        ) : editing ? (
          <Field
            label={ACCOUNT_FIELD[editing].label}
            hint={ACCOUNT_FIELD[editing].hint}
            value={draft}
            onChangeText={setDraft}
            keyboardType={ACCOUNT_FIELD[editing].keyboard}
            autoCapitalize={editing === "name" ? "words" : "none"}
            error={draft.trim() !== account[editing] ? draftError : null}
            autoFocus
          />
        ) : null}
      </BottomSheet>

      <BottomSheet
        visible={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change password"
        footer={
          <Button onPress={savePassword} disabled={!pwReady}>
            <Text>Change password</Text>
          </Button>
        }
      >
        <View className="gap-2">
          <Field label="Current password" secure value={pw.current} onChangeText={(v) => setPw((p) => ({ ...p, current: v }))} autoFocus />
          <Field label="New password" hint="At least 8 characters" secure value={pw.next} onChangeText={(v) => setPw((p) => ({ ...p, next: v }))} />
          <Field label="Confirm new password" secure value={pw.confirm} onChangeText={(v) => setPw((p) => ({ ...p, confirm: v }))} error={pwError} />
        </View>
      </BottomSheet>

      <PickerSheet
        visible={langOpen}
        onClose={() => setLangOpen(false)}
        title="App language"
        options={LANGUAGES.map((l) => ({ key: l.key, label: l.label }))}
        value={lang}
        onSelect={(k) => {
          setLang(k);
          setLangOpen(false);
          toast.success(`Language set to ${LANGUAGES.find((l) => l.key === k)?.label}`);
        }}
      />

      {/* One integration's menu */}
      <PickerSheet
        visible={!!integration}
        onClose={() => setIntegration(null)}
        title={integration === "google" ? "Google Business Profile" : "Stripe Connect"}
        options={
          integration === "google"
            ? google
              ? [
                  { key: "open", label: "Manage locations", icon: "storefront-outline" as const },
                  { key: "disconnect", label: "Disconnect", icon: "unlink-outline" as const, destructive: true },
                ]
              : [{ key: "connect", label: "Connect Google", icon: "logo-google" as const }]
            : stripe
              ? [
                  { key: "open", label: "Open Stripe dashboard", icon: "open-outline" as const },
                  { key: "disconnect", label: "Disconnect", icon: "unlink-outline" as const, destructive: true },
                ]
              : [{ key: "connect", label: "Connect Stripe", icon: "card-outline" as const }]
        }
        onSelect={(k) => {
          const which = integration;
          setIntegration(null);
          if (!which) return;
          setTimeout(() => {
            if (k === "disconnect") disconnect(which);
            else if (k === "connect") {
              (which === "google" ? setGoogle : setStripe)(true);
              toast.success(which === "google" ? "Google connected" : "Stripe connected");
            } else if (which === "google") navigation.getParent()?.navigate("Marketing", { screen: "Google", initial: false });
            else notYet("Stripe dashboard", "Opens your Stripe dashboard in the browser.");
          }, 250);
        }}
      />
    </Screen>
  );
}
