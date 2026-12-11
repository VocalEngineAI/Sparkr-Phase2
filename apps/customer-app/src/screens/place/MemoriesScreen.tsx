import React, { useLayoutEffect } from "react";
import { Alert } from "react-native";
import { Screen, Section } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { MemoryGrid, useAddMemory } from "../../components/Memories";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// A business's whole Memories wall: every customer photo, newest first. Your own can be removed.

export default function MemoriesScreen() {
  const nav = useAppNavigation();
  const { placeId } = useParams<"Memories">();
  const { memories, placeOf, removeMemory } = useCustomer();
  const toast = useToast();
  const place = placeOf(placeId);
  const list = memories.filter((m) => m.placeId === placeId);
  const add = useAddMemory(placeId);
  useLayoutEffect(() => nav.setOptions({ title: `${place.name} · Memories` }), [nav, place.name]);

  return (
    <Screen>
      <Section title="Memories wall" count={list.length}>
        <MemoryGrid
          memories={list}
          onAdd={add.open}
          onRemove={(m) =>
            Alert.alert("Remove this photo?", "It comes off the wall for everyone.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Remove",
                style: "destructive",
                onPress: () => {
                  removeMemory(m.id);
                  toast.info("Photo removed");
                },
              },
            ])
          }
        />
      </Section>
      {add.sheet}
    </Screen>
  );
}
