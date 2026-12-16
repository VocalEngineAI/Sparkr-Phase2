import React, { useState } from "react";
import { Platform, View } from "react-native";
import type { Memory } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { Button, Icon, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { Photo } from "./Photo";
import { useCustomer } from "../context/CustomerContext";
import { pickPhoto, takePhoto } from "../lib/media";

// The Memories wall (Feature 18): customers' own photos from real visits, three to a row, with
// an "Add yours" tile first. `useAddMemory` is the add flow (camera or library) as a hook so the
// profile and the full wall share it.

export function useAddMemory(placeId: string) {
  const { addMemory, placeOf } = useCustomer();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const add = async (source: "camera" | "library") => {
    const uri = source === "camera" ? await takePhoto({ square: true }) : await pickPhoto({ square: true });
    if (!uri) return;
    addMemory(placeId, uri);
    toast.success("Added to the Memories wall", placeOf(placeId).name);
  };
  const sheet = (
    <PickerSheet
      visible={open}
      onClose={() => setOpen(false)}
      title="Add a memory"
      options={[
        ...(Platform.OS === "web" ? [] : [{ key: "camera" as const, label: "Take a photo", icon: "camera-outline" as const }]),
        { key: "library" as const, label: "Choose from library", icon: "images-outline" as const },
      ]}
      onSelect={(k) => void add(k)}
    />
  );
  return { open: () => setOpen(true), sheet };
}

export function MemoryGrid({
  memories,
  onAdd,
  onRemove,
  showPlace,
  columns = 3,
}: {
  memories: Memory[];
  onAdd?: () => void;
  onRemove?: (m: Memory) => void;
  showPlace?: (placeId: string) => string;
  /** Squares per row: 3 on the full walls, 2 (bigger squares) on a business profile. */
  columns?: 2 | 3;
}) {
  const tiles: (Memory | "add")[] = onAdd ? ["add", ...memories] : memories;
  const big = columns === 2;
  return (
    <View className="flex-row flex-wrap" style={{ marginHorizontal: -4 }}>
      {tiles.map((m) => (
        <View key={m === "add" ? "add" : m.id} style={{ width: big ? "50%" : "33.333%", padding: big ? 6 : 4 }}>
          {m === "add" ? (
            <Button variant="secondary" className={big ? "h-auto flex-col gap-1.5 rounded-[20px]" : "h-auto flex-col gap-1 rounded-2xl"} style={{ aspectRatio: 1 }} onPress={onAdd} accessibilityLabel="Add a memory">
              <Icon name="camera-outline" size={big ? 30 : 24} color={colors.primaryDeep} />
              <Text className={big ? "text-sm" : "text-xs"}>Add yours</Text>
            </Button>
          ) : (
            <View style={{ aspectRatio: 1, borderRadius: big ? 20 : 16, overflow: "hidden" }}>
              <Photo uri={m.uri} fill />
              <View className={big ? "absolute left-0 right-0 bottom-0 px-3 py-2" : "absolute left-0 right-0 bottom-0 px-2 py-1.5"} style={{ backgroundColor: "rgba(22,48,74,0.55)" }}>
                <Text className={big ? "text-xs font-semibold text-white" : "text-[10px] font-semibold text-white"} numberOfLines={1}>
                  {showPlace ? showPlace(m.placeId) : m.mine ? "You" : m.by}
                </Text>
                <Text className={big ? "text-[11px] text-white/75" : "text-[9px] text-white/75"}>{m.date}</Text>
              </View>
              {onRemove && m.mine ? (
                <Button variant="ghost" size="icon" className="absolute top-1 right-1 w-7 h-7 rounded-full bg-text/50 active:bg-text/70" onPress={() => onRemove(m)} accessibilityLabel="Remove photo">
                  <Icon name="close" size={14} color={colors.white} />
                </Button>
              ) : null}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
