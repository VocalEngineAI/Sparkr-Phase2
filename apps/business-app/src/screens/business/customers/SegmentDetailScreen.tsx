import React, { useMemo, useState } from "react";
import { Alert } from "react-native";
import { Avatar, Card, EmptyState, LinkButton, ListCard, ListRow, Screen, Section, Text, tileTone, useHeaderButton } from "../../../components/business/kit";
import { PickerSheet } from "../../../components/business/Picker";
import { SegmentSheet } from "../../../components/business/customers/SegmentSheet";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// One segment: who's in it (View all → the add/remove picker), with Manage in the header to
// rename it, edit its description, or delete it.

export default function SegmentDetailScreen({ route, navigation }: CustomersScreenProps<"SegmentDetail">) {
  const { segments, segmentMembers, customers, updateSegment, deleteSegment, setSegmentMembers } = useCustomers();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const segment = segments.find((s) => s.id === route.params.segmentId);
  useHeaderButton(navigation, segment ? { label: "Manage", icon: "ellipsis-horizontal", onPress: () => setMenuOpen(true) } : null);

  if (!segment) return <EmptyState icon="people-outline" title="Segment not found" />;

  const memberIds = segmentMembers[segment.id] ?? [];
  const members = customers.filter((c) => memberIds.includes(c.id));

  const options = useMemo(
    () => customers.map((c) => ({ key: c.id, label: c.name, description: c.smsOptIn ? "Gets SMS" : "No SMS consent" })),
    [customers]
  );

  const toggleMember = (customerId: string) => {
    const next = memberIds.includes(customerId) ? memberIds.filter((id) => id !== customerId) : [...memberIds, customerId];
    setSegmentMembers(segment.id, next);
  };

  const remove = () => {
    Alert.alert("Delete this segment?", `"${segment.name}" will be removed. This can't be undone.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteSegment(segment.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <Screen overlap>
      <Card>
        <Text className="text-xl font-extrabold text-center">{segment.name}</Text>
        {segment.description ? <Text className="text-sm text-textMuted text-center mt-1">{segment.description}</Text> : null}
      </Card>

      <Section id="members" title="Members" count={members.length} action={<LinkButton label="Add customers" onPress={() => setPickerOpen(true)} />}>
        {members.length === 0 ? (
          <EmptyState icon="person-add-outline" title="No members yet" detail="Tap Add customers to pick who's in this segment." />
        ) : (
          <ListCard>
            {members.map((c, i) => (
              <ListRow
                key={c.id}
                tile={<Avatar name={c.name} size={42} tone={tileTone(i)} />}
                title={c.name}
                subtitle={c.smsOptIn ? "Gets SMS" : "No SMS consent"}
                onPress={() => navigation.navigate("CustomerDetail", { customerId: c.id })}
                last={i === members.length - 1}
              />
            ))}
          </ListCard>
        )}
      </Section>

      <PickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Add customers"
        subtitle={segment.name}
        options={options}
        values={memberIds}
        onToggle={toggleMember}
      />

      <SegmentSheet visible={editOpen} onClose={() => setEditOpen(false)} segment={segment} onSave={(draft) => updateSegment(segment.id, draft)} />

      <PickerSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Manage segment"
        subtitle={segment.name}
        options={[
          { key: "edit", label: "Edit segment", icon: "create-outline" as const },
          { key: "delete", label: "Delete segment", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          setMenuOpen(false);
          if (k === "edit") setEditOpen(true);
          if (k === "delete") remove();
        }}
      />
    </Screen>
  );
}
