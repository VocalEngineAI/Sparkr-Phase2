import React, { useEffect, useRef, useState } from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Avatar, Badge, Button, Card, Icon, LinkButton, Screen, Section, Text, useHeaderButton } from "../../components/business/kit";
import Field from "../../components/business/Field";
import { PickerSheet, SelectField } from "../../components/business/Picker";
import { useToast } from "../../components/business/Toast";
import { compactFollowers } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import { pickMedia } from "../../lib/media";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Creator profile (Features 20–21): the influencer edits the details businesses see on an
// application — photo, name, creator title, bio and location (US state or Canadian province,
// which businesses filter by). The only figure shown is the total follower count across
// verified accounts. Sparkr admin approves each profile.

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
const BIO_MAX = 200;

const APPROVAL = {
  approved: { label: "Approved by Sparkr", tone: "success", icon: "shield-checkmark" },
  pending: { label: "Waiting for approval", tone: "accent", icon: "hourglass-outline" },
  rejected: { label: "Changes needed", tone: "warning", icon: "alert-circle-outline" },
} as const;

export default function CreatorProfileScreen({ navigation }: InfluencerMoreScreenProps<"CreatorProfile">) {
  const toast = useToast();
  const { profile, updateProfile } = useInfluencer();
  const [photoUri, setPhotoUri] = useState(profile.photoUri);
  const [name, setName] = useState(profile.name);
  const [title, setTitle] = useState(profile.title);
  const [bio, setBio] = useState(profile.bio);
  const [city, setCity] = useState(profile.city);
  const [region, setRegion] = useState(profile.region);
  const [regionOpen, setRegionOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const saved = useRef(false);

  const errors = {
    name: !name.trim() ? "Add your name." : null,
    title: !title.trim() ? "Add a title, e.g. NYC food creator." : null,
    city: !city.trim() ? "Add your city." : null,
  };
  const valid = !errors.name && !errors.title && !errors.city;
  const dirty =
    photoUri !== profile.photoUri || name !== profile.name || title !== profile.title || bio !== profile.bio || city !== profile.city || region !== profile.region;

  const save = () => {
    setTouched(true);
    if (!valid) return;
    updateProfile({ photoUri, name: name.trim(), title: title.trim(), bio: bio.trim(), city: city.trim(), region });
    saved.current = true;
    toast.success("Profile saved");
    navigation.goBack();
  };
  useHeaderButton(navigation, dirty ? { label: "Save", icon: "checkmark", onPress: save } : null);

  // Leaving with unsaved edits asks first.
  useEffect(
    () =>
      navigation.addListener("beforeRemove", (e) => {
        if (!dirty || saved.current) return;
        e.preventDefault();
        Alert.alert("Discard changes?", "Your profile edits haven't been saved.", [
          { text: "Keep editing", style: "cancel" },
          { text: "Discard", style: "destructive", onPress: () => navigation.dispatch(e.data.action) },
        ]);
      }),
    [navigation, dirty]
  );

  const changePhoto = async () => {
    const m = await pickMedia();
    if (m) setPhotoUri(m.uri);
  };
  const followers = profile.accounts.filter((a) => a.status === "verified").reduce((n, a) => n + (a.followers ?? 0), 0);
  const approval = APPROVAL[profile.approval];

  return (
    <Screen
      hero={
        <Card>
          <View className="items-center pt-1">
            <View>
              <Avatar name={name || profile.name} uri={photoUri} size={96} tone="accent" />
              <Button
                size="icon"
                className="absolute bottom-0 right-0 w-9 h-9 rounded-full border-[3px] border-white"
                onPress={changePhoto}
                accessibilityLabel={photoUri ? "Change photo" : "Add photo"}
              >
                <Icon name="camera" size={16} color={colors.white} />
              </Button>
            </View>
            <Text className="text-xl font-bold mt-3 text-center" numberOfLines={1}>
              {name.trim() || profile.name}
            </Text>
            <Text className="text-[13px] text-textMuted text-center" numberOfLines={1}>
              {[profile.handle, title.trim()].filter(Boolean).join(" · ")}
            </Text>
            <View className="flex-row flex-wrap justify-center gap-2 mt-3">
              <Badge label={`${compactFollowers(followers)} followers`} tone="primary" icon="people" />
              <Badge label={approval.label} tone={approval.tone} icon={approval.icon} />
            </View>
            {photoUri ? (
              <View className="mt-1">
                <LinkButton label="Remove photo" onPress={() => setPhotoUri(undefined)} />
              </View>
            ) : null}
          </View>
        </Card>
      }
    >
      <Section title="About you">
        <View className="gap-2">
          <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" error={touched ? errors.name : null} />
          <Field
            label="Creator title"
            hint="e.g. NYC food creator"
            value={title}
            onChangeText={setTitle}
            error={touched ? errors.title : null}
          />
          <Field
            label="Bio"
            hint="What you post and who follows you"
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={BIO_MAX}
            helper={`${bio.length}/${BIO_MAX}`}
          />
        </View>
      </Section>

      <Section title="Location">
        <View className="gap-2">
          <Field label="City" hint="e.g. New York" value={city} onChangeText={setCity} error={touched ? errors.city : null} />
          <SelectField label="State or province" value={REGIONS.find(([k]) => k === region)?.[1]} onPress={() => setRegionOpen(true)} />
        </View>
      </Section>

      <PickerSheet
        visible={regionOpen}
        onClose={() => setRegionOpen(false)}
        title="State or province"
        options={REGIONS.map(([key, label]) => ({ key, label }))}
        value={region}
        onSelect={(k) => {
          setRegion(k);
          setRegionOpen(false);
        }}
      />
    </Screen>
  );
}
