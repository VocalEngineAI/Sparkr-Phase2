import React, { useState } from "react";
import { View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
// Per-icon imports: the package's root index re-exports ~2,400 icons, which bloats the
// bundle and trips Metro's resolver.
import Store from "lucide-react-native/icons/store";
import Camera from "lucide-react-native/icons/camera";
import type { LucideIcon } from "lucide-react-native";
import type { AuthRole, AuthStackParamList } from "../../navigation/AuthNavigator";
import AuthShell from "../../components/auth/AuthShell";
import PrimaryButton from "../../components/auth/PrimaryButton";
import FooterLink from "../../components/auth/FooterLink";
import { Text } from "@sparkr/ui/components/ui/text";
import { CheckCircle, OptionCard, toneColors, type Tone } from "@sparkr/ui/components/kit";

type Props = NativeStackScreenProps<AuthStackParamList, "ChooseRole">;

// One app, two account types. This is asked once, up front; sign-up and login carry the
// answer along so the mock auth knows which role to sign in as.
const ROLES: { value: AuthRole; icon: LucideIcon; tone: Tone; label: string; body: string }[] = [
  {
    value: "business",
    icon: Store,
    tone: "primary",
    label: "Business",
    body: "Restaurants, salons, spas and other local businesses running campaigns.",
  },
  {
    value: "influencer",
    icon: Camera, // influencers visit and create content
    tone: "accent",
    label: "Influencer",
    body: "Creators and reviewers who visit, post and get rewarded.",
  },
];

export default function ChooseRoleScreen({ navigation }: Props) {
  const [role, setRole] = useState<AuthRole | null>(null);

  return (
    <AuthShell
      onBack={() => navigation.goBack()}
      title="Who are you joining as?"
      subtitle="You can't change this later, so pick the one that fits."
      card={false}
      bandHeight={150}
      footer={
        <>
          <PrimaryButton label="Continue" disabled={!role} onPress={() => role && navigation.navigate("CreateAccount", { role })} />
          <View className="mt-5">
            <FooterLink
              prompt="Already have an account?"
              action="Sign in"
              onPress={() => navigation.navigate("Login", { role: role ?? "business" })}
            />
          </View>
        </>
      }
    >
      <View className="gap-4">
        {ROLES.map((r) => {
          const selected = r.value === role;
          const c = toneColors(r.tone);
          return (
            <OptionCard
              key={r.value}
              selected={selected}
              pad="p-5"
              onPress={() => setRole(r.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <View className="w-14 h-14 rounded-2xl items-center justify-center mr-4" style={{ backgroundColor: c.bg }}>
                <r.icon size={26} strokeWidth={1.75} color={c.fg} />
              </View>
              <View className="flex-1">
                <Text className="text-lg font-bold mb-0.5">{r.label}</Text>
                <Text className="text-[13px] text-textMuted leading-[18px]">{r.body}</Text>
              </View>
              <CheckCircle on={selected} />
            </OptionCard>
          );
        })}
      </View>
    </AuthShell>
  );
}
