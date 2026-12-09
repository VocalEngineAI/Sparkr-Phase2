import React, { useState } from "react";
import { View } from "react-native";
import { Badge, EmptyState, IconCircle, ListCard, ListRow, Screen, Text, useHeaderButton } from "../../../components/business/kit";
import { SegmentSheet } from "../../../components/business/customers/SegmentSheet";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Saved groups of members, for messaging and offers (Marketing → SMS picks one as the
// audience). Tap a segment to see and edit who's in it; "New" in the header adds one.

export default function SegmentsScreen({ navigation }: CustomersScreenProps<"Segments">) {
  const { segments, segmentMembers, addSegment } = useCustomers();
  const [sheetOpen, setSheetOpen] = useState(false);

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setSheetOpen(true) });

  return (
    <Screen>
      {segments.length === 0 ? (
        <EmptyState icon="people-outline" title="No segments yet" detail="Tap New to create your first one." />
      ) : (
        <ListCard>
          {segments.map((s, i) => {
            const count = segmentMembers[s.id]?.length ?? s.count;
            return (
              <ListRow
                key={s.id}
                tile={<IconCircle icon="people-outline" tone="primary" size={44} />}
                title={s.name}
                subtitle={s.description}
                right={<Badge label={count.toLocaleString("en-US")} tone="neutral" />}
                onPress={() => navigation.navigate("SegmentDetail", { segmentId: s.id })}
                last={i === segments.length - 1}
              />
            );
          })}
        </ListCard>
      )}

      <Text className="text-xs text-textMuted">A segment's member count updates once you've picked who's in it from its page.</Text>

      <SegmentSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSave={(draft) => {
          const created = addSegment(draft.name, draft.description);
          navigation.navigate("SegmentDetail", { segmentId: created.id });
        }}
      />
    </Screen>
  );
}
