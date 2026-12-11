import React, { useState } from "react";
import { View } from "react-native";
import Field from "@sparkr/ui/components/Field";
import { LinkButton, notYet, Segmented } from "@sparkr/ui/components/kit";
import { Button } from "@sparkr/ui/components/ui/button";
import { Text } from "@sparkr/ui/components/ui/text";
import AuthShell from "../../components/auth/AuthShell";
import Checkbox from "../../components/auth/Checkbox";
import { OrDivider, SocialRow } from "../../components/auth/Social";
import { useAuth } from "../../context/AuthContext";

// The one signed-out screen: log in or sign up on the same card (Feature 17: one Sparkr account
// for every business). Sign-up takes what one-tap membership reuses later: name, email,
// mobile and birthday. Auth is mocked: a valid form signs straight in.

type Mode = "login" | "signup";

const EMAIL = /^\S+@\S+\.\S+$/;

/** Typing "12041996" reads as "12/04/1996". */
function maskBirthday(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join("/");
}

/** "12/04/1996" → "1996-12-04", or null when it isn't a real date in the past. */
function birthdayIso(s: string) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!m) return null;
  const [, mm, dd, yyyy] = m.map(Number) as unknown as number[];
  const d = new Date(yyyy, mm - 1, dd);
  if (d.getMonth() !== mm - 1 || d.getDate() !== dd || yyyy < 1900 || d > new Date()) return null;
  return `${yyyy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [birthday, setBirthday] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const switchMode = (m: Mode) => {
    setMode(m);
    setErrors({});
  };

  const submit = () => {
    const e: Record<string, string> = {};
    if (mode === "signup" && name.trim().split(" ").filter(Boolean).length < 2) e.name = "Enter your first and last name.";
    if (!EMAIL.test(email.trim())) e.email = "Enter a valid email address.";
    if (mode === "signup" && phone.replace(/\D/g, "").length < 10) e.phone = "Enter a 10-digit mobile number.";
    const bday = birthdayIso(birthday);
    if (mode === "signup" && !bday) e.birthday = "Enter your birthday as MM/DD/YYYY.";
    if (mode === "login" ? !password : password.length < 8) e.password = mode === "login" ? "Enter your password." : "Use at least 8 characters.";
    setErrors(e);
    if (Object.keys(e).length) return;
    if (mode === "login") signIn();
    else signIn({ name: name.trim(), email: email.trim(), phone: phone.trim(), birthday: bday! });
  };

  return (
    <AuthShell
      title={mode === "login" ? "Welcome back" : "Join Sparkr"}
      subtitle={mode === "login" ? "Log in to your Sparkr account" : "One account for every Sparkr business"}
      below={
        <>
          <OrDivider label="or continue with" className="mb-5" />
          <SocialRow />
        </>
      }
    >
      <Segmented
        options={[
          ["login", "Log in"],
          ["signup", "Sign up"],
        ]}
        value={mode}
        onChange={switchMode}
        className="mb-2"
      />

      {mode === "signup" ? (
        <Field variant="underline" label="Full name" hint="Maya Rodriguez" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" autoComplete="name" error={errors.name} />
      ) : null}
      <Field
        variant="underline"
        label="Email"
        hint="name@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        textContentType="emailAddress"
        autoComplete="email"
        error={errors.email}
      />
      {mode === "signup" ? (
        <>
          <Field variant="underline" label="Mobile number" hint="(917) 555-0112" value={phone} onChangeText={setPhone} keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" error={errors.phone} />
          <Field variant="underline" label="Birthday" hint="MM/DD/YYYY" value={birthday} onChangeText={(t) => setBirthday(maskBirthday(t))} keyboardType="number-pad" maxLength={10} error={errors.birthday} />
        </>
      ) : null}
      <Field
        variant="underline"
        secure
        label="Password"
        hint={mode === "login" ? "Your password" : "At least 8 characters"}
        value={password}
        onChangeText={setPassword}
        textContentType={mode === "login" ? "password" : "newPassword"}
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        error={errors.password}
      />

      {mode === "login" ? (
        <View className="flex-row items-center justify-between mt-5">
          <Checkbox checked={remember} onChange={setRemember} label="Remember me" />
          <LinkButton label="Forgot password?" onPress={() => notYet("Reset password", "Password reset emails need the backend.")} />
        </View>
      ) : null}

      <Button size="lg" className="w-full mt-6" onPress={submit}>
        <Text className="text-base font-bold">{mode === "login" ? "Log in" : "Create account"}</Text>
      </Button>

      {mode === "signup" ? (
        <Text className="text-[11px] text-textMuted text-center leading-4 mt-4 px-2">
          By creating an account you agree to Sparkr's <Text className="text-[11px] text-primaryDeep font-semibold">Terms and Conditions</Text>
        </Text>
      ) : null}
    </AuthShell>
  );
}
