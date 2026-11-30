import React, { useState } from "react";
import { View } from "react-native";
import { mockGiftCards, mockVouchers, type GiftCardProduct, type Voucher } from "@sparkr/shared";
import {
  Actions,
  Badge,
  Button,
  Card,
  InfoBanner,
  money,
  ProgressBar,
  Screen,
  Section,
  Segmented,
  StatGrid,
  Text,
  useHeaderButton,
} from "../../../components/business/kit";
import { GiftCardSheet, VOUCHER_FEE, VoucherEditorSheet } from "../../../components/business/marketing/VoucherSheets";
import { useToast } from "../../../components/business/Toast";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Feature 6: paid or free vouchers redeemed in store by members, and gift cards customers
// buy for friends (shared by link, QR or code). Money goes to the business via Stripe
// Connect; Sparkr takes a default 5% commission. Vouchers and gift card amounts are screen
// state on sample data: new ones and edits update the lists here.

export default function VouchersScreen({ navigation }: MarketingScreenProps<"Vouchers">) {
  const [tab, setTab] = useState<"vouchers" | "giftcards">("vouchers");
  const [vouchers, setVouchers] = useState(mockVouchers);
  const [giftCards, setGiftCards] = useState(mockGiftCards);
  const [editor, setEditor] = useState<{ open: boolean; initial?: Voucher }>({ open: false });
  const [giftOpen, setGiftOpen] = useState(false);
  const toast = useToast();

  useHeaderButton(navigation, {
    label: "New",
    icon: "add",
    onPress: () => (tab === "vouchers" ? setEditor({ open: true }) : setGiftOpen(true)),
  });

  const sold = vouchers.reduce((n, v) => n + v.sold, 0);
  const redeemed = vouchers.reduce((n, v) => n + v.redeemed, 0);
  const revenue = vouchers.reduce((n, v) => n + v.revenue, 0);
  const gcRevenue = giftCards.reduce((n, g) => n + g.revenue, 0);
  const gcSold = giftCards.reduce((n, g) => n + g.sold, 0);
  const gcClaimed = giftCards.reduce((n, g) => n + g.claimed, 0);

  const toggle = (id: string) =>
    setVouchers((list) =>
      list.map((v) => (v.id === id ? { ...v, status: v.status === "active" ? "paused" : "active" } : v))
    );

  const saveVoucher = (saved: Voucher) => {
    const editing = !!editor.initial;
    setVouchers((list) => (editing ? list.map((v) => (v.id === saved.id ? saved : v)) : [saved, ...list]));
    setEditor({ open: false });
    toast.success(editing ? "Voucher updated" : "Voucher on sale", editing ? undefined : "Members can buy it in the app now.");
  };

  const saveGiftCard = (card: GiftCardProduct) => {
    setGiftCards((list) => [...list, card].sort((a, b) => a.amount - b.amount));
    setGiftOpen(false);
    toast.success(`${money(card.amount)} gift card on sale`, "Customers can buy it for a friend now.");
  };

  return (
    <Screen>
      <Segmented
        options={[
          ["vouchers", "Vouchers"],
          ["giftcards", "Gift cards"],
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "vouchers" ? (
        <>
          <StatGrid
            items={[
              { label: "Sold", value: String(sold) },
              { label: "Redeemed", value: String(redeemed) },
              { label: "Revenue", value: money(revenue) },
              { label: "You receive", value: money(revenue * (1 - VOUCHER_FEE)), hint: "After 5% Sparkr fee" },
            ]}
          />
          <Section title="Your vouchers">
            <View className="gap-3">
              {vouchers.map((v) => (
                <VoucherCard key={v.id} v={v} onToggle={() => toggle(v.id)} onEdit={() => setEditor({ open: true, initial: v })} />
              ))}
            </View>
          </Section>
        </>
      ) : (
        <>
          <StatGrid
            items={[
              { label: "Gift cards sold", value: String(gcSold) },
              { label: "Claimed by friends", value: String(gcClaimed) },
              { label: "Revenue", value: money(gcRevenue) },
              { label: "You receive", value: money(gcRevenue * (1 - VOUCHER_FEE)), hint: "After 5% Sparkr fee" },
            ]}
          />
          <Section title="Gift card amounts">
            <View className="gap-3">
              {giftCards.map((g) => (
                <Card key={g.id}>
                  <View className="flex-row items-center">
                    <View className="w-16 h-11 rounded-lg bg-primary items-center justify-center mr-3">
                      <Text className="font-extrabold text-white">{money(g.amount)}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="font-semibold">{money(g.amount)} gift card</Text>
                      <Text className="text-xs text-textMuted mt-0.5">
                        {g.sold ? `${g.sold} sold · ${g.claimed} claimed · ${money(g.revenue)}` : "On sale · none sold yet"}
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          </Section>
          <InfoBanner text="Friends claim a gift card by link, QR or code after downloading Sparkr, and can only spend it in store at Tang Sushie." />
        </>
      )}

      <InfoBanner
        icon="card-outline"
        text="Customers pay in the app and the money goes straight to you via Stripe Connect. Sparkr never holds the funds or handles refunds."
      />

      <VoucherEditorSheet visible={editor.open} initial={editor.initial} onClose={() => setEditor({ open: false })} onSave={saveVoucher} />
      <GiftCardSheet visible={giftOpen} existing={giftCards.map((g) => g.amount)} onClose={() => setGiftOpen(false)} onSave={saveGiftCard} />
    </Screen>
  );
}

function VoucherCard({ v, onToggle, onEdit }: { v: Voucher; onToggle: () => void; onEdit: () => void }) {
  return (
    <Card>
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <Text className="font-bold">{v.title}</Text>
          <Text className="text-xs text-textMuted mt-0.5">
            {v.kind === "paid" ? `Pay ${money(v.price ?? 0)} · worth ${money(v.value)}` : `Free · worth ${money(v.value)}`}
          </Text>
        </View>
        <Badge label={v.status === "active" ? "On sale" : "Paused"} tone={v.status === "active" ? "success" : "neutral"} />
      </View>
      <ProgressBar pct={v.sold ? (v.redeemed / v.sold) * 100 : 0} className="mt-3" />
      <Text className="text-xs text-textMuted mt-1.5">
        {v.sold ? `${v.redeemed} of ${v.sold} redeemed${v.kind === "paid" ? ` · ${money(v.revenue)} revenue` : ""}` : "None sold yet"}
      </Text>
      <Text className="text-xs text-textMuted mt-1">
        {v.validity}
        {v.conditions ? ` · ${v.conditions}` : ""}
      </Text>
      <Actions>
        <Button variant="outline" size="sm" onPress={onToggle}>
          <Text>{v.status === "active" ? "Pause" : "Resume"}</Text>
        </Button>
        <Button variant="secondary" size="sm" onPress={onEdit}>
          <Text>Edit</Text>
        </Button>
      </Actions>
    </Card>
  );
}
