import React, { useMemo, useState } from "react";
import { Alert, View } from "react-native";
import { mockBusiness, type MemberPromotion, type MemberPromotionKind } from "@sparkr/shared";
import { useCustomers } from "../../../context/CustomersContext";
import { Button, EmptyState, InfoBanner, money, Screen, Segmented, StatGrid, Text, useHeaderButton, type IconName } from "../../../components/business/kit";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { KIND, KINDS, promoStatus, type PromoStatus } from "../../../components/business/promotions/common";
import { PromoCard } from "../../../components/business/promotions/PromoCard";
import { PromoEditorSheet } from "../../../components/business/promotions/PromoEditorSheet";
import { useMemberPromotions } from "../../../context/MemberPromotionsContext";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Feature 13: member offers — daily, weekly, time-specific, holiday and birthday. Every member
// sees the same offers on their card in the app (no customer tiers) and uses them in store by
// showing the card. Laid out like Vouchers (numbers on top, coloured ticket cards, New in the
// header → editor sheet) and Happy Hours (Live / Upcoming / Off tabs with counts, an on/off
// switch per card, a type picker before the editor). Tapping a card opens its Edit / Delete
// menu, as on Deals. The offers live in MemberPromotionsContext so the Marketing hub can count
// what's live; the member count comes from the Customers store.

type Tab = "live" | "upcoming" | "off";
const TAB_OF: Record<PromoStatus, Tab> = { live: "live", upcoming: "upcoming", paused: "off", ended: "off" };

const EMPTY: Record<Tab, { icon: IconName; title: string; detail: string }> = {
  live: { icon: "pricetags-outline", title: "No offers running", detail: "Create one and every member sees it on their card." },
  upcoming: { icon: "calendar-outline", title: "Nothing coming up", detail: "Plan a holiday offer and it waits here until its date." },
  off: { icon: "pause-circle-outline", title: "Nothing switched off", detail: "Offers you pause or that have ended show up here." },
};

// A Marketing stack screen; the offers come from MemberPromotionsContext (the hub counts them).
export default function MemberPromotionsScreen({
  navigation,
}: MarketingScreenProps<"MemberPromotions">) {
  const toast = useToast();
  const { promos, setPromos } = useMemberPromotions();
  const [tab, setTab] = useState<Tab>("live");
  const [typeOpen, setTypeOpen] = useState(false);
  const [editor, setEditor] = useState<{ open: boolean; kind: MemberPromotionKind; initial?: MemberPromotion }>({ open: false, kind: "weekly" });
  const [menuFor, setMenuFor] = useState<MemberPromotion | null>(null);
  const { memberCount } = useCustomers();

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setTypeOpen(true) });

  const statusOf = useMemo(() => new Map(promos.map((p) => [p.id, promoStatus(p)])), [promos]);
  const counts: Record<Tab, number> = { live: 0, upcoming: 0, off: 0 };
  for (const p of promos) counts[TAB_OF[statusOf.get(p.id)!]]++;
  const shown = promos.filter((p) => TAB_OF[statusOf.get(p.id)!] === tab);

  const used = promos.reduce((n, p) => n + p.redemptions, 0);
  const sales = promos.reduce((n, p) => n + p.revenue, 0);

  const toggle = (p: MemberPromotion, on: boolean) => {
    const apply = () => setPromos((list) => list.map((x) => (x.id === p.id ? { ...x, active: on } : x)));
    if (on) {
      apply();
      toast.success(`${p.title} is on`, p.notify ? "Members get a notification when it starts." : "Members see it on their card.");
      return;
    }
    Alert.alert(`Switch off ${p.title}?`, "Members stop seeing it until you switch it back on. Its numbers are kept.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Switch off",
        style: "destructive",
        onPress: () => {
          apply();
          toast.info(`${p.title} switched off`);
        },
      },
    ]);
  };

  const save = (saved: MemberPromotion) => {
    const editing = !!editor.initial;
    setPromos((list) => (editing ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list]));
    setEditor((e) => ({ ...e, open: false }));
    setTab(TAB_OF[promoStatus(saved)]);
    toast.success(
      editing ? "Offer updated" : "Offer published",
      editing ? undefined : saved.notify ? "Every member sees it, and gets a notification when it starts." : "Every member sees it on their card."
    );
  };

  const remove = (p: MemberPromotion) =>
    Alert.alert(`Delete ${p.title}?`, "Members stop seeing it straight away. This can't be undone.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setPromos((list) => list.filter((x) => x.id !== p.id));
          toast.info("Offer deleted", `"${p.title}" is no longer shown to members.`);
        },
      },
    ]);

  return (
    <Screen>
      <StatGrid
        items={[
          { label: "Running now", value: String(counts.live), tone: "success" },
          { label: "Members who see them", value: memberCount.toLocaleString("en-US"), hint: "All members" },
          { label: "Times used", value: used.toLocaleString("en-US"), hint: "Last 30 days" },
          { label: "Sales with offers", value: money(sales), hint: "Last 30 days" },
        ]}
      />

      <Segmented
        options={[
          ["live", `Live (${counts.live})`],
          ["upcoming", `Upcoming (${counts.upcoming})`],
          ["off", `Off (${counts.off})`],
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
            tab === "off" ? undefined : (
              <Button className="px-5" onPress={() => setTypeOpen(true)}>
                <Text>New offer</Text>
              </Button>
            )
          }
        />
      ) : (
        <View className="gap-4">
          {shown.map((p) => (
            <PromoCard key={p.id} promo={p} onPress={() => setMenuFor(p)} onToggle={(on) => toggle(p, on)} />
          ))}
        </View>
      )}

      <InfoBanner
        icon="card-outline"
        text={`Members see these on their ${mockBusiness.name} card in the Sparkr app and use them in store by showing the card's QR. Creating offers is free.`}
      />

      {/* One offer's menu, as on Deals */}
      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.title ?? "Offer"}
        options={[
          { key: "edit", label: "Edit", icon: "create-outline" as const },
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = menuFor;
          setMenuFor(null);
          if (!p) return;
          setTimeout(() => {
            if (k === "edit") setEditor({ open: true, kind: p.kind, initial: p });
            if (k === "delete") remove(p);
          }, 250);
        }}
      />

      <PickerSheet
        visible={typeOpen}
        onClose={() => setTypeOpen(false)}
        title="New member offer"
        subtitle="What kind of offer is it?"
        options={KINDS.map((k) => ({ key: k, label: KIND[k].label, icon: KIND[k].icon, tone: "primary" as const }))}
        onSelect={(k) => {
          setTypeOpen(false);
          // Let the picker close before the editor opens.
          setTimeout(() => setEditor({ open: true, kind: k, initial: undefined }), 250);
        }}
      />
      <PromoEditorSheet
        visible={editor.open}
        kind={editor.kind}
        initial={editor.initial}
        onClose={() => setEditor((e) => ({ ...e, open: false }))}
        onSave={save}
      />
    </Screen>
  );
}
