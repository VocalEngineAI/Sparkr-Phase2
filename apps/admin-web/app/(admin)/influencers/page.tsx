"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { mockCreator, mockInfluencerApplications, mockInfluencerDirectory } from "@sparkr/shared";
import { useAdmin, type Approval } from "@/lib/admin-context";
import { useQueryValue } from "@/lib/query";
import { compact, fmtDate, PLATFORM_LABEL } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card, Rows } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge, type Tone } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput, Textarea } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Menu } from "@/components/ui/Menu";
import { Button } from "@/components/ui/Button";
import { Drawer, DetailRow } from "@/components/ui/Drawer";
import { MessageModal } from "@/components/ui/Modal";
import { PlatformLogo } from "@/components/ui/PlatformLogo";
import { cn } from "@/lib/cn";

type Account = { platform: string; handle?: string; followers: number };
type Row = {
  id: string;
  name: string;
  handle: string;
  title: string;
  location: string;
  accounts: Account[];
  collabs: number;
  since?: string;
  onTime?: number;
  submitted?: string;
  kind: "creator" | "directory" | "application";
};

// Every influencer Sparkr knows about: the demo creator, the business app's "Find
// influencers" directory (all approved) and the sign-ups still in the approvals queue.
const ROWS: Row[] = [
  {
    id: "creator",
    name: mockCreator.name,
    handle: mockCreator.handle,
    title: mockCreator.title,
    location: `${mockCreator.city}, ${mockCreator.region}`,
    accounts: mockCreator.accounts.filter((a) => a.status !== "not_linked").map((a) => ({ platform: a.platform, handle: a.handle, followers: a.followers ?? 0 })),
    collabs: mockCreator.pastCollabs,
    since: mockCreator.memberSince,
    onTime: mockCreator.onTimePct,
    kind: "creator",
  },
  ...mockInfluencerDirectory.map<Row>((i) => ({
    id: i.id,
    name: i.name,
    handle: i.handle,
    title: i.category,
    location: i.location,
    accounts: i.accounts.map((a) => ({ platform: a.platform, followers: a.followers })),
    collabs: i.pastCollabs,
    kind: "directory",
  })),
  ...mockInfluencerApplications.map<Row>((a) => ({
    id: a.id,
    name: a.name,
    handle: a.handle,
    title: a.title,
    location: `${a.city}, ${a.region}`,
    accounts: a.accounts.map((x) => ({ platform: x.platform, handle: x.handle, followers: x.followers })),
    collabs: 0,
    submitted: a.submitted,
    kind: "application",
  })),
];

type Status = Approval | "suspended";
const STATUS: Record<Status, { label: string; tone: Tone }> = {
  approved: { label: "Approved", tone: "success" },
  pending: { label: "Pending", tone: "warning" },
  rejected: { label: "Rejected", tone: "danger" },
  suspended: { label: "Suspended", tone: "danger" },
};

type Tab = "all" | "pending" | "approved" | "flagged";

export default function InfluencersPage() {
  const { influencerApprovals, influencerNotes, setInfluencerApproval, verifiedPlatforms, setPlatformVerified, suspended, setSuspended, act, sendMessage } = useAdmin();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [messaging, setMessaging] = useState<Row | null>(null);
  useQueryValue("q", setQ);

  const statusOf = (r: Row): Status => (suspended[r.id] ? "suspended" : (influencerApprovals[r.id] ?? "approved"));
  const verifiedFor = (r: Row) => verifiedPlatforms[r.id] ?? (r.kind === "directory" ? r.accounts.map((a) => a.platform) : []);

  const counts = {
    all: ROWS.length,
    pending: ROWS.filter((r) => statusOf(r) === "pending").length,
    approved: ROWS.filter((r) => statusOf(r) === "approved").length,
    flagged: ROWS.filter((r) => statusOf(r) === "rejected" || statusOf(r) === "suspended").length,
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ROWS.filter((r) => {
      const s = statusOf(r);
      const inTab = tab === "all" || (tab === "flagged" ? s === "rejected" || s === "suspended" : s === tab);
      return inTab && (!needle || `${r.name} ${r.handle} ${r.title} ${r.location}`.toLowerCase().includes(needle));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, tab, influencerApprovals, suspended]);

  const selected = ROWS.find((r) => r.id === selectedId) ?? null;
  const followers = ROWS.reduce((s, r) => s + r.accounts.reduce((a, x) => a + x.followers, 0), 0);

  const approve = (r: Row) => {
    setInfluencerApproval(r.id, "approved");
    act("approvals", "Approved influencer profile", `${r.name} · ${r.handle}`);
    setRejecting(false);
  };
  const reject = (r: Row) => {
    setInfluencerApproval(r.id, "rejected", reason.trim() || undefined);
    act("approvals", "Sent influencer profile back", `${r.name} · ${r.handle}`, "error");
    setRejecting(false);
    setReason("");
  };
  const toggleSuspend = (r: Row) => {
    const next = !suspended[r.id];
    setSuspended(r.id, next);
    act("people", next ? "Suspended influencer" : "Reactivated influencer", `${r.name} · ${r.handle}`, next ? "error" : "success");
  };
  const toggleVerified = (r: Row, platform: string, next: boolean) => {
    if (!verifiedPlatforms[r.id]) verifiedFor(r).forEach((p) => p !== platform && setPlatformVerified(r.id, p, true));
    setPlatformVerified(r.id, platform, next);
    act("people", next ? "Verified platform" : "Removed platform verification", `${r.handle} · ${PLATFORM_LABEL[platform]}`, next ? "success" : "info");
  };

  const close = () => {
    setSelectedId(null);
    setRejecting(false);
    setReason("");
  };

  return (
    <Page title="Influencers">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Influencers" value={counts.approved} />
        <StatTile label="Awaiting approval" value={counts.pending} tone={counts.pending ? "gold" : "white"} />
        <StatTile label="Combined reach" value={compact(followers)} />
        <StatTile label="Rejected or suspended" value={counts.flagged} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Tab>
          items={[
            { key: "all", label: "All", count: counts.all },
            { key: "pending", label: "Pending", count: counts.pending },
            { key: "approved", label: "Approved", count: counts.approved },
            { key: "flagged", label: "Rejected & suspended", count: counts.flagged },
          ]}
          value={tab}
          onChange={setTab}
          className="sm:flex-1"
        />
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search influencers" icon={<Search size={16} />} className="sm:w-72" />
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState>No influencer here{q.trim() ? ` matches “${q.trim()}”` : ""}.</EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>Influencer</TH>
                <TH>Platforms</TH>
                <TH>Location</TH>
                <TH className="text-right">Collabs</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {rows.map((r) => {
                const s = statusOf(r);
                const verified = verifiedFor(r);
                return (
                  <TR key={r.id} onClick={() => setSelectedId(r.id)}>
                    <TD sticky>
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} tone={s === "pending" ? "gold" : "tint"} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{r.name}</p>
                          <p className="truncate text-xs text-slate">
                            {r.handle} · {r.title}
                          </p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <div className="flex flex-wrap items-center gap-3">
                        {r.accounts.map((a) => {
                          const on = verified.includes(a.platform);
                          return (
                            <span key={a.platform} className="flex items-center gap-1.5" title={PLATFORM_LABEL[a.platform]}>
                              <PlatformLogo platform={a.platform} off={!on} />
                              <span className={cn("text-xs font-semibold", on ? "text-ink" : "text-slate")}>{compact(a.followers)}</span>
                            </span>
                          );
                        })}
                      </div>
                    </TD>
                    <TD>{r.location}</TD>
                    <TD className="text-right font-semibold">{r.collabs}</TD>
                    <TD>
                      <StatusBadge label={STATUS[s].label} tone={STATUS[s].tone} sub={s === "pending" && r.submitted ? `since ${fmtDate(r.submitted, false)}` : undefined} />
                    </TD>
                    <TActions>
                      {s === "pending" ? (
                        <Button size="sm" variant="success" onClick={() => approve(r)}>
                          Approve
                        </Button>
                      ) : null}
                      <Menu
                        items={[
                          { label: "View profile", onSelect: () => setSelectedId(r.id) },
                          { label: "Message", onSelect: () => setMessaging(r) },
                          ...(s === "pending"
                            ? [
                                {
                                  label: "Reject",
                                  danger: true,
                                  onSelect: () => {
                                    setSelectedId(r.id);
                                    setRejecting(true);
                                  },
                                },
                              ]
                            : [{ label: suspended[r.id] ? "Reactivate" : "Suspend", danger: !suspended[r.id], onSelect: () => toggleSuspend(r) }]),
                        ]}
                      />
                    </TActions>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      <Drawer
        open={!!selected}
        onClose={close}
        title={selected?.name ?? ""}
        sub={selected ? `${selected.handle} · ${selected.title}` : undefined}
        lead={selected ? <Avatar name={selected.name} size="lg" tone="brand" /> : undefined}
        footer={
          selected ? (
            <>
              <Button variant="secondary" size="compact" onClick={() => setMessaging(selected)}>
                Message
              </Button>
              {statusOf(selected) !== "pending" ? (
                <Button variant={suspended[selected.id] ? "success" : "softDanger"} size="compact" onClick={() => toggleSuspend(selected)}>
                  {suspended[selected.id] ? "Reactivate" : "Suspend"}
                </Button>
              ) : null}
            </>
          ) : undefined
        }
      >
        {selected ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{selected.collabs}</p>
                <p className="text-xs text-slate">collabs</p>
              </Card>
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{selected.onTime !== undefined ? `${selected.onTime}%` : "—"}</p>
                <p className="text-xs text-slate">posted on time</p>
              </Card>
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{compact(selected.accounts.reduce((s, a) => s + a.followers, 0))}</p>
                <p className="text-xs text-slate">followers</p>
              </Card>
            </div>

            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Standing</p>
            <Rows>
              <DetailRow label="Status" value={<StatusBadge label={STATUS[statusOf(selected)].label} tone={STATUS[statusOf(selected)].tone} />} />
              <DetailRow label="Location" value={selected.location} />
              {selected.since ? <DetailRow label="Member since" value={selected.since} /> : null}
              {selected.submitted ? <DetailRow label="Applied" value={fmtDate(selected.submitted)} /> : null}
            </Rows>

            {statusOf(selected) === "pending" ? (
              <div className="mt-5 rounded-tile bg-gold-tint p-4">
                {rejecting ? (
                  <>
                    <Textarea label="Reason (sent to the influencer)" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Linked account has no food content yet" rows={3} />
                    <div className="mt-3 flex justify-end gap-2">
                      <Button variant="ghost" size="compact" onClick={() => setRejecting(false)}>
                        Back
                      </Button>
                      <Button variant="destructive" size="compact" onClick={() => reject(selected)}>
                        Send back
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-ink">Waiting on your decision</p>
                    <div className="flex gap-2">
                      <Button variant="softDanger" size="compact" onClick={() => setRejecting(true)}>
                        Reject
                      </Button>
                      <Button variant="success" size="compact" onClick={() => approve(selected)}>
                        Approve
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {statusOf(selected) === "rejected" ? (
              <div className="mt-5 rounded-tile bg-coral-tint p-4">
                <p className="text-sm font-semibold text-ink">Sent back</p>
                {influencerNotes[selected.id] ? <p className="mt-1 text-sm text-ink/80">{influencerNotes[selected.id]}</p> : null}
                <div className="mt-3 flex justify-end">
                  <Button variant="success" size="compact" onClick={() => approve(selected)}>
                    Approve anyway
                  </Button>
                </div>
              </div>
            ) : null}

            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Linked accounts</p>
            <Rows>
              {selected.accounts.map((a) => {
                const on = verifiedFor(selected).includes(a.platform);
                return (
                  <div key={a.platform} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{PLATFORM_LABEL[a.platform]}</p>
                      <p className="truncate text-xs text-slate">
                        {a.handle ?? selected.handle} · {compact(a.followers)} followers
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={on ? "text-xs font-semibold text-green" : "text-xs text-slate"}>{on ? "Verified" : "Not verified"}</span>
                      <Switch checked={on} onChange={(v) => toggleVerified(selected, a.platform, v)} label={`${PLATFORM_LABEL[a.platform]} verified`} />
                    </div>
                  </div>
                );
              })}
            </Rows>
          </>
        ) : null}
      </Drawer>

      <MessageModal
        open={!!messaging}
        onClose={() => setMessaging(null)}
        to={messaging?.name ?? ""}
        onSend={(message) => {
          if (messaging) sendMessage("influencer", messaging.name, message);
          act("people", "Messaged influencer", `${messaging?.name} · "${message}"`, "info");
        }}
      />
    </Page>
  );
}
