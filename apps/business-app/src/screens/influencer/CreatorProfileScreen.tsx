import React, { useState } from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { Avatar, Badge, Button, Icon, LinkButton, Screen, Section, Text } from "@sparkr/ui/components/kit";
import Field from "@sparkr/ui/components/Field";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";
import { compactFollowers } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import { pickPhoto } from "../../lib/media";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Creator profile (Features 20–21): the influencer edits the details businesses see on an
// application — photo, name, creator title, bio and location (US state or Canadian province,
// which businesses filter by). The only figure shown is the total follower count across
// verified accounts. Sparkr admin approves each profile. Laid out like the customer app's
// Account page: the photo with its Change photo button on the page, then the fields; Save sits
// at the bottom and only lights up once something changed.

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
  approved: { label: "Approved by Sparkr", tone: "success" },
  pending: { label: "Waiting for approval", tone: "accent" },
  rejected: { label: "Changes needed", tone: "warning" },
} as const;

export default function CreatorProfileScreen(_: InfluencerMoreScreenProps<"CreatorProfile">) {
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
    if (!valid) {
      toast.error("Check the highlighted fields");
      return;
    }
    updateProfile({ photoUri, name: name.trim(), title: title.trim(), bio: bio.trim(), city: city.trim(), region });
    toast.success("Profile saved", "Businesses see the update on your next application.");
  };

  const changePhoto = async () => {
    const uri = await pickPhoto({ square: true });
    if (uri) setPhotoUri(uri);
  };
  const followers = profile.accounts.filter((a) => a.status === "verified").reduce((n, a) => n + (a.followers ?? 0), 0);
  const approval = APPROVAL[profile.approval];

  return (
    <Screen>
      <View className="flex-row items-center">
        <Avatar name={name.trim() || profile.name} uri={photoUri} size={72} solid />
        <View className="ml-4 flex-1 items-start gap-1">
          <Button variant="secondary" size="sm" onPress={changePhoto}>
            <Icon name="camera-outline" size={16} color={colors.primaryDeep} />
            <Text>{photoUri ? "Change photo" : "Add photo"}</Text>
          </Button>
          {photoUri ? <LinkButton label="Remove photo" onPress={() => setPhotoUri(undefined)} /> : null}
        </View>
      </View>

      {/* The creator as businesses see them: handle, verified reach and Sparkr's approval. */}
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-[15px] font-semibold">{profile.handle}</Text>
          <Text className="text-[13px] text-textMuted mt-0.5">{compactFollowers(followers)} verified followers</Text>
        </View>
        <Badge label={approval.label} tone={approval.tone} />
      </View>

      <Section title="About you">
        <View className="gap-2">
          <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" error={touched ? errors.name : null} />
          <Field label="Creator title" hint="e.g. NYC food creator" value={title} onChangeText={setTitle} error={touched ? errors.title : null} />
          <Field label="Bio" hint="What you post and who follows you" value={bio} onChangeText={setBio} multiline maxLength={BIO_MAX} helper={`${bio.length}/${BIO_MAX}`} />
          <Field label="City" hint="e.g. New York" value={city} onChangeText={setCity} error={touched ? errors.city : null} />
          <SelectField label="State or province" value={REGIONS.find(([k]) => k === region)?.[1]} onPress={() => setRegionOpen(true)} />
        </View>
      </Section>

      <Button onPress={save} disabled={!dirty}>
        <Text className="font-bold">{dirty ? "Save changes" : "All changes saved"}</Text>
      </Button>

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
