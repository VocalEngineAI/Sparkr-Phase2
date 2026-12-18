import React from "react";
import { Icon } from "../icons";
import { View } from "react-native";
import { colors } from "../../theme";
import { Button, shadows, Text } from "../kit";
import MapFrame from "./MapFrame";
import { openInMaps } from "./maps";

/** A map card pinned on `address`, with the address and (unless `openButton={false}`) an "Open in Maps" button beneath. */
export default function MapPreview({ address, height = 170, openButton = true }: { address: string; height?: number; openButton?: boolean }) {
  return (
    <View className="rounded-card overflow-hidden bg-surface" style={shadows.card}>
      <View style={{ height }} className="bg-muted">
        <MapFrame address={address} />
      </View>
      <View className="flex-row items-center gap-3 p-3">
        <Icon name="location" size={18} color={colors.coral} />
        <Text className="flex-1 text-sm" numberOfLines={2}>
          {address}
        </Text>
        {openButton ? (
          <Button size="sm" variant="secondary" onPress={() => openInMaps(address)} accessibilityLabel={`Open ${address} in Maps`}>
            <Icon name="navigate-outline" size={15} color={colors.primaryDeep} />
            <Text>Open in Maps</Text>
          </Button>
        ) : null}
      </View>
    </View>
  );
}
