import React, { useState } from "react";
import { Image, Pressable, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "../../components/auth/AuthShell";
import CongratsModal from "../../components/auth/CongratsModal";
import IconField from "../../components/auth/IconField";
import PrimaryButton from "../../components/auth/PrimaryButton";
import { Text } from "@sparkr/ui/components/ui/text";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";

type Props = NativeStackScreenProps<AuthStackParamList, "FillProfile">;

const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say"] as const;
type Gender = (typeof GENDERS)[number];

const DIAL_CODES = [
  { key: "US", flag: "🇺🇸", code: "+1", label: "United States" },
  { key: "CA", flag: "🇨🇦", code: "+1", label: "Canada" },
  { key: "GB", flag: "🇬🇧", code: "+44", label: "United Kingdom" },
  { key: "AU", flag: "🇦🇺", code: "+61", label: "Australia" },
  { key: "MX", flag: "🇲🇽", code: "+52", label: "Mexico" },
  { key: "CN", flag: "🇨🇳", code: "+86", label: "China" },
  { key: "KR", flag: "🇰🇷", code: "+82", label: "South Korea" },
] as const;
type Dial = (typeof DIAL_CODES)[number]["key"];

export default function FillProfileScreen({ navigation, route }: Props) {
  const { role, email: signupEmail, photoUri } = route.params; // photoUri comes back from CapturePhoto
  const isBusiness = role === "business";
  const { signInAs } = useAuth();

  const [fullName, setFullName] = useState("");
  const [nickname, setNickname] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState(signupEmail);
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<Gender | null>(null);
  const [dial, setDial] = useState<Dial>("US");
  const [picker, setPicker] = useState<"gender" | "dial" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false); // profile saved: congratulations card, then signed in
  const dialCode = DIAL_CODES.find((d) => d.key === dial)!;

  const submit = () => {
    if (!fullName.trim())
      return setError(
        `Enter your ${isBusiness ? "business name" : "full name"}.`,
      );
    setError(null);
    // Influencers have one more step: link their social accounts (Feature 20).
    if (!isBusiness) return navigation.navigate("LinkSocials", { email: email.trim() || signupEmail });
    // Frontend-only: nothing is stored yet. The profile is the last sign-up step, so the
    // congratulations card shows here and signs the user in after a moment.
    setDone(true);
  };

  return (
    <>
      <CongratsModal visible={done} onDone={() => signInAs(role)} />
      <AuthShell
        onBack={() => navigation.goBack()}
        title="Fill your profile"
        subtitle="Tell us a little about yourself"
        bandHeight={230}
      >
        {/* Avatar with an edit badge; tapping opens the camera. */}
        <Pressable
          onPress={() =>
            navigation.navigate("CapturePhoto", { role, email: signupEmail })
          }
          className="self-center mb-4 -mt-16"
          accessibilityLabel={
            photoUri ? "Retake profile photo" : "Add profile photo"
          }
        >
          <View className="w-28 h-28 rounded-full bg-primaryTint border-4 border-surface items-center justify-center overflow-hidden">
            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                className="w-full h-full"
                resizeMode="cover"
              />
            ) : (
              <Ionicons name="person" size={56} color={colors.primaryDeep} />
            )}
          </View>
          <View className="absolute right-0 bottom-1 w-9 h-9 rounded-full bg-peach border-2 border-surface items-center justify-center">
            <Ionicons name="camera" size={16} color={colors.white} />
          </View>
        </Pressable>

        <IconField
          value={fullName}
          onChangeText={setFullName}
          placeholder={isBusiness ? "Business name" : "Full name"}
          hint={isBusiness ? "e.g. Tang Sushie" : "e.g. Kenny Moy"}
          autoCapitalize="words"
          textContentType={isBusiness ? "organizationName" : "name"}
        />
        <IconField
          value={nickname}
          onChangeText={setNickname}
          placeholder={isBusiness ? "Owner/manager’s name" : "Nickname"}
          hint={isBusiness ? "e.g. Kenny Moy" : "What should we call you?"}
          autoCapitalize="words"
        />
        <IconField
          value={dob}
          onChangeText={setDob}
          placeholder="Date of birth"
          hint="MM/DD/YYYY"
          keyboardType="numbers-and-punctuation"
          trailing={
            <Ionicons
              name="calendar-outline"
              size={18}
              color={colors.textMuted}
            />
          }
        />
        <IconField
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          hint="name@example.com"
          autoCapitalize="none"
          keyboardType="email-address"
          textContentType="emailAddress"
          trailing={
            <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
          }
        />
        <IconField
          value={phone}
          onChangeText={setPhone}
          placeholder="Phone number"
          hint="(212) 555-0199"
          keyboardType="phone-pad"
          textContentType="telephoneNumber"
          prefix={
            <Pressable
              onPress={() => setPicker("dial")}
              className="flex-row items-center"
              hitSlop={8}
              accessibilityLabel={`Country code ${dialCode.code}`}
            >
              <Text className="text-base">{dialCode.flag}</Text>
              <Ionicons
                name="chevron-down"
                size={14}
                color={colors.textMuted}
                style={{ marginHorizontal: 4 }}
              />
              <Text className="text-[15px] text-textMuted">
                {dialCode.code}
              </Text>
            </Pressable>
          }
        />
        <SelectField
          underline
          label="Gender"
          value={gender ?? undefined}
          placeholder="Gender"
          onPress={() => setPicker("gender")}
        />

        {error ? (
          <Text className="text-sm text-coral text-center mt-4">{error}</Text>
        ) : null}

        <PrimaryButton label="Continue" onPress={submit} className="mt-7" />

        <PickerSheet
          visible={picker === "gender"}
          onClose={() => setPicker(null)}
          title="Gender"
          options={GENDERS.map((g) => ({ key: g, label: g }))}
          value={gender}
          onSelect={setGender}
        />
        <PickerSheet
          visible={picker === "dial"}
          onClose={() => setPicker(null)}
          title="Country code"
          options={DIAL_CODES.map((d) => ({
            key: d.key,
            label: `${d.flag}  ${d.label}`,
            description: d.code,
          }))}
          value={dial}
          onSelect={setDial}
        />
      </AuthShell>
    </>
  );
}
