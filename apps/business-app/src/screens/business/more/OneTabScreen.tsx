import React, { useState } from "react";
import { Alert, Linking, View } from "react-native";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockOneTab, type OneTabPage } from "@sparkr/shared";
import Field from "@sparkr/ui/components/Field";
import { useToast } from "@sparkr/ui/components/Toast";
import { Badge, Button, Card, Icon, ListRow, Note, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import type { MoreScreenProps } from "../../../navigation/businessTypes";

// Feature 9: paid One-Tab add-on. Setup form in the app → admin approves within 5 business
// days, sets the page up and mails the NFC tag → live (NFC tap opens it) → self-service
// editing of info, photos, menus and links (Feature 15 NFC tags live here too). A flat stack
// screen: the status card first, then the approval steps, what can be edited, and the tags.

export default function OneTabScreen({ navigation }: MoreScreenProps<"OneTab">) {
  const toast = useToast();
  const [page, setPage] = useState<OneTabPage>(mockOneTab);

  if (page.status === "not_started") return <SetupForm onSubmit={() => setPage({ ...page, status: "in_review" })} />;

  const live = page.status === "live";
  const open = () => Linking.openURL(page.url.startsWith("http") ? page.url : `https://${page.url}`).catch(() => toast.error("Couldn't open the page"));

  return (
    <Screen
      jumpLinks={[
        { key: "status", label: "Status" },
        { key: "edit", label: "Edit page" },
        ...(live ? [{ key: "nfc", label: "NFC tags" }] : []),
      ]}
    >
      {/* The page's one discrete item: its state, address and the way to open it. */}
      <Card>
        <View className="flex-row items-center justify-between">
          <Text className="font-bold text-lg">{live ? "Your page is live" : "In review"}</Text>
          <Badge label={live ? "Live" : "Pending"} tone={live ? "success" : "neutral"} />
        </View>
        <Text className="text-sm mt-1 text-textMuted">{page.url}</Text>
        {live ? (
          <Button variant="secondary" size="sm" className="self-start mt-3" onPress={open}>
            <Icon name="open-outline" size={15} color={colors.primaryDeep} />
            <Text>View page</Text>
          </Button>
        ) : null}
      </Card>

      <Section id="status" title="Approval status">
        <View>
          {page.steps.map((s, i) => (
            <View key={s.label} className="flex-row">
              <View className="items-center mr-3">
                <View className={cn("w-7 h-7 rounded-full items-center justify-center", s.done ? "bg-primaryDeep" : "bg-muted")}>
                  {s.done ? <Icon name="checkmark" size={15} color={colors.onPrimary} /> : <Text className="text-xs font-semibold text-textMuted">{i + 1}</Text>}
                </View>
                {i < page.steps.length - 1 ? <View className="w-0.5 flex-1 bg-border my-1" /> : null}
              </View>
              <View className={cn("flex-1", i < page.steps.length - 1 && "pb-4")}>
                <View className="flex-row justify-between">
                  <Text className="font-semibold">{s.label}</Text>
                  {s.date ? <Text className="text-xs text-textMuted">{s.date}</Text> : null}
                </View>
                <Text className="text-sm text-textMuted">{s.detail}</Text>
              </View>
            </View>
          ))}
        </View>
      </Section>

      <Section id="edit" title="Edit landing page">
        {(
          [
            ["information-circle-outline", "Business info", "Name, description, contact and hours"],
            ["images-outline", "Photos", "Cover and gallery"],
            ["restaurant-outline", "Menus", "Upload or update your menu"],
            ["link-outline", "Links", "Website, booking and socials"],
          ] as const
        ).map(([icon, title, subtitle], i, arr) => (
          <ListRow
            key={title}
            icon={icon}
            title={title}
            subtitle={subtitle}
            // The page is built from the business profile, so editing a section edits the profile.
            onPress={live ? () => navigation.navigate("BusinessProfile") : undefined}
            chevron={live}
            last={i === arr.length - 1}
          />
        ))}
        {!live ? <Note>Editing unlocks once your page is approved.</Note> : null}
      </Section>

      {live ? (
        <Section id="nfc" title="NFC tags" count={page.nfcTags.filter((t) => t.status === "active").length}>
          {page.nfcTags.map((t, i) => (
            <ListRow
              key={t.id}
              icon="radio-outline"
              iconTone={t.status === "active" ? "success" : undefined}
              title={t.location}
              subtitle={t.status === "active" ? `${t.tapsThisMonth} taps this month` : "Not active"}
              right={<Badge label={t.status === "active" ? "Active" : "Inactive"} tone={t.status === "active" ? "success" : "neutral"} />}
              chevron={false}
              last={i === page.nfcTags.length - 1}
            />
          ))}
          <Note>Monthly analytics for your page are emailed to {mockBusiness.email}.</Note>
        </Section>
      ) : null}
    </Screen>
  );
}

function SetupForm({ onSubmit }: { onSubmit: () => void }) {
  const [form, setForm] = useState({
    name: mockBusiness.name,
    address: `${mockBusiness.address}, ${mockBusiness.city}`,
    phone: mockBusiness.phone,
    website: mockBusiness.website,
    description: mockBusiness.description,
  });
  const HINTS: Record<keyof typeof form, string> = {
    name: "e.g. Tang Sushie",
    address: "Street, city",
    phone: "(212) 555-0199",
    website: "https://",
    description: "What your landing page should say",
  };
  const field = (k: keyof typeof form, label: string, multiline = false) => (
    <Field label={label} hint={HINTS[k]} value={form[k]} onChangeText={(v) => setForm((f) => ({ ...f, [k]: v }))} multiline={multiline} />
  );

  return (
    <Screen>
      <View className="gap-4">
        {field("name", "Business name")}
        {field("address", "Address")}
        {field("phone", "Phone")}
        {field("website", "Website")}
        {field("description", "Description", true)}
      </View>
      <Button
        size="lg"
        onPress={() =>
          Alert.alert("Submit for approval?", "The add-on is charged to your wallet once approved.", [
            { text: "Cancel", style: "cancel" },
            { text: "Submit", onPress: onSubmit },
          ])
        }
      >
        <Text>Submit setup form</Text>
      </Button>
    </Screen>
  );
}
