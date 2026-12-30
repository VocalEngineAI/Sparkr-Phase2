"use client";

import { useState, type FormEvent } from "react";
import { Copy, Plus, Search } from "lucide-react";
import { mockCoupons, mockPlaces, type Coupon } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { useQueryFlag } from "@/lib/query";
import { fmtDate, money, todayIso } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { StatusBadge, type Tone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FieldLabel, Input, Select, SearchInput } from "@/components/ui/Field";
import { Chips, ToggleChips } from "@/components/ui/Chips";
import { Tabs } from "@/components/ui/Tabs";
import { Menu } from "@/components/ui/Menu";
import { Modal } from "@/components/ui/Modal";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";

const STATUS: Record<Coupon["status"], { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "success" },
  expired: { label: "Expired", tone: "neutral" },
  exhausted: { label: "Used up", tone: "warning" },
  disabled: { label: "Disabled", tone: "danger" },
};

type Filter = "all" | "active" | "ended";

let nextId = mockCoupons.length + 1;
const emptyDraft = () => ({ code: "", kind: "percent" as Coupon["kind"], value: "", scope: "all" as "all" | "some", businesses: [] as string[], limit: "capped" as "capped" | "once" | "uncapped", maxUses: "", expires: "" });

// Feature 25: percentage or fixed-amount codes for businesses, one-time / capped /
// uncapped, with an expiry and one or several target businesses. They only ever apply to
// features that cost Sparkr nothing (a featured post, a sponsored spot) — never SMS, MMS
// or AI reviews, which is why the sheet has no "applies to" field.
export default function CouponsPage() {
  const { act } = useAdmin();
  const [coupons, setCoupons] = useState(mockCoupons);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [draft, setDraft] = useState(emptyDraft());
  const [open, setOpen] = useQueryFlag("new");
  const [creating, setCreating] = useState(false);
  const isOpen = open || creating;

  const close = () => {
    setOpen();
    setCreating(false);
    setDraft(emptyDraft());
  };

  const canCreate = draft.code.trim() && Number(draft.value) > 0 && draft.expires && (draft.scope === "all" || draft.businesses.length > 0) && (draft.limit !== "capped" || Number(draft.maxUses) > 0);

  const create = (e: FormEvent) => {
    e.preventDefault();
    if (!canCreate) return;
    const coupon: Coupon = {
      id: `cp_${nextId++}`,
      code: draft.code.trim().toUpperCase().replace(/\s+/g, ""),
      kind: draft.kind,
      value: Number(draft.value),
      businesses: draft.scope === "all" ? "all" : draft.businesses,
      maxUses: draft.limit === "once" ? 1 : draft.limit === "capped" ? Number(draft.maxUses) : undefined,
      uses: 0,
      expires: draft.expires,
      status: "active",
    };
    setCoupons((list) => [coupon, ...list]);
    act("coupons", "Created coupon", `${coupon.code} · ${coupon.kind === "percent" ? `${coupon.value}% off` : `${money(coupon.value)} off`}`);
    close();
  };

  const disable = (c: Coupon) => {
    setCoupons((list) => list.map((x) => (x.id === c.id ? { ...x, status: "disabled" } : x)));
    act("coupons", "Disabled coupon", c.code, "error");
  };
  const enable = (c: Coupon) => {
    setCoupons((list) => list.map((x) => (x.id === c.id ? { ...x, status: "active" } : x)));
    act("coupons", "Re-enabled coupon", c.code);
  };
  const remove = (c: Coupon) => {
    setCoupons((list) => list.filter((x) => x.id !== c.id));
    act("coupons", "Deleted coupon", c.code, "error");
  };
  const copy = (c: Coupon) => {
    navigator.clipboard?.writeText(c.code).catch(() => undefined);
    act("coupons", "Copied code", c.code, "info");
  };

  const active = coupons.filter((c) => c.status === "active");
  const redemptions = coupons.reduce((s, c) => s + c.uses, 0);
  const rows = coupons.filter((c) => {
    const needle = q.trim().toLowerCase();
    return (
      (filter === "all" || (filter === "active" ? c.status === "active" : c.status !== "active")) &&
      (!needle || c.code.toLowerCase().includes(needle) || (c.businesses !== "all" && c.businesses.some((b) => b.toLowerCase().includes(needle))))
    );
  });

  return (
    <Page
      title="Coupons"
      action={
        <Button onClick={() => setCreating(true)}>
          <Plus size={16} /> New coupon
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Active codes" value={active.length} />
        <StatTile label="Redemptions" value={redemptions} />
        <StatTile label="Expiring soon" value={active.filter((c) => c.expires <= "2027-01-31").length} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Filter>
          items={[
            { key: "all", label: "All", count: coupons.length },
            { key: "active", label: "Active", count: active.length },
            { key: "ended", label: "Expired, used up & disabled", count: coupons.length - active.length },
          ]}
          value={filter}
          onChange={setFilter}
          className="min-w-0 sm:flex-1"
        />
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search code or business" icon={<Search size={16} />} className="sm:w-72" />
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState
            action={
              <Button variant="secondary" size="compact" onClick={() => setCreating(true)}>
                <Plus size={16} /> New coupon
              </Button>
            }
          >
            No coupons here yet.
          </EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>Code</TH>
                <TH>Discount</TH>
                <TH>Businesses</TH>
                <TH>Used</TH>
                <TH>Expires</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {rows.map((c) => (
                <TR key={c.id}>
                  <TD sticky>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-fill px-3 py-1 font-mono text-[13px] font-bold tracking-wide text-deep-blue">{c.code}</span>
                      <button type="button" onClick={() => copy(c)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate hover:bg-fill hover:text-ink" aria-label={`Copy ${c.code}`}>
                        <Copy size={14} />
                      </button>
                    </div>
                  </TD>
                  <TD className="font-semibold">{c.kind === "percent" ? `${c.value}% off` : `${money(c.value)} off`}</TD>
                  <TD className="max-w-xs truncate">{c.businesses === "all" ? "Every business" : c.businesses.join(", ")}</TD>
                  <TD>
                    {c.uses}
                    {c.maxUses ? ` / ${c.maxUses}` : " · uncapped"}
                  </TD>
                  <TD className="whitespace-nowrap">{fmtDate(c.expires)}</TD>
                  <TD>
                    <StatusBadge label={STATUS[c.status].label} tone={STATUS[c.status].tone} />
                  </TD>
                  <TActions>
                    <Menu
                      items={[
                        ...(c.status === "active" ? [{ label: "Disable", onSelect: () => disable(c) }] : c.status === "disabled" ? [{ label: "Re-enable", onSelect: () => enable(c) }] : []),
                        { label: "Delete", danger: true, onSelect: () => remove(c) },
                      ]}
                    />
                  </TActions>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal
        open={isOpen}
        onClose={close}
        title="New coupon"
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form="coupon-form" disabled={!canCreate}>
              Create coupon
            </Button>
          </>
        }
      >
        <form id="coupon-form" onSubmit={create} className="flex flex-col gap-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Input label="Code" required value={draft.code} onChange={(e) => setDraft((d) => ({ ...d, code: e.target.value.toUpperCase() }))} placeholder="e.g. FEATURE50" autoFocus className="sm:col-span-1" />
            <Select label="Type" value={draft.kind} onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value as Coupon["kind"] }))}>
              <option value="percent">Percent off</option>
              <option value="fixed">Amount off</option>
            </Select>
            <Input
              label="Value"
              required
              type="number"
              min={1}
              max={draft.kind === "percent" ? 100 : undefined}
              value={draft.value}
              onChange={(e) => setDraft((d) => ({ ...d, value: e.target.value }))}
              placeholder={draft.kind === "percent" ? "e.g. 25" : "e.g. 50"}
              prefix={draft.kind === "fixed" ? "$" : undefined}
              suffix={draft.kind === "percent" ? "%" : undefined}
            />
          </div>

          <div>
            <FieldLabel required>Businesses</FieldLabel>
            <Chips<"all" | "some">
              items={[
                { key: "all", label: "Every business" },
                { key: "some", label: "Chosen businesses" },
              ]}
              value={draft.scope}
              onChange={(scope) => setDraft((d) => ({ ...d, scope }))}
            />
            {draft.scope === "some" ? (
              <ToggleChips
                className="mt-3"
                items={mockPlaces.map((p) => ({ key: p.name, label: p.name }))}
                values={draft.businesses}
                onToggle={(name) => setDraft((d) => ({ ...d, businesses: d.businesses.includes(name) ? d.businesses.filter((x) => x !== name) : [...d.businesses, name] }))}
              />
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <FieldLabel required>Uses</FieldLabel>
              <Chips<"once" | "capped" | "uncapped">
                items={[
                  { key: "once", label: "One time" },
                  { key: "capped", label: "Capped" },
                  { key: "uncapped", label: "Unlimited" },
                ]}
                value={draft.limit}
                onChange={(limit) => setDraft((d) => ({ ...d, limit }))}
              />
              {draft.limit === "capped" ? <Input className="mt-3 sm:w-40" label="Max uses" required type="number" min={2} value={draft.maxUses} onChange={(e) => setDraft((d) => ({ ...d, maxUses: e.target.value }))} placeholder="e.g. 100" /> : null}
            </div>
            <Input label="Expires" required type="date" min={todayIso()} value={draft.expires} onChange={(e) => setDraft((d) => ({ ...d, expires: e.target.value }))} />
          </div>
        </form>
      </Modal>
    </Page>
  );
}
