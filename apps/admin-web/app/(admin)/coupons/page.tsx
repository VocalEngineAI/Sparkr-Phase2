"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { mockCoupons, mockPlaces } from "@sparkr/shared";
import type { Coupon } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

const STATUS_TONE: Record<Coupon["status"], BadgeTone> = {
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
    <div className="flex flex-col admin-section-gap">
      <div>
        <h1 className="admin-title font-bold text-primary">Coupons</h1>
        <p className="mt-1 text-sm text-secondary">Percentage or fixed-amount codes for businesses, on features that cost Sparkr nothing (Feature 25).</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New coupon</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Code
              <input
                value={draft.code}
                onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value }))}
                placeholder="FEATURE50"
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Type
              <select
                value={draft.kind}
                onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value as Coupon["kind"] }))}
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                <option value="percent">Percentage off</option>
                <option value="fixed">Fixed amount off</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Value
              <input
                value={draft.value}
                onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))}
                type="number"
                placeholder={draft.kind === "percent" ? "25" : "50"}
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Target business
              <select
                value={draft.businesses === "all" ? "all" : draft.businesses[0]}
                onChange={(e) => setDraft((d) => ({ ...d, businesses: e.target.value === "all" ? "all" : [e.target.value] }))}
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                <option value="all">Every business</option>
                {mockPlaces.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Max uses
              <input
                value={draft.maxUses}
                onChange={(e) => setDraft((d) => ({ ...d, maxUses: e.target.value }))}
                type="number"
                placeholder="Uncapped"
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Expires
              <input
                value={draft.expires}
                onChange={(e) => setDraft((d) => ({ ...d, expires: e.target.value }))}
                type="date"
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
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
          <div className="divide-y divide-subtle">
            {coupons.map((c) => (
              <div key={c.id} className="flex flex-col gap-3 admin-card-pad sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-mono text-sm font-bold text-primary">{c.code}</p>
                    <Badge label={c.status} tone={STATUS_TONE[c.status]} />
                  </div>
                  <p className="mt-1 text-xs text-secondary">
                    {c.kind === "percent" ? `${c.value}% off` : `$${c.value} off`} · {c.businesses === "all" ? "Every business" : c.businesses.join(", ")} · {c.uses}
                    {c.maxUses ? `/${c.maxUses}` : ""} used · expires {c.expires}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {c.status === "active" ? (
                    <Button size="sm" variant="outline" onClick={() => disable(c.id)}>
                      Disable
                    </Button>
                  ) : null}
                  <Button size="sm" variant="outline" onClick={() => remove(c.id)} aria-label={`Delete ${c.code}`}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CardDescription>Coupons only ever apply to features that cost Sparkr nothing (e.g. a featured post) — never SMS, MMS or AI reviews.</CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}
