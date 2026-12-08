import React, { useState } from "react";
import { View } from "react-native";
import { Avatar, Badge, Button, Card, IconTile, LinkButton, notYet, Screen, Section, Text, useHeaderButton } from "../../components/business/kit";
import Field from "../../components/business/Field";
import { PickerSheet, SelectField } from "../../components/business/Picker";
import { useToast } from "../../components/business/Toast";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Creator profile (Features 20–21): what businesses see on an application and what the AI
// uses to rank campaigns — creator title, bio, content categories and location (US state or
// Canadian province, which businesses filter by). Sparkr admin approves each profile.

const CATEGORIES = ["Japanese", "Sushi", "Korean", "Chinese", "Italian", "Brunch", "Coffee", "Desserts", "Cocktails", "Date night", "Budget eats", "Fine dining", "Nails", "Beauty", "Spa & wellness", "Lifestyle"];
const REGIONS = [
  ["NY", "New York"],
  ["NJ", "New Jersey"],
  ["CA", "California"],
  ["IL", "Illinois"],
  ["TX", "Texas"],
  ["FL", "Florida"],
  ["MA", "Massachusetts"],
  ["WA", "Washington"],
  ["ON", "Ontario (Canada)"],
  ["BC", "British Columbia (Canada)"],
  ["QC", "Quebec (Canada)"],
] as const;

export default function CreatorProfileScreen({ navigation }: InfluencerMoreScreenProps<"CreatorProfile">) {
  const toast = useToast();
  const { profile, updateProfile } = useInfluencer();
  const [title, setTitle] = useState(profile.title);
  const [bio, setBio] = useState(profile.bio);
  const [city, setCity] = useState(profile.city);
  const [region, setRegion] = useState(profile.region);
  const [categories, setCategories] = useState(profile.categories);
  const [sheet, setSheet] = useState<"region" | "categories" | null>(null);

  const dirty = title !== profile.title || bio !== profile.bio || city !== profile.city || region !== profile.region || categories.join() !== profile.categories.join();
  const save = () => {
    if (!title.trim()) return toast.error("Add a creator title", "It's how campaigns are matched to you.");
    updateProfile({ title: title.trim(), bio: bio.trim(), city: city.trim(), region, categories });
    toast.success("Profile saved", "Recommendations update with your new details.");
    navigation.goBack();
  };
  useHeaderButton(navigation, dirty ? { label: "Save", icon: "checkmark", onPress: save } : null);

  return (
    <Screen
      hero={
        <Card>
          <View className="flex-row items-center">
            <Avatar name={profile.name} size={64} tone="accent" />
            <View className="flex-1 ml-4">
              <Text className="text-lg font-bold">{profile.name}</Text>
              <Text className="text-[13px] text-textMuted">{profile.handle} · since {profile.memberSince}</Text>
              <View className="mt-2">
                <Badge label={profile.approval === "approved" ? "Approved by Sparkr" : "Waiting for approval"} tone={profile.approval === "approved" ? "success" : "accent"} icon="shield-checkmark" />
              </View>
            </View>
          </View>
          <LinkButton label="Change photo" onPress={() => notYet("Change photo", "Takes a new photo with the camera or picks one from your library.")} />
        </Card>
      }
    >
      <Section title="About you">
        <Field label="Creator title" hint="e.g. NYC food creator" value={title} onChangeText={setTitle} helper="AI matches campaigns to this first." />
        <Field label="Bio" hint="What you post and who follows you" value={bio} onChangeText={setBio} multiline className="mt-2" helper={`${bio.length}/200`} maxLength={200} />
      </Section>

      <Section title="Content categories" action={<LinkButton label="Edit" onPress={() => setSheet("categories")} />}>
        <View className="flex-row flex-wrap gap-2">
          {categories.map((c) => (
            <Badge key={c} label={c} tone="primary" />
          ))}
          {!categories.length ? <Text className="text-sm text-textMuted">Pick a few so the right places find you.</Text> : null}
        </View>
      </Section>

      <Section title="Location">
        <View className="flex-row gap-5">
          <Field className="flex-1" label="City" hint="e.g. New York" value={city} onChangeText={setCity} />
          <SelectField className="flex-1" label="State / province" value={REGIONS.find(([k]) => k === region)?.[1]} onPress={() => setSheet("region")} />
        </View>
        <Text className="text-xs text-textMuted mt-2">Businesses filter influencers by state or province. Campaigns near you show first.</Text>
      </Section>

      <Card tone="tint">
        <View className="flex-row items-center">
          <IconTile icon="sparkles" tone="success" size={40} />
          <Text className="text-[13px] flex-1 ml-3 leading-[18px]">
            Your title and categories decide which campaigns are recommended first, together with how busy each business is on Sparkr.
          </Text>
        </View>
      </Card>

      {dirty ? (
        <Button size="lg" onPress={save}>
          <Text>Save changes</Text>
        </Button>
      ) : null}

      <PickerSheet
        visible={sheet === "region"}
        onClose={() => setSheet(null)}
        title="State or province"
        options={REGIONS.map(([key, label]) => ({ key, label }))}
        value={region}
        onSelect={setRegion}
      />
      <PickerSheet
        visible={sheet === "categories"}
        onClose={() => setSheet(null)}
        title="Content categories"
        subtitle="Pick everything you post about."
        options={CATEGORIES.map((c) => ({ key: c, label: c }))}
        values={categories}
        onToggle={(c) => setCategories((list) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]))}
      />
    </Screen>
  );
}
