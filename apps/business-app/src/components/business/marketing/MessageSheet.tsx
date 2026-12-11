import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import Field from "@sparkr/ui/components/Field";
import { Button, Text } from "@sparkr/ui/components/kit";

// A short message to one person with a few ready-made openers: used to request caption or
// hashtag changes on an influencer's post (in-app messaging). `quote` shows what the message
// is about above the field.

export function MessageSheet({
  visible,
  onClose,
  title,
  subtitle,
  quote,
  presets,
  sendLabel = "Send",
  onSend,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  quote?: string;
  presets?: string[];
  sendLabel?: string;
  onSend: (message: string) => void;
}) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (visible) setMessage("");
  }, [visible]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" disabled={!message.trim()} onPress={() => onSend(message.trim())}>
            <Ionicons name="paper-plane-outline" size={16} color={colors.onPrimary} />
            <Text>{sendLabel}</Text>
          </Button>
        </>
      }
    >
      <View className="pb-2">
        {quote ? (
          <View className="bg-muted rounded-xl p-3 mb-3">
            <Text className="text-sm" numberOfLines={4}>
              {quote}
            </Text>
          </View>
        ) : null}
        <Field label="Message" hint="What should change, and why" value={message} onChangeText={setMessage} multiline autoFocus />
        {presets?.length ? (
          <View className="flex-row flex-wrap gap-2 mt-3">
            {presets.map((p) => (
              <Button key={p} size="sm" variant="secondary" className="h-8 rounded-full px-3" onPress={() => setMessage(p)}>
                <Text className="text-xs">{p.length > 34 ? `${p.slice(0, 32)}…` : p}</Text>
              </Button>
            ))}
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}
