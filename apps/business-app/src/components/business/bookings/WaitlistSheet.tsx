import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Text } from "../kit";

// Walk-ins waiting outside get the next table that opens up, whichever one it is — so
// unlike a reservation there's no table to assign up front, just a name and party size.

export type WaitlistDraft = {
  name: string;
  partySize: number;
};

export function WaitlistSheet({
  visible,
  onClose,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  onSave: (draft: WaitlistDraft) => void;
}) {
  const [draft, setDraft] = useState<WaitlistDraft>({ name: "", partySize: 2 });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setDraft({ name: "", partySize: 2 });
      setError(null);
    }
  }, [visible]);

  const set = <K extends keyof WaitlistDraft>(k: K) => (v: WaitlistDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const save = () => {
    if (!draft.name.trim()) {
      setError("Enter the guest's name");
      return;
    }
    onSave({ ...draft, name: draft.name.trim() });
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Add to waitlist"
      subtitle="They'll take the next table that opens up."
      footer={
        <Button size="lg" onPress={save}>
          <Text>Add to waitlist</Text>
        </Button>
      }
    >
      <View className="gap-4">
        <Field label="Guest name" hint="e.g. Okafor" value={draft.name} onChangeText={set("name")} error={error} />

        <View className="flex-row items-center">
          <Text className="font-semibold flex-1">Persons</Text>
          <Button variant="secondary" size="icon" className="w-9 h-9 rounded-full" onPress={() => set("partySize")(Math.max(1, draft.partySize - 1))} accessibilityLabel="Decrease party size">
            <Text className="text-lg">−</Text>
          </Button>
          <Text className="font-bold w-12 text-center">{draft.partySize}</Text>
          <Button variant="secondary" size="icon" className="w-9 h-9 rounded-full" onPress={() => set("partySize")(draft.partySize + 1)} accessibilityLabel="Increase party size">
            <Text className="text-lg">+</Text>
          </Button>
        </View>
      </View>
    </BottomSheet>
  );
}
