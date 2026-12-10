import React, { useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { Avatar, Button, EmptyState, LinkButton, ListCard, ListRow, Screen, Section, Text, tileTone, useHeaderButton } from "../../../components/business/kit";
import { useToast } from "../../../components/business/Toast";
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
  const toast = useToast();

  const segment = segments.find((s) => s.id === route.params.segmentId);
  useHeaderButton(navigation, segment ? { label: "Manage", icon: "ellipsis-horizontal", onPress: () => setMenuOpen(true) } : null);

  // Hooks stay above the early return.
  const options = useMemo(() => customers.map((c) => ({ key: c.id, label: c.name })), [customers]);

  if (!segment) return <EmptyState icon="people-outline" title="Segment not found" />;

  const memberIds = segmentMembers[segment.id] ?? [];
  const members = customers.filter((c) => memberIds.includes(c.id));

  const toggleMember = (customerId: string) => {
    const next = memberIds.includes(customerId) ? memberIds.filter((id) => id !== customerId) : [...memberIds, customerId];
    setSegmentMembers(segment.id, next);
  };

  const remove = () => {
    Alert.alert("Delete this segment?", `"${segment.name}" will be removed. This can't be undone.`, [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteSegment(segment.id);
          toast.info("Segment deleted", `"${segment.name}" is gone.`);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <Screen>
      {/* The segment itself, flat on the page like the member header. */}
      <View className="items-center">
        <Text className="text-2xl font-extrabold text-center">{segment.name}</Text>
        {segment.description ? <Text className="text-sm text-textMuted text-center mt-1">{segment.description}</Text> : null}
      </View>

      <Section title="Members" count={members.length} action={members.length ? <LinkButton label="Add members" onPress={() => setPickerOpen(true)} /> : undefined}>
        {members.length === 0 ? (
          <EmptyState
            icon="person-add-outline"
            title="No members yet"
            detail="Pick who is in this segment."
            action={
              <Button className="px-5" onPress={() => setPickerOpen(true)}>
                <Text>Add members</Text>
              </Button>
            }
          />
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
        title="Add members"
        subtitle={segment.name}
        options={options}
        values={memberIds}
        onToggle={toggleMember}
      />

      <SegmentSheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        segment={segment}
        onSave={(draft) => {
          updateSegment(segment.id, draft);
          toast.success("Segment updated");
        }}
      />

      <PickerSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Manage segment"
        subtitle={segment.name}
        options={[
          { key: "edit", label: "Edit", icon: "create-outline" as const },
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          setMenuOpen(false);
          setTimeout(() => (k === "edit" ? setEditOpen(true) : remove()), 250);
        }}
      />
    </Screen>
  );
}
