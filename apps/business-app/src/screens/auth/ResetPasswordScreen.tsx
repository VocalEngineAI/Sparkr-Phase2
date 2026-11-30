import React, { useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import AuthShell from "../../components/auth/AuthShell";
import IconField from "../../components/auth/IconField";
import PrimaryButton from "../../components/auth/PrimaryButton";
import { Text } from "../../components/ui/text";
import { useToast } from "../../components/business/Toast";

type Props = NativeStackScreenProps<AuthStackParamList, "ResetPassword">;

export default function ResetPasswordScreen({ navigation, route }: Props) {
  const { role, email } = route.params;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  // Frontend-only: validate, confirm, and return to login. No backend call yet.
  const submit = () => {
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (confirm !== password) return setError("Passwords don't match.");
    setError(null);
    toast.success("Password updated", "Sign in with your new password.");
    navigation.popTo("Login", { role });
  };

  return (
    <AuthShell onBack={() => navigation.goBack()}>
      <Text className="text-[26px] leading-[34px] font-bold text-center">New password</Text>
      <Text className="text-sm text-textMuted text-center leading-5 mt-2 mb-4">
        Choose a new password for <Text className="text-sm font-semibold">{email}</Text>.
      </Text>

      <IconField
        icon="lock-closed-outline"
        secure
        value={password}
        onChangeText={setPassword}
        placeholder="New password"
        hint="At least 8 characters"
        textContentType="newPassword"
        autoComplete="new-password"
      />
      <IconField
        icon="lock-closed-outline"
        secure
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Confirm password"
        hint="Type it again"
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      {error ? <Text className="text-sm text-coral text-center mt-4">{error}</Text> : null}

      <PrimaryButton label="Reset password" onPress={submit} className="mt-7" />
    </AuthShell>
  );
}
