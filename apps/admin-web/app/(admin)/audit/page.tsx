"use client";

import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import type { AuditArea } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { fmtDate } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type Tone } from "@/components/ui/Badge";
import { Chips } from "@/components/ui/Chips";
import { SearchInput } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";

type Filter = "all" | AuditArea;

const AREA: Record<AuditArea, { label: string; tone: Tone }> = {
  approvals: { label: "Approvals", tone: "warning" },
  disputes: { label: "Disputes", tone: "danger" },
  content: { label: "Moderation", tone: "danger" },
  people: { label: "People", tone: "info" },
  payments: { label: "Payments", tone: "gold" },
  fees: { label: "Fees", tone: "gold" },
  coupons: { label: "Coupons", tone: "success" },
  featured: { label: "Featured", tone: "success" },
  announcements: { label: "Announcements", tone: "info" },
  features: { label: "Features", tone: "neutral" },
  staff: { label: "Staff", tone: "neutral" },
};

// Slide 58's audit log: every admin action, who did it and when. Everything done in this
// session is added at the top as it happens.
export default function AuditPage() {
  const { audit, act } = useAdmin();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return audit.filter((a) => (filter === "all" || a.area === filter) && (!needle || `${a.action} ${a.target} ${a.by}`.toLowerCase().includes(needle)));
  }, [audit, filter, q]);

  const today = audit.filter((a) => a.date === audit[0]?.date).length;
  const people = new Set(audit.map((a) => a.by)).size;
  const areasUsed = (Object.keys(AREA) as AuditArea[]).filter((k) => audit.some((a) => a.area === k));

  return (
    <Page
      title="Audit Log"
      action={
        <Button variant="outline" onClick={() => act("staff", "Exported audit log", `${audit.length} entries · CSV`, "info")}>
          <Download size={16} /> Export
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Entries" value={audit.length} />
        <StatTile label="Latest day" value={today} />
        <StatTile label="Team members active" value={people} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Chips<Filter> items={[{ key: "all", label: "All", count: audit.length }, ...areasUsed.map((k) => ({ key: k, label: AREA[k].label }))]} value={filter} onChange={setFilter} />
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search actions" icon={<Search size={16} />} className="sm:w-72" />
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState>Nothing matches.</EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>Action</TH>
                <TH>On</TH>
                <TH>Area</TH>
                <TH>By</TH>
                <TH>When</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((a) => (
                <TR key={a.id}>
                  <TD sticky className="font-semibold">
                    {a.action}
                  </TD>
                  <TD className="max-w-sm truncate text-slate">{a.target}</TD>
                  <TD>
                    <Badge label={AREA[a.area].label} tone={AREA[a.area].tone} />
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <Avatar name={a.by} size="sm" />
                      <span className="whitespace-nowrap">{a.by}</span>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap text-slate">
                    {fmtDate(a.date, false)} · {a.time}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </Page>
  );
}
