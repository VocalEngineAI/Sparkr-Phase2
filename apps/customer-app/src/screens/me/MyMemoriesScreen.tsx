import React from "react";
import { Alert } from "react-native";
import { EmptyState, Screen, Section } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { MemoryGrid } from "../../components/Memories";
import { useCustomer } from "../../context/CustomerContext";

// Every photo the customer has added to a Memories wall, labelled with the business.

export default function MyMemoriesScreen() {
  const { memories, placeOf, removeMemory } = useCustomer();
  const toast = useToast();
  const mine = memories.filter((m) => m.mine);
  return (
    <Screen>
      {mine.length ? (
        <Section title="Your photos" count={mine.length}>
          <MemoryGrid
            memories={mine}
            showPlace={(id) => placeOf(id).name}
            onRemove={(m) =>
              Alert.alert("Remove this photo?", `It comes off ${placeOf(m.placeId).name}'s wall.`, [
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
      ) : (
        <EmptyState icon="images-outline" title="No photos yet" detail="Add a photo on any business's Memories wall after a visit." />
      )}
    </Screen>
  );
}
