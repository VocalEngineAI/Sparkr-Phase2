import React, { useEffect, useState } from "react";
import { View } from "react-native";
import type { CustomerSegment } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Text } from "../kit";

// Create or edit a segment's name and description. Pass `segment` to edit one; membership
// (which customers are in it) is picked separately, from the segment's own page.

export type SegmentDraft = { name: string; description: string };

type Errors = Partial<Record<"name", string>>;

export function SegmentSheet({
  visible,
  onClose,
  segment,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  /** Edit this segment instead of adding one. */
  segment?: CustomerSegment;
  onSave: (draft: SegmentDraft) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!visible) return;
    setName(segment?.name ?? "");
    setDescription(segment?.description ?? "");
    setErrors({});
  }, [visible, segment]);

  const save = () => {
    const clean = name.trim();
    if (!clean) {
      setErrors({ name: "Give this segment a name" });
      return;
    }
    onSave({ name: clean, description: description.trim() });
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={segment ? "Edit segment" : "New segment"}
      subtitle="A saved group of members to message or offer deals to."
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-5" onPress={save}>
            <Text>{segment ? "Save" : "Create"}</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        <Field label="Name" hint="e.g. Birthdays this month" value={name} onChangeText={setName} error={errors.name} />
        <Field label="Description" hint="e.g. Members with a birthday this month" value={description} onChangeText={setDescription} multiline />
      </View>
    </BottomSheet>
  );
}
