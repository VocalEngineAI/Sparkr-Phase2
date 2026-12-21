import React, { useState } from "react";
import { Badge, Button, EmptyState, ListCard, ListRow, Note, Screen, Section, Text, useHeaderButton } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { SegmentSheet } from "../../../components/business/customers/SegmentSheet";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Saved groups of members, for messaging and offers (Marketing → SMS picks one as the
// audience). Tap a segment to see and edit who's in it; "New" in the header adds one.

export default function SegmentsScreen({ navigation }: CustomersScreenProps<"Segments">) {
  const { segments, segmentMembers, addSegment } = useCustomers();
  const [sheetOpen, setSheetOpen] = useState(false);
  const toast = useToast();

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setSheetOpen(true) });

  return (
    <Screen>
      <Section title="Segments">
      {segments.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No segments yet"
          detail="Birthdays this month, regulars, big spenders…"
          action={
            <Button className="px-5" onPress={() => setSheetOpen(true)}>
              <Text>New segment</Text>
            </Button>
          }
        />
      ) : (
        <ListCard>
          {segments.map((s, i) => {
            const count = segmentMembers[s.id]?.length ?? s.count;
            return (
              <ListRow
                key={s.id}
                icon="people-outline"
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
      </Section>

      <Note>Add members from a segment's page. A message goes to one segment at a time.</Note>

      <SegmentSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSave={(draft) => {
          const created = addSegment(draft.name, draft.description);
          toast.success("Segment created", "Now pick who is in it.");
          navigation.navigate("SegmentDetail", { segmentId: created.id });
        }}
      />
    </Screen>
  );
}
