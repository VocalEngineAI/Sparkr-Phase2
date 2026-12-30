"use client";

import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import type { AuditArea } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { AREA_LABEL, fmtDate } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { Input, SearchInput } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";

// Groups the filter tabs the way the sidebar groups its pages, so "Money" covers every
// payments/fees/coupons entry rather than listing each page's area on its own.
type Group = "People" | "Review" | "Content" | "Money" | "Platform";
type Filter = "all" | Group;

const GROUP_OF: Record<AuditArea, Group> = {
  people: "People",
  approvals: "Review",
  disputes: "Review",
  content: "Review",
  featured: "Content",
  announcements: "Content",
  payments: "Money",
  fees: "Money",
  coupons: "Money",
  features: "Platform",
  staff: "Platform",
};

const GROUPS: Group[] = ["People", "Review", "Content", "Money", "Platform"];

// Slide 58's audit log: every admin action, who did it and when. Everything done in this
// session is added at the top as it happens.
export default function AuditPage() {
  const { audit, act } = useAdmin();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFrom, setExportFrom] = useState(audit[audit.length - 1]?.date ?? "");
  const [exportTo, setExportTo] = useState(audit[0]?.date ?? "");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return audit.filter((a) => (filter === "all" || GROUP_OF[a.area] === filter) && (!needle || `${a.action} ${a.target} ${a.by}`.toLowerCase().includes(needle)));
  }, [audit, filter, q]);

  const today = audit.filter((a) => a.date === audit[0]?.date).length;
  const people = new Set(audit.map((a) => a.by)).size;
  const groupsUsed = GROUPS.filter((g) => audit.some((a) => GROUP_OF[a.area] === g));

  const exportCount = audit.filter((a) => (!exportFrom || a.date >= exportFrom) && (!exportTo || a.date <= exportTo)).length;

  const runExport = () => {
    act("staff", "Exported audit log", `${exportCount} entries · ${fmtDate(exportFrom, false)} – ${fmtDate(exportTo, false)} · CSV`, "info");
    setExportOpen(false);
  };

  return (
    <Page
      title="Audit Log"
      action={
        <Button variant="outline" onClick={() => setExportOpen(true)}>
          <Download size={16} /> Export
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Entries" value={audit.length} />
        <StatTile label="Today" value={today} />
        <StatTile label="Team members active" value={people} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Filter>
          items={[{ key: "all", label: "All", count: audit.length }, ...groupsUsed.map((g) => ({ key: g, label: g, count: audit.filter((a) => GROUP_OF[a.area] === g).length }))]}
          value={filter}
          onChange={setFilter}
          className="min-w-0 sm:flex-1"
        />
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
                  <TD className="max-w-sm truncate">{a.target}</TD>
                  <TD>
                    <Badge label={AREA_LABEL[a.area].label} tone={AREA_LABEL[a.area].tone} />
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <Avatar name={a.by} size="sm" />
                      <span className="whitespace-nowrap">{a.by}</span>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap">
                    {fmtDate(a.date, false)} · {a.time}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export audit log"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setExportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={runExport} disabled={!exportFrom || !exportTo || exportFrom > exportTo}>
              Export {exportCount}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <Input label="From" type="date" value={exportFrom} max={exportTo || undefined} onChange={(e) => setExportFrom(e.target.value)} />
          <Input label="To" type="date" value={exportTo} min={exportFrom || undefined} onChange={(e) => setExportTo(e.target.value)} />
        </div>
      </Modal>
    </Page>
  );
}
