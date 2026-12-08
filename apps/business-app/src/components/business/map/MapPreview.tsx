import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { Button, shadows, Text } from "../kit";
import MapFrame from "./MapFrame";
import { openInMaps } from "./maps";

/** A map card pinned on `address`, with the address and an "Open in Maps" button beneath. */
export default function MapPreview({ address, height = 170 }: { address: string; height?: number }) {
  return (
    <View className="rounded-card overflow-hidden bg-surface" style={shadows.card}>
      <View style={{ height }} className="bg-muted">
        <MapFrame address={address} />
      </View>
      <View className="flex-row items-center gap-3 p-3">
        <Ionicons name="location" size={18} color={colors.coral} />
        <Text className="flex-1 text-sm" numberOfLines={2}>
          {address}
        </Text>
        <Button size="sm" variant="secondary" onPress={() => openInMaps(address)} accessibilityLabel={`Open ${address} in Maps`}>
          <Ionicons name="navigate-outline" size={15} color={colors.primaryDeep} />
          <Text>Open in Maps</Text>
        </Button>
      </View>
    </View>
  );
}
