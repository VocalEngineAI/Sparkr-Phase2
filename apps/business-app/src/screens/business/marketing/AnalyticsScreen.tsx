import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { mockAnalyticsKpis, mockBusiness, mockInfluencerPerformance, mockOfferPerformance, type OfferPerformance } from "@sparkr/shared";
import {
  Avatar,
  BarChart,
  Button,
  ListCard,
  ListRow,
  money,
  Screen,
  Section,
  StatGrid,
  Text,
  EmptyState,
  useHeaderButton,
  type IconName,
  type Tone,
} from "@sparkr/ui/components/kit";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";
import { downloadReportPdf, shareReportText, type Report } from "../../../lib/report";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";
import { Icon } from "@sparkr/ui/components/icons";

// Feature 2: influencer ROI (unique codes → visits, redemptions, members), offer and deal
// results in one dashboard, plus downloadable reports. The Revenue / Redemptions switch is
// pinned at the top, then a period with its total, a three-colour bar chart with its legend
// carrying each source's figure, then the detail lists.

type Metric = "revenue" | "redemptions";
type Period = "7d" | "30d" | "90d";

// The tone colours the glyph in the offers list to match the chart's series: colour that means something.
const KIND: Record<OfferPerformance["kind"], { label: string; tone: Tone; icon: IconName }> = {
  deal: { label: "Deals", tone: "primary", icon: "pricetag-outline" },
  voucher: { label: "Vouchers", tone: "accent", icon: "gift-outline" },
  influencer_offer: { label: "Influencer offers", tone: "warning", icon: "megaphone-outline" },
};
const KINDS: OfferPerformance["kind"][] = ["deal", "voucher", "influencer_offer"];
const SERIES = [colors.teal, colors.gold, colors.coral];

// Spread each kind's total over the period with a fixed weekly rhythm (busier towards the
// weekend), so the chart is stable across renders. Real daily data replaces this later.
const RHYTHM = [0.1, 0.09, 0.11, 0.13, 0.17, 0.22, 0.18];

function series(metric: Metric, period: Period) {
  const days = period === "7d" ? 7 : period === "30d" ? 6 : 12; // 7 days, 6 weeks or 12 weeks
  const totals = KINDS.map((k) => mockOfferPerformance.filter((o) => o.kind === k).reduce((n, o) => n + o[metric], 0));
  const scale = period === "7d" ? 0.25 : period === "30d" ? 1 : 2.6;
  const data = Array.from({ length: days }, (_, i) => totals.map((t, j) => Math.round(t * scale * RHYTHM[(i + j) % 7] * (period === "7d" ? 1 : 7 / days))));
  const today = new Date();
  const labels = Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    if (period === "7d") d.setDate(today.getDate() - (days - 1 - i));
    else d.setDate(today.getDate() - (days - 1 - i) * 7);
    return period === "7d" ? String(d.getDate()) : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }).replace(" ", "\n");
  });
  return { data, labels, totals };
}

export default function AnalyticsScreen({ navigation }: MarketingScreenProps<"Analytics">) {
  const [metric, setMetric] = useState<Metric>("revenue");
  const [reportOpen, setReportOpen] = useState(false);
  useHeaderButton(navigation, { label: "Report", icon: "document-text-outline", onPress: () => setReportOpen(true) });
  const [period, setPeriod] = useState<Period>("30d");
  const [periodOpen, setPeriodOpen] = useState(false);
  const { data, labels, totals } = useMemo(() => series(metric, period), [metric, period]);
  const total = totals.reduce((a, b) => a + b, 0);
  const fmt = (n: number) => (metric === "revenue" ? money(n) : n.toLocaleString("en-US"));
  const periodLabel = period === "7d" ? "Last 7 days" : period === "30d" ? "Last 30 days" : "Last 90 days";
  const toast = useToast();
  const [exporting, setExporting] = useState(false);

  // The same numbers the screen shows, as a report (slide 42: downloadable / shareable).
  const report = (): Report => ({
    business: mockBusiness.name,
    title: "Analytics & ROI",
    period: periodLabel,
    sections: [
      {
        title: metric === "revenue" ? "Revenue by source" : "Redemptions by source",
        rows: [...KINDS.map((k, i) => [KIND[k].label, fmt(totals[i])] as [string, string]), ["Total", fmt(total)]],
      },
      { title: "Key numbers", rows: mockAnalyticsKpis.map((k) => [k.label, `${k.value} (${k.changePct >= 0 ? "+" : ""}${k.changePct}%)`]) },
      { title: "Offers, deals & vouchers", rows: mockOfferPerformance.map((o) => [o.title, `${o.redemptions} redemptions · ${money(o.revenue)}`]) },
      {
        title: "Influencer results (by unique code)",
        rows: mockInfluencerPerformance.map((p) => [p.handle, `${p.visits} visits · ${p.redemptions} redemptions · ${p.newMembers} new members · ${money(p.offerSales)}`]),
      },
    ],
  });

  const exportPdf = async () => {
    setExporting(true);
    try {
      await downloadReportPdf(report());
    } catch {
      toast.error("Couldn't create the PDF", "Try again in a moment.");
    } finally {
      setExporting(false);
    }
  };

  const share = async () => {
    try {
      await shareReportText(report());
    } catch {
      toast.error("Couldn't open sharing");
    }
  };

  return (
    <Screen
      jumpLinks={[{ key: "offers", label: "Offers", icon: "pricetags-outline" }, { key: "numbers", label: "Key numbers", icon: "stats-chart-outline" }, { key: "influencers", label: "Influencers", icon: "megaphone-outline" }]}
      bandContent={
        // The metric switch changes the whole page, so it's pinned in the band, edge to edge.
        <SlidingTabs
          bleed
          options={[
            ["revenue", "Revenue"],
            ["redemptions", "Redemptions"],
          ]}
          value={metric}
          onChange={setMetric}
        />
      }
    >
        <View>
          <View className="flex-row items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 -ml-2 gap-1"
              onPress={() => setPeriodOpen(true)}
              accessibilityLabel={`Period: ${periodLabel}. Tap to change.`}
            >
              <Text className="text-sm font-semibold">{periodLabel}</Text>
              <Icon name="chevron-down" size={14} color={colors.textMuted} />
            </Button>
            <Text className="text-lg font-extrabold">{fmt(total)}</Text>
          </View>
          <View className="mt-4">
            <BarChart data={data} labels={labels} series={SERIES} highlight={data.length - 1} />
          </View>
          {/* The legend carries each source's figure, in place of a row of coloured tiles. */}
          <View className="flex-row mt-4">
            {KINDS.map((k, i) => (
              <View key={k} className="flex-1 items-center">
                <View className="flex-row items-center gap-1.5">
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: SERIES[i] }} />
                  <Text className="text-[11px] text-textMuted" numberOfLines={1}>
                    {KIND[k].label}
                  </Text>
                </View>
                <Text className="text-[15px] font-bold mt-0.5">{fmt(totals[i])}</Text>
              </View>
            ))}
          </View>
        </View>

        <Section id="offers" title="Deals, vouchers & influencer offers">
          {mockOfferPerformance.length === 0 ? (
            <EmptyState icon="pricetags-outline" title="Nothing to show yet" detail="Results appear once a deal, voucher or influencer offer has been used." />
          ) : (
          <ListCard>
            {mockOfferPerformance.map((o, i) => (
              <ListRow
                key={o.id}
                icon={KIND[o.kind].icon}
                iconTone={KIND[o.kind].tone}
                title={o.title}
                subtitle={`${KIND[o.kind].label} · ${o.redemptions} redemptions`}
                right={<Text className="font-bold">{money(o.revenue)}</Text>}
                chevron={false}
                last={i === mockOfferPerformance.length - 1}
              />
            ))}
          </ListCard>
          )}
        </Section>

        <Section id="numbers" title="Key numbers" subtitle={periodLabel}>
          <StatGrid items={mockAnalyticsKpis.map((k) => ({ label: k.label, value: k.value, changePct: k.changePct }))} />
        </Section>

        <Section id="influencers" title="Influencer results" subtitle="by unique code">
          {mockInfluencerPerformance.length === 0 ? (
            <EmptyState icon="megaphone-outline" title="No influencer results yet" detail="Each hired influencer's visits and redemptions show here, by their unique code." />
          ) : (
          <ListCard>
            {mockInfluencerPerformance.map((p, i) => (
              <ListRow
                key={p.id}
                tile={<Avatar name={p.handle.replace(/^@/, "")} size={42} />}
                title={p.handle}
                subtitle={`${p.code} · ${p.visits} visits · ${p.redemptions} redemptions · ${p.newMembers} new members`}
                right={<Text className="font-bold text-green">+{money(p.offerSales)}</Text>}
                chevron={false}
                last={i === mockInfluencerPerformance.length - 1}
              />
            ))}
          </ListCard>
          )}
        </Section>

      {/* Report (header button): the same numbers as a PDF to keep, or as text to share. */}
      <PickerSheet
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report"
        subtitle={periodLabel}
        options={[
          { key: "pdf", label: exporting ? "Preparing PDF…" : "Download PDF", icon: "document-text-outline" as const, tone: "accent" as const },
          { key: "share", label: "Share as text", icon: "share-outline" as const },
        ]}
        onSelect={(k) => {
          setReportOpen(false);
          // Let the sheet close before the system share sheet opens.
          setTimeout(() => (k === "pdf" ? exportPdf() : share()), 250);
        }}
      />

      <PickerSheet
        visible={periodOpen}
        onClose={() => setPeriodOpen(false)}
        title="Period"
        options={[
          { key: "7d", label: "Last 7 days" },
          { key: "30d", label: "Last 30 days" },
          { key: "90d", label: "Last 90 days" },
        ]}
        value={period}
        onSelect={setPeriod}
      />
    </Screen>
  );
}
