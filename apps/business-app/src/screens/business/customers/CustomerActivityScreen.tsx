import React, { useState } from "react";
import { mockBusiness, mockCustomerActivity, mockCustomers, type CustomerActivity } from "@sparkr/shared";
import { Chips, EmptyState, ListCard, ListRow, Screen, Text, useHeaderButton, type IconName, type Tone } from "../../../components/business/kit";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { downloadCsv, toCsv } from "../../../lib/exportFile";
import { downloadReportPdf } from "../../../lib/report";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Membership activity across all members: visits, coins earned, redemptions, joins.
// "Export" (top right) downloads what the filter shows: All exports the whole history,
// Visits only the visits, and so on. CSV for a spreadsheet, or a PDF to print or send.

type Filter = "all" | CustomerActivity["kind"];

const KIND: Record<CustomerActivity["kind"], { label: string; icon: IconName; tone: Tone }> = {
  visit: { label: "Visit", icon: "location-outline", tone: "neutral" },
  coins_earned: { label: "Coins earned", icon: "add-circle-outline", tone: "success" },
  redeemed: { label: "Coins redeemed", icon: "remove-circle-outline", tone: "neutral" },
  joined: { label: "Joined", icon: "person-add-outline", tone: "accent" },
  voucher: { label: "Voucher", icon: "gift-outline", tone: "neutral" },
};

const FILTERS: readonly (readonly [Filter, string])[] = [
  ["all", "All"],
  ["visit", "Visits"],
  ["coins_earned", "Coins earned"],
  ["redeemed", "Redemptions"],
  ["voucher", "Vouchers"],
  ["joined", "New members"],
];

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export default function CustomerActivityScreen({ navigation }: CustomersScreenProps<"CustomerActivity">) {
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [exportOpen, setExportOpen] = useState(false);
  const items = mockCustomerActivity.filter((a) => filter === "all" || a.kind === filter);
  const filterLabel = FILTERS.find(([k]) => k === filter)![1];
  const scope = filter === "all" ? "All activity" : filterLabel;

  useHeaderButton(navigation, { label: "Export", icon: "download-outline", onPress: () => setExportOpen(true) });

  const exportAs = async (format: "csv" | "pdf") => {
    if (!items.length) {
      toast.info("Nothing to export", `There's no ${filterLabel.toLowerCase()} activity yet.`);
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (format === "csv") {
        const rows = items.map((a) => {
          const c = mockCustomers.find((x) => x.name === a.customer);
          return [a.time, a.customer, c?.phone ?? "", c?.email ?? "", KIND[a.kind].label, a.detail];
        });
        await downloadCsv(
          `${slug(mockBusiness.name)}_${slug(scope)}_${today}.csv`,
          toCsv(["When", "Customer", "Phone", "Email", "Activity", "Details"], rows),
          `Customer activity · ${scope}`
        );
      } else {
        const kinds = filter === "all" ? (Object.keys(KIND) as CustomerActivity["kind"][]) : [filter];
        await downloadReportPdf({
          business: mockBusiness.name,
          title: `Customer activity · ${scope}`,
          period: `${items.length} ${items.length === 1 ? "entry" : "entries"}`,
          sections: kinds
            .map((k) => ({
              title: KIND[k].label,
              rows: items.filter((a) => a.kind === k).map((a) => [`${a.customer} · ${a.detail}`, a.time] as [string, string]),
            }))
            .filter((s) => s.rows.length),
        });
      }
    } catch {
      toast.error("Couldn't export", "Try again in a moment.");
    }
  };

  return (
    <Screen>
      <Chips options={FILTERS} value={filter} onChange={setFilter} />

      {items.length === 0 ? (
        <EmptyState icon="pulse-outline" title="No activity" />
      ) : (
        <ListCard>
          {items.map((a, i) => {
            const k = KIND[a.kind];
            const customer = mockCustomers.find((c) => c.name === a.customer);
            return (
              <ListRow
                key={a.id}
                icon={k.icon}
                iconTone={k.tone}
                title={a.customer}
                subtitle={a.detail}
                right={<Text className="text-xs text-textMuted">{a.time}</Text>}
                onPress={customer ? () => navigation.navigate("CustomerDetail", { customerId: customer.id }) : undefined}
                last={i === items.length - 1}
              />
            );
          })}
        </ListCard>
      )}

      <PickerSheet
        visible={exportOpen}
        onClose={() => setExportOpen(false)}
        title={`Export ${scope.toLowerCase()}`}
        subtitle={`${items.length} ${items.length === 1 ? "entry" : "entries"}${filter === "all" ? ", the full history" : ` · change the filter to export something else`}.`}
        options={[
          { key: "csv", label: "Spreadsheet (CSV)", description: "Opens in Excel, Numbers or Google Sheets.", icon: "grid-outline" },
          { key: "pdf", label: "PDF report", description: "Ready to print, email or keep on file.", icon: "document-text-outline", tone: "accent" },
        ]}
        onSelect={(k) => {
          setExportOpen(false);
          // Let the sheet close before the system share sheet opens.
          setTimeout(() => exportAs(k as "csv" | "pdf"), 250);
        }}
      />
    </Screen>
  );
}
