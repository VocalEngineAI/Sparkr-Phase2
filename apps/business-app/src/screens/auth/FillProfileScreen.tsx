import React, { useState } from "react";
import { Alert, Image, Pressable, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import AuthShell from "../../components/auth/AuthShell";
import IconField from "../../components/auth/IconField";
import PrimaryButton from "../../components/auth/PrimaryButton";
import { Text } from "../../components/ui/text";

type Props = NativeStackScreenProps<AuthStackParamList, "FillProfile">;

const GENDERS = ["Male", "Female", "Non-binary", "Prefer not to say"];

export default function FillProfileScreen({ navigation, route }: Props) {
  const { role, email: signupEmail, photoUri } = route.params; // photoUri comes back from CapturePhoto
  const isBusiness = role === "business";

  const [fullName, setFullName] = useState("");
  const [nickname, setNickname] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState(signupEmail);
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pickGender = () =>
    Alert.alert("Gender", undefined, [
      ...GENDERS.map((g) => ({ text: g, onPress: () => setGender(g) })),
      { text: "Cancel", style: "cancel" as const },
    ]);

  const submit = () => {
    if (!fullName.trim()) return setError(`Enter your ${isBusiness ? "business name" : "full name"}.`);
    setError(null);
    navigation.navigate("CreatePin", { role });
  };

  return (
    <AuthShell onBack={() => navigation.goBack()} title="Fill your profile" subtitle="Tell us a little about yourself" bandHeight={230}>
      {/* Avatar with an edit badge; tapping opens the camera. */}
      <Pressable
        onPress={() => navigation.navigate("CapturePhoto", { role, email: signupEmail })}
        className="self-center mb-4 -mt-16"
        accessibilityLabel={photoUri ? "Retake profile photo" : "Add profile photo"}
      >
        <View className="w-28 h-28 rounded-full bg-primaryTint border-4 border-surface items-center justify-center overflow-hidden">
          {photoUri ? (
            <Image source={{ uri: photoUri }} className="w-full h-full" resizeMode="cover" />
          ) : (
            <Ionicons name="person" size={56} color={colors.primary} />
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
        autoCapitalize="words"
        textContentType={isBusiness ? "organizationName" : "name"}
      />
      <IconField value={nickname} onChangeText={setNickname} placeholder="Nickname" autoCapitalize="words" />
      <IconField
        value={dob}
        onChangeText={setDob}
        placeholder="Date of birth (MM/DD/YYYY)"
        keyboardType="numbers-and-punctuation"
        trailing={<Ionicons name="calendar-outline" size={18} color={colors.textMuted} />}
      />
      <IconField
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        textContentType="emailAddress"
        trailing={<Ionicons name="mail-outline" size={18} color={colors.textMuted} />}
      />
      <IconField
        value={phone}
        onChangeText={setPhone}
        placeholder="Phone number"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        prefix={
          <>
            <Text className="text-base">🇺🇸</Text>
            <Ionicons name="chevron-down" size={14} color={colors.textMuted} style={{ marginHorizontal: 4 }} />
            <Text className="text-[15px] text-textMuted">+1</Text>
          </>
        }
      />
      <Pressable onPress={pickGender} className="h-[60px] justify-end pb-2.5 border-b border-border" accessibilityRole="button">
        <View className="flex-row items-center justify-between">
          <Text className={gender ? "text-[15px]" : "text-[15px] text-textMuted"}>{gender || "Gender"}</Text>
          <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
        </View>
      </Pressable>

      {error ? <Text className="text-sm text-coral text-center mt-4">{error}</Text> : null}

      <PrimaryButton label="Continue" onPress={submit} className="mt-7" />
    </AuthShell>
  );
}
