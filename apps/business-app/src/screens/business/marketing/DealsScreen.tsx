import React, { useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { mockDeals, type Deal, type DealKind, type DealStatus } from "@sparkr/shared";
import { Button, EmptyState, InfoBanner, money, Screen, Segmented, StatGrid, Text, useHeaderButton, type IconName } from "../../../components/business/kit";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { AnalyticsSheet } from "../../../components/business/deals/AnalyticsSheet";
import { DealTicket } from "../../../components/business/deals/DealTicket";
import { DealEditorSheet, DealTypeSheet } from "../../../components/business/deals/NewDealFlow";
import { dailySeries, sumSeries, type MetricKey } from "../../../components/business/deals/common";
import { dealStatus, useNow } from "../../../lib/dealTime";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";
import { useWallet } from "../../../context/WalletContext";

// Feature 7: happy hours, flash deals, secret menus and limited-time offers. Repeat daily or
// run for set dates, set min spend / redemption limits / expiry, switch on or off. Free to
// post; shown live on the profile, discovery and the map.
//
// Laid out like Member Promotions: the numbers on top, Live / Scheduled / Ended tabs with
// counts, one coloured ticket card per deal with its switch, New in the header → type picker →
// editor sheet. Tapping a card opens its menu: edit, quick stats, sponsor a top spot, delete.
// Screen state on sample data: statuses and countdowns derive from each deal's timing.

const SPONSOR_PRICES = [
  { days: 1, price: 5 },
  { days: 3, price: 12 },
  { days: 7, price: 25 },
];

const EMPTY: Record<DealStatus, { icon: IconName; title: string; detail: string }> = {
  live: { icon: "pricetags-outline", title: "No live deals yet", detail: "Create an offer and it shows on your profile, in discovery and on the map." },
  scheduled: { icon: "calendar-outline", title: "Nothing scheduled", detail: "Plan a deal for a future date and it waits here until it starts." },
  ended: { icon: "checkmark-done-outline", title: "No ended deals", detail: "Deals move here once their end date passes." },
};

export default function DealsScreen({ navigation }: MarketingScreenProps<"Deals">) {
  const [deals, setDeals] = useState<Deal[]>(mockDeals);
  const [tab, setTab] = useState<DealStatus>("live");
  const [typeOpen, setTypeOpen] = useState(false);
  const [editor, setEditor] = useState<{ open: boolean; kind: DealKind; initial?: Deal }>({ open: false, kind: "happy_hour" });
  const [menuFor, setMenuFor] = useState<Deal | null>(null);
  const [analytics, setAnalytics] = useState<{ open: boolean; dealId: string | null; metric: MetricKey }>({ open: false, dealId: null, metric: "views" });
  const [sponsoring, setSponsoring] = useState<Deal | null>(null);

  const toast = useToast();
  const { balance, spend } = useWallet();
  const now = useNow(30_000); // statuses re-derive as deals start and end

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setTypeOpen(true) });

  const statusOf = useMemo(() => new Map(deals.map((d) => [d.id, dealStatus(d, now)])), [deals, now]);
  const counts: Record<DealStatus, number> = { live: 0, scheduled: 0, ended: 0 };
  for (const d of deals) counts[statusOf.get(d.id) ?? d.status]++;
  const shown = deals.filter((d) => statusOf.get(d.id) === tab);

  const month = dailySeries(deals, 30);
  const views = sumSeries(month, "views");
  const redemptions = sumSeries(month, "redemptions");
  const revenue = sumSeries(month, "revenue");

  const toggle = (d: Deal, on: boolean) => {
    const apply = () => setDeals((list) => list.map((x) => (x.id === d.id ? { ...x, active: on } : x)));
    if (on) {
      apply();
      toast.success(`${d.title} is on`, "Customers see it on your profile, in discovery and on the map.");
      return;
    }
    Alert.alert(`Switch off ${d.title}?`, "The deal is hidden until you switch it back on. Its schedule and stats are kept.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Switch off",
        style: "destructive",
        onPress: () => {
          apply();
          toast.info(`${d.title} switched off`);
        },
      },
    ]);
  };

  const save = (saved: Deal) => {
    const editing = !!editor.initial;
    setDeals((list) => (editing ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list]));
    setEditor((e) => ({ ...e, open: false }));
    setTab(dealStatus(saved, now));
    toast.success(editing ? "Deal updated" : saved.active ? "Deal published" : "Deal saved, switched off", editing || !saved.active ? undefined : "It's live on your profile, in discovery and on the map.");
  };

  const remove = (d: Deal) =>
    Alert.alert(`Delete ${d.title}?`, "Customers stop seeing it straight away. This can't be undone.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setDeals((list) => list.filter((x) => x.id !== d.id));
          toast.info("Deal deleted", `"${d.title}" is no longer shown.`);
        },
      },
    ]);

  // Sponsored top spots (slide 46): rotate among paying businesses for 1, 3 or 7 days, paid
  // from the wallet. Same prices as sponsored posts.
  const sponsor = (days: number) => {
    const d = sponsoring;
    setSponsoring(null);
    if (!d) return;
    const price = SPONSOR_PRICES.find((p) => p.days === days)?.price ?? 0;
    const span = `${days} ${days === 1 ? "day" : "days"}`;
    // Paid from the wallet (slide 46), confirmed like an SMS bundle; a short balance sends them to top up instead.
    if (price > balance) {
      toast.error("Top up your wallet", `Sponsoring for ${span} costs ${money(price)}. Your balance is ${money(balance)}.`);
      return;
    }
    Alert.alert(`Sponsor ${d.title} for ${span}?`, `${money(price)} is paid from your business wallet. The deal rotates into the top spots right away.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: `Pay ${money(price)}`,
        onPress: () => {
          if (!spend(price, `Sponsored deal · ${d.title}`)) return;
          setDeals((list) => list.map((x) => (x.id === d.id ? { ...x, sponsoredDaysLeft: days } : x)));
          toast.success(`${d.title} sponsored for ${span}`, `${money(price)} paid from your wallet. It rotates into the top spots now.`);
        },
      },
    ]);
  };

  return (
    <Screen>
      <StatGrid
        items={[
          { label: "Live now", value: String(counts.live), tone: "success" },
          { label: "Views", value: views.toLocaleString("en-US"), hint: "Last 30 days" },
          { label: "Redeemed", value: redemptions.toLocaleString("en-US"), hint: "Last 30 days" },
          { label: "Sales with deals", value: money(revenue), hint: "Last 30 days" },
        ]}
      />

      <Segmented
        options={[
          ["live", `Live (${counts.live})`],
          ["scheduled", `Scheduled (${counts.scheduled})`],
          ["ended", `Ended (${counts.ended})`],
        ]}
        value={tab}
        onChange={setTab}
      />

      {shown.length === 0 ? (
        <EmptyState
          icon={EMPTY[tab].icon}
          title={EMPTY[tab].title}
          detail={EMPTY[tab].detail}
          action={
            tab === "ended" ? undefined : (
              <Button className="px-5" onPress={() => setTypeOpen(true)}>
                <Text>New deal</Text>
              </Button>
            )
          }
        />
      ) : (
        <View className="gap-4">
          {shown.map((d) => (
            <DealTicket key={d.id} deal={d} onPress={() => setMenuFor(d)} onToggle={(on) => toggle(d, on)} />
          ))}
        </View>
      )}

      <InfoBanner icon="pricetag-outline" text="Posting deals is free. Sponsor one from its card for a top spot in discovery for 1, 3 or 7 days." />

      {/* One deal's menu */}
      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.title ?? "Deal"}
        subtitle={menuFor?.schedule}
        options={[
          { key: "edit", label: "Edit", icon: "create-outline" as const },
          { key: "stats", label: "Quick stats", icon: "stats-chart-outline" as const },
          ...(menuFor && statusOf.get(menuFor.id) === "live" && !menuFor.sponsoredDaysLeft ? [{ key: "sponsor", label: "Sponsor a top spot", icon: "rocket-outline" as const, tone: "accent" as const }] : []),
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const d = menuFor;
          setMenuFor(null);
          if (!d) return;
          // Let the menu close before the next sheet opens.
          setTimeout(() => {
            if (k === "edit") setEditor({ open: true, kind: d.kind, initial: d });
            if (k === "stats") setAnalytics({ open: true, dealId: d.id, metric: "views" });
            if (k === "sponsor") setSponsoring(d);
            if (k === "delete") remove(d);
          }, 250);
        }}
      />

      <DealTypeSheet
        visible={typeOpen}
        onClose={() => setTypeOpen(false)}
        onPick={(kind) => {
          setTypeOpen(false);
          // Let the picker close before the editor opens.
          setTimeout(() => setEditor({ open: true, kind, initial: undefined }), 250);
        }}
      />
      <DealEditorSheet visible={editor.open} kind={editor.kind} initial={editor.initial} onClose={() => setEditor((e) => ({ ...e, open: false }))} onSave={save} />
      <PickerSheet
        visible={!!sponsoring}
        onClose={() => setSponsoring(null)}
        title="Sponsor a top spot"
        subtitle="Rotate into the top spots of discovery. Paid from your wallet."
        options={SPONSOR_PRICES.map((p) => ({ key: String(p.days), label: `${p.days} ${p.days === 1 ? "day" : "days"} · ${money(p.price)}`, icon: "rocket-outline" as const, tone: "accent" as const }))}
        onSelect={(k) => sponsor(Number(k))}
      />
      <AnalyticsSheet
        visible={analytics.open}
        onClose={() => setAnalytics((a) => ({ ...a, open: false }))}
        deals={deals}
        focusDealId={analytics.dealId}
        initialMetric={analytics.metric}
      />
    </Screen>
  );
}
