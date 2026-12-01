import React, { useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import AuthShell from "../../components/auth/AuthShell";
import IconField from "../../components/auth/IconField";
import PrimaryButton from "../../components/auth/PrimaryButton";
import FooterLink from "../../components/auth/FooterLink";
import { Text } from "../../components/ui/text";

type Props = NativeStackScreenProps<AuthStackParamList, "ForgotPassword">;

const EMAIL = /^\S+@\S+\.\S+$/;

export default function ForgotPasswordScreen({ navigation, route }: Props) {
  const { role } = route.params;
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Frontend-only: validate, then on to the code screen. Nothing is actually sent yet.
  const submit = () => {
    if (!EMAIL.test(email.trim())) return setError("Enter a valid email address.");
    setError(null);
    navigation.navigate("VerifyEmail", { role, email: email.trim(), purpose: "reset" });
  };

  return (
    <AuthShell
      onBack={() => navigation.goBack()}
      below={<FooterLink prompt="Remembered it?" action="Sign in" onPress={() => navigation.goBack()} />}
    >
      <Text className="text-[26px] leading-[34px] font-bold text-center">Forgot password?</Text>
      <Text className="text-sm text-textMuted text-center leading-5 mt-2 mb-4">
        Enter the email for your account and we'll send you a code to reset your password.
      </Text>

      <IconField
        icon="mail-outline"
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        hint="name@example.com"
        autoCapitalize="none"
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        returnKeyType="send"
        onSubmitEditing={submit}
      />

      {error ? <Text className="text-sm text-coral text-center mt-4">{error}</Text> : null}

      <PrimaryButton label="Send code" onPress={submit} className="mt-7" />
    </AuthShell>
  );
}
