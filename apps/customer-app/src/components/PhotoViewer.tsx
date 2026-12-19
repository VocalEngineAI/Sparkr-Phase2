import React from "react";
import { Image, Modal, Pressable, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@sparkr/ui";
import { Button, Icon, Text } from "@sparkr/ui/components/kit";

// A photo opened big, on its own: the picture as large as the screen allows over a near-black
// backdrop, a caption under it (where and when), ✕ to close and, for the customer's own photo,
// a Remove button. Tapping the backdrop closes it too.

export function PhotoViewer({
  uri,
  caption,
  detail,
  onClose,
  onRemove,
}: {
  /** The photo to show; nothing is shown while undefined. */
  uri?: string;
  caption?: string;
  detail?: string;
  onClose: () => void;
  /** Shown as a Remove button when set. */
  onRemove?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const open = !!uri;
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {open ? <StatusBar style="light" /> : null}
      <View style={{ flex: 1, backgroundColor: "rgba(10,16,24,0.96)" }}>
        {/* The backdrop is the one raw Pressable: a scrim that closes the viewer. */}
        <Pressable style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }} onPress={onClose} accessibilityLabel="Close" />

        <View style={{ position: "absolute", top: insets.top + 8, right: 12 }}>
          <Button variant="ghost" size="icon" className="w-11 h-11 rounded-full bg-white/15 active:bg-white/25" onPress={onClose} accessibilityLabel="Close">
            <Icon name="close" size={22} color={colors.white} />
          </Button>
        </View>

        <View pointerEvents="box-none" style={{ flex: 1, justifyContent: "center", paddingTop: insets.top + 64, paddingBottom: insets.bottom + 96 }}>
          <Image source={{ uri }} resizeMode="contain" style={{ width, height: Math.min(width, height - insets.top - insets.bottom - 160) }} accessibilityLabel={caption} />
        </View>

        <View pointerEvents="box-none" style={{ position: "absolute", left: 20, right: 20, bottom: insets.bottom + 20 }} className="flex-row items-end">
          <View className="flex-1 mr-3">
            {caption ? (
              <Text className="text-base font-bold text-white" numberOfLines={1}>
                {caption}
              </Text>
            ) : null}
            {detail ? <Text className="text-sm text-white/70 mt-0.5">{detail}</Text> : null}
          </View>
          {onRemove ? (
            <Button variant="ghost" size="sm" className="rounded-full bg-white/15 active:bg-white/25 px-4" onPress={onRemove} accessibilityLabel="Remove photo">
              <Icon name="trash-outline" size={16} color={colors.white} />
              <Text className="text-white font-semibold">Remove</Text>
            </Button>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
