import React, { useState } from "react";
import { Pressable, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "../../components/auth/AuthShell";
import IconField from "../../components/auth/IconField";
import Checkbox from "../../components/auth/Checkbox";
import PrimaryButton from "../../components/auth/PrimaryButton";
import FooterLink from "../../components/auth/FooterLink";
import { OrDivider, SocialRow } from "../../components/auth/Social";
import { Text } from "../../components/ui/text";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

const EMAIL = /^\S+@\S+\.\S+$/;

export default function LoginScreen({ navigation, route }: Props) {
  const { signInAs } = useAuth();
  const { role } = route.params;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Frontend-only: validate, then sign in with the chosen role. No backend call yet.
  const submit = () => {
    if (!EMAIL.test(email.trim())) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    setError(null);
    signInAs(role);
  };

  return (
    <AuthShell
      onBack={() => navigation.goBack()}
      below={
        <>
          <OrDivider label="or continue with" className="mb-5" />
          <SocialRow />
          <View className="mt-7">
            <FooterLink prompt="Don't have an account?" action="Sign up" onPress={() => navigation.navigate("CreateAccount", { role })} />
          </View>
        </>
      }
    >
      <Text className="text-[26px] leading-[34px] font-bold text-center">Sign in</Text>
      <Text className="text-sm text-textMuted text-center mt-1 mb-4">
        {role === "business" ? "Business account" : "Influencer account"}
      </Text>

      <IconField
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        hint="name@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
      />
      <IconField
        secure
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        hint="Your password"
        textContentType="password"
        autoComplete="current-password"
      />

      <View className="flex-row items-center justify-between mt-5">
        <Checkbox checked={remember} onChange={setRemember} label="Remember me" />
        <Pressable onPress={() => navigation.navigate("ForgotPassword", { role })} hitSlop={8}>
          <Text className="text-sm font-semibold text-primary">Forgot password?</Text>
        </Pressable>
      </View>

      {error ? <Text className="text-sm text-coral text-center mt-4">{error}</Text> : null}

      <PrimaryButton label="Sign in" onPress={submit} className="mt-6" />
    </AuthShell>
  );
}
