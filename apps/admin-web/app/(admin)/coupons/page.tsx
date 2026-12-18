"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { mockCoupons, mockPlaces } from "@sparkr/shared";
import type { Coupon } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { Input, Select } from "@/components/ui/Field";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Button, TrashButton } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { EmptyState, Page } from "@/components/admin/Page";

const STATUS_TONE: Record<Coupon["status"], StatusTone> = {
  active: "success",
  expired: "neutral",
  exhausted: "warning",
  disabled: "danger",
};

let nextId = mockCoupons.length + 1;

const emptyDraft = () => ({ code: "", kind: "percent" as Coupon["kind"], value: "", businesses: "all" as Coupon["businesses"], maxUses: "", expires: "" });

// Feature 25: percentage or fixed-amount codes, capped or one-time, with an expiry and one
// or several target businesses — never for SMS, MMS or AI reviews (those cost Sparkr money).
// Seeded from @sparkr/shared's mockCoupons; create/disable/delete only updates this page's
// own state until a backend exists to actually enforce redemption.
export default function CouponsPage() {
  const toast = useToast();
  const [coupons, setCoupons] = useState(mockCoupons);
  const [draft, setDraft] = useState(emptyDraft());

  const create = (e: FormEvent) => {
    e.preventDefault();
    const code = draft.code.trim().toUpperCase();
    const value = Number(draft.value);
    if (!code || !value || !draft.expires) return;
    const coupon: Coupon = {
      id: `cp_${nextId++}`,
      code,
      kind: draft.kind,
      value,
      businesses: draft.businesses,
      maxUses: draft.maxUses ? Number(draft.maxUses) : undefined,
      uses: 0,
      expires: draft.expires,
      status: "active",
    };
    setCoupons((list) => [coupon, ...list]);
    setDraft(emptyDraft());
    toast.showToast(`${code} created`);
  };

  const disable = (id: string) => {
    setCoupons((list) => list.map((c) => (c.id === id ? { ...c, status: "disabled" } : c)));
    toast.showToast("Coupon disabled", "error");
  };
  const remove = (id: string) => {
    setCoupons((list) => list.filter((c) => c.id !== id));
    toast.showToast("Coupon deleted", "error");
  };

  return (
    <Page title="Coupons" description="Percentage or fixed-amount codes for businesses, on features that cost Sparkr nothing (Feature 25).">

      <Card>
        <CardHeader>
          <CardTitle>New coupon</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Code" required value={draft.code} onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value }))} placeholder="FEATURE50" />
            <Select label="Type" value={draft.kind} onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value as Coupon["kind"] }))}>
              <option value="percent">Percentage off</option>
              <option value="fixed">Fixed amount off</option>
            </Select>
            <Input
              label="Value"
              required
              value={draft.value}
              onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))}
              type="number"
              placeholder={draft.kind === "percent" ? "25" : "50"}
              suffix={draft.kind === "percent" ? "%" : "$"}
            />
            <Select
              label="Target business"
              value={draft.businesses === "all" ? "all" : draft.businesses[0]}
              onChange={(e) => setDraft((d) => ({ ...d, businesses: e.target.value === "all" ? "all" : [e.target.value] }))}
            >
              <option value="all">Every business</option>
              {mockPlaces.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Input label="Max uses" value={draft.maxUses} onChange={(e) => setDraft((d) => ({ ...d, maxUses: e.target.value }))} type="number" placeholder="Uncapped" />
            <Input label="Expires" required value={draft.expires} onChange={(e) => setDraft((d) => ({ ...d, expires: e.target.value }))} type="date" />
            <div className="flex items-end sm:col-span-2 lg:col-span-4">
              <Button type="submit" disabled={!draft.code.trim() || !draft.value || !draft.expires}>
                <Plus size={16} /> Create coupon
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All coupons</CardTitle>
          <span className="text-sm text-secondary">{coupons.filter((c) => c.status === "active").length} active</span>
        </CardHeader>
        <CardContent className="p-0">
          {coupons.length === 0 ? (
            <EmptyState>No coupons yet.</EmptyState>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH sticky>Code</TH>
                  <TH>Discount</TH>
                  <TH>Business</TH>
                  <TH>Used</TH>
                  <TH>Expires</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {coupons.map((c) => (
                  <TR key={c.id}>
                    <TD sticky className="font-mono font-bold">
                      {c.code}
                    </TD>
                    <TD>{c.kind === "percent" ? `${c.value}% off` : `$${c.value} off`}</TD>
                    <TD className="text-secondary">{c.businesses === "all" ? "Every business" : c.businesses.join(", ")}</TD>
                    <TD className="text-secondary">
                      {c.uses}
                      {c.maxUses ? ` / ${c.maxUses}` : ""}
                    </TD>
                    <TD className="whitespace-nowrap text-secondary">{c.expires}</TD>
                    <TD>
                      <StatusBadge label={c.status} tone={STATUS_TONE[c.status]} />
                    </TD>
                    <TActions>
                      {c.status === "active" ? (
                        <Button size="compact" onClick={() => disable(c.id)}>
                          Disable
                        </Button>
                      ) : null}
                      <TrashButton onClick={() => remove(c.id)} aria-label={`Delete ${c.code}`} />
                    </TActions>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CardDescription>Coupons only ever apply to features that cost Sparkr nothing (e.g. a featured post) — never SMS, MMS or AI reviews.</CardDescription>
        </CardContent>
      </Card>
    </Page>
  );
}
