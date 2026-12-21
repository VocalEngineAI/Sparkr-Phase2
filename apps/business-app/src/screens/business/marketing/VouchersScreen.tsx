import React, { useState } from "react";
import { Alert, View } from "react-native";
import { type GiftCardProduct, type Voucher } from "@sparkr/shared";
import { Button, EmptyState, money, Screen, Section, StatGrid, Text, useHeaderButton } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import Field from "@sparkr/ui/components/Field";
import { GIFT_CARD_HELP, GiftCardCarousel } from "../../../components/business/marketing/GiftCard";
import { confirmDeleteVoucher, VOUCHER_FEE, VoucherEditorSheet } from "../../../components/business/marketing/VoucherSheets";
import { VOUCHER_HELP, VoucherTicket } from "../../../components/business/marketing/VoucherTicket";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";
import { useMarketing } from "../../../context/MarketingContext";

// Feature 6: paid or free vouchers sold to anyone and redeemed in store by members, and gift cards customers
// buy for friends (shared by link, QR or code). Money goes to the business via Stripe
// Connect; Sparkr takes a default 5% commission. Vouchers and gift card amounts live in the
// Marketing store, so a post can link to a voucher made here. The Vouchers / Gift cards
// switch is pinned at the top, since it swaps the whole page; a voucher card's tap opens
// its menu (edit, pause / resume, delete).

// Preset gift card amounts, as pills, plus a custom entry: the Wallet's top-up shape.
const AMOUNTS = [25, 50, 100, 200];
const MIN_GIFT_CARD = 5;

export default function VouchersScreen({ navigation }: MarketingScreenProps<"Vouchers">) {
  const [tab, setTab] = useState<"vouchers" | "giftcards">("vouchers");
  const { vouchers, setVouchers, giftCards, setGiftCards } = useMarketing();
  const [editor, setEditor] = useState<{ open: boolean; initial?: Voucher }>({ open: false });
  const [menuFor, setMenuFor] = useState<Voucher | null>(null);
  // Either a preset is picked, or the user types their own amount.
  const [preset, setPreset] = useState<number | null>(AMOUNTS[1]);
  const [custom, setCustom] = useState("");
  // A held gift card pauses page scrolling so pulling it down can't also scroll the screen.
  const [holding, setHolding] = useState(false);
  const toast = useToast();

  // Vouchers get a header "New"; the gift card tab adds amounts inline under the card.
  useHeaderButton(navigation, tab === "vouchers" ? { label: "New", icon: "add", onPress: () => setEditor({ open: true }) } : null);

  const sold = vouchers.reduce((n, v) => n + v.sold, 0);
  const redeemed = vouchers.reduce((n, v) => n + v.redeemed, 0);
  const revenue = vouchers.reduce((n, v) => n + v.revenue, 0);
  const gcRevenue = giftCards.reduce((n, g) => n + g.revenue, 0);
  const gcSold = giftCards.reduce((n, g) => n + g.sold, 0);
  const gcClaimed = giftCards.reduce((n, g) => n + g.claimed, 0);

  const toggle = (v: Voucher) => {
    const pausing = v.status === "active";
    setVouchers((list) => list.map((x) => (x.id === v.id ? { ...x, status: pausing ? "paused" : "active" } : x)));
    toast.info(pausing ? "Voucher paused" : "Voucher back on sale", pausing ? `"${v.title}" is hidden until you resume it.` : `Customers can buy "${v.title}" again.`);
  };

  const saveVoucher = (saved: Voucher) => {
    const editing = !!editor.initial;
    setVouchers((list) => (editing ? list.map((v) => (v.id === saved.id ? saved : v)) : [saved, ...list]));
    setEditor({ open: false });
    toast.success(editing ? "Voucher updated" : "Voucher on sale", editing ? undefined : "Customers can buy it in the app now.");
  };

  const deleteVoucher = (v: Voucher) => {
    setVouchers((list) => list.filter((x) => x.id !== v.id));
    setEditor({ open: false });
    toast.info("Voucher deleted", `"${v.title}" is no longer offered.`);
  };

  const typed = Number(custom);
  const amount = preset ?? (custom && Number.isFinite(typed) ? typed : 0);
  const tooSmall = preset === null && !!custom && amount < MIN_GIFT_CARD;
  const amountValid = amount >= MIN_GIFT_CARD;
  const onSale = giftCards.some((g) => g.amount === amount);
  const addGiftCard = () => {
    if (!amountValid || onSale) return;
    const card: GiftCardProduct = { id: `gc_new_${Date.now()}`, amount, sold: 0, revenue: 0, claimed: 0 };
    setGiftCards((list) => [...list, card].sort((a, b) => a.amount - b.amount));
    setCustom("");
    setPreset(null);
    toast.success(`${money(amount)} gift card on sale`, "Customers can buy it for a friend now.");
  };
  const removeGiftCard = (card: GiftCardProduct) => {
    Alert.alert(`Remove the ${money(card.amount)} gift card?`, "It stops being sold in the app. Cards already bought stay valid in store.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setGiftCards((list) => list.filter((g) => g.id !== card.id));
          toast.info(`${money(card.amount)} gift card removed`);
        },
      },
    ]);
  };

  return (
    <Screen
      scrollEnabled={!holding}
      bandContent={
        <SlidingTabs
          bleed
          options={[
            ["vouchers", "Vouchers"],
            ["giftcards", "Gift cards"],
          ]}
          value={tab}
          onChange={setTab}
        />
      }
    >
      {/* Stats for the tab that's showing. */}
      <StatGrid
        items={
          tab === "vouchers"
            ? [
                { label: "Sold", value: String(sold) },
                { label: "Redeemed", value: String(redeemed) },
                { label: "Revenue", value: money(revenue) },
                { label: "You receive", value: money(revenue * (1 - VOUCHER_FEE)), hint: "After 5% Sparkr fee" },
              ]
            : [
                { label: "Sold", value: String(gcSold) },
                { label: "Claimed", value: String(gcClaimed) },
                { label: "Revenue", value: money(gcRevenue) },
                { label: "You receive", value: money(gcRevenue * (1 - VOUCHER_FEE)), hint: "After 5% Sparkr fee" },
              ]
        }
      />

      {tab === "vouchers" ? (
        <Section title="Your vouchers" help={VOUCHER_HELP}>
          {vouchers.length ? (
            vouchers.map((v, i) => <VoucherTicket key={v.id} v={v} onPress={() => setMenuFor(v)} last={i === vouchers.length - 1} />)
          ) : (
            <EmptyState
              icon="pricetag-outline"
              title="No vouchers yet"
              detail="Sell a dinner voucher upfront, or offer a free one to claim."
              action={
                <Button className="px-5" onPress={() => setEditor({ open: true })}>
                  <Text>New voucher</Text>
                </Button>
              }
            />
          )}
        </Section>
      ) : (
        <>
          <Section title="Your gift cards" help={GIFT_CARD_HELP}>
            <GiftCardCarousel cards={giftCards} onDelete={removeGiftCard} onHoldChange={setHolding} />
          </Section>
          <Section title="Add an amount">
            {/* Pills + custom field, as on the Wallet's top-up: a pill clears what was typed,
                typing clears the pill. Amounts already on sale are greyed. */}
            <View className="flex-row gap-2">
              {AMOUNTS.map((a) => {
                const has = giftCards.some((g) => g.amount === a);
                return (
                  <Button
                    key={a}
                    size="sm"
                    variant={preset === a ? "default" : "secondary"}
                    className={cn("flex-1 px-1", has && "opacity-40")}
                    disabled={has}
                    onPress={() => {
                      setPreset(a);
                      setCustom("");
                    }}
                    accessibilityState={{ selected: preset === a, disabled: has }}
                  >
                    <Text>{money(a)}</Text>
                  </Button>
                );
              })}
            </View>
            <Field
              label="Custom amount"
              hint="e.g. 120"
              keyboardType="number-pad"
              value={custom}
              onChangeText={(v) => {
                setCustom(v.replace(/[^0-9]/g, ""));
                setPreset(null);
              }}
              error={tooSmall ? `Minimum gift card is ${money(MIN_GIFT_CARD)}` : onSale && preset === null && custom ? `${money(amount)} is already on sale` : null}
              helper={`Any amount from ${money(MIN_GIFT_CARD)} up.`}
              className="mt-2"
            />
            <Button className="mt-4" disabled={!amountValid || onSale} onPress={addGiftCard}>
              <Text>{amountValid && !onSale ? `Put ${money(amount)} on sale` : onSale && amountValid ? `${money(amount)} is already on sale` : "Put on sale"}</Text>
            </Button>
          </Section>
        </>
      )}

      {/* One voucher's menu, as on Deals */}
      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.title ?? "Voucher"}
        options={[
          { key: "edit", label: "Edit", icon: "create-outline" as const },
          { key: "toggle", label: menuFor?.status === "active" ? "Pause" : "Resume", icon: (menuFor?.status === "active" ? "pause-circle-outline" : "play-circle-outline") as "pause-circle-outline" | "play-circle-outline" },
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const v = menuFor;
          setMenuFor(null);
          if (!v) return;
          // Let the menu close before the next sheet or alert opens.
          setTimeout(() => {
            if (k === "edit") setEditor({ open: true, initial: v });
            if (k === "toggle") toggle(v);
            if (k === "delete") confirmDeleteVoucher(v, deleteVoucher);
          }, 250);
        }}
      />

      <VoucherEditorSheet visible={editor.open} initial={editor.initial} onClose={() => setEditor({ open: false })} onSave={saveVoucher} onDelete={deleteVoucher} />
    </Screen>
  );
}
