import React, { useState } from "react";
import { View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "../../components/auth/AuthShell";
import PrimaryButton from "../../components/auth/PrimaryButton";
import CongratsModal from "../../components/auth/CongratsModal";
import { applyKey, CodeBoxes, NumberPad } from "../../components/auth/CodeEntry";
import { Text } from "../../components/ui/text";

type Props = NativeStackScreenProps<AuthStackParamList, "CreatePin">;

const PIN_LENGTH = 4;

export default function CreatePinScreen({ navigation, route }: Props) {
  const { signInAs } = useAuth();
  const [pin, setPin] = useState("");
  const [done, setDone] = useState(false);

  // Frontend-only: the PIN isn't stored anywhere yet. Completing it shows the
  // congratulations card, which signs the user in after a moment.
  const submit = () => {
    if (pin.length === PIN_LENGTH) setDone(true);
  };

  return (
    <>
      <CongratsModal visible={done} onDone={() => signInAs(route.params.role)} />
      <AuthShell
        onBack={() => navigation.goBack()}
        title="Create a PIN"
        subtitle="A quick unlock for your account and staff devices"
        footer={
          <>
            <PrimaryButton label="Continue" onPress={submit} disabled={pin.length < PIN_LENGTH} />
            <View className="mt-4">
              <NumberPad onKey={(key) => setPin((p) => applyKey(p, key, PIN_LENGTH))} />
            </View>
          </>
        }
      >
        <Text className="text-base font-bold text-center mb-5">Choose 4 digits</Text>
        <CodeBoxes length={PIN_LENGTH} value={pin} masked />
      </AuthShell>
    </>
  );
}
