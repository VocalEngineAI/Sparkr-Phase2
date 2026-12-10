import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { Button } from "../ui/button";
import { Text } from "../ui/text";
import { BottomSheet } from "./BottomSheet";

// The one way the app explains itself at length: a small grey ⓘ beside a section title (or
// anywhere a control needs it) that opens a sheet of short titled paragraphs. Anything that
// fits in a sentence goes under the control as a `Note` instead; anything about Sparkr itself
// (fees, who pays whom, what Sparkr tracks) is an `InfoBanner` at the top of the screen.

export type HelpItem = { title: string; text: string };

/** "How this section works": the titled paragraphs behind an ⓘ. */
export function HelpSheet({ visible, onClose, title, items }: { visible: boolean; onClose: () => void; title: string; items: HelpItem[] }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title} subtitle="How this section works">
      <View className="pb-3">
        {items.map((h, i) => (
          <View key={h.title} className={`py-3.5${i > 0 ? " border-t border-border" : ""}`}>
            <Text className="font-bold">{h.title}</Text>
            <Text className="text-sm text-textMuted mt-0.5 leading-5">{h.text}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}

/** The ⓘ itself; it owns its sheet. `Section` renders one from its `help` prop. */
export function HelpButton({ title, items }: { title: string; items: HelpItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size="icon" className="w-8 h-8 -mr-1" onPress={() => setOpen(true)} accessibilityLabel={`How ${title.toLowerCase()} works`}>
        <Ionicons name="information-circle-outline" size={22} color={colors.textMuted} />
      </Button>
      <HelpSheet visible={open} onClose={() => setOpen(false)} title={title} items={items} />
    </>
  );
}
