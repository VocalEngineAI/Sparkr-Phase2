"use client";

import { useState } from "react";
import { mockInfluencerApplications, mockOneTabRequests, mockPlaces } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { compact, fmtDate, PLATFORM_LABEL } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card, Rows, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge, type Tone } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Field";
import { PlatformLogo } from "@/components/ui/PlatformLogo";

type Tab = "pending" | "done";
type Rejecting = { kind: "influencer" | "onetab"; id: string; name: string } | null;

const ONE_TAB_TONE: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Pending", tone: "warning" },
  approved: { label: "Approved · setting up", tone: "info" },
  live: { label: "Live", tone: "success" },
  rejected: { label: "Sent back", tone: "danger" },
};

// Feature 25: one queue for influencer sign-ups (slide 41) and One-Tab page requests
// (slide 23). Decisions land in the shared admin state, so Influencers, Businesses and the
// Overview all reflect them.
export default function ApprovalsPage() {
  const { influencerApprovals, influencerNotes, setInfluencerApproval, oneTabApprovals, setOneTabApproval, act } = useAdmin();
  const [tab, setTab] = useState<Tab>("pending");
  const [rejecting, setRejecting] = useState<Rejecting>(null);
  const [reason, setReason] = useState("");

  const pendingInfluencers = mockInfluencerApplications.filter((a) => influencerApprovals[a.id] === "pending");
  const pendingOneTab = mockOneTabRequests.filter((r) => oneTabApprovals[r.id] === "pending");
  const doneInfluencers = mockInfluencerApplications.filter((a) => influencerApprovals[a.id] !== "pending");
  const doneOneTab = mockOneTabRequests.filter((r) => oneTabApprovals[r.id] !== "pending");
  const pendingCount = pendingInfluencers.length + pendingOneTab.length;

  const approveInfluencer = (id: string, name: string, handle: string) => {
    setInfluencerApproval(id, "approved");
    act("approvals", "Approved influencer profile", `${name} · ${handle}`);
  };
  const approveOneTab = (id: string, business: string) => {
    setOneTabApproval(id, "approved");
    act("approvals", "Approved One-Tab page", business);
  };
  const markLive = (id: string, business: string) => {
    setOneTabApproval(id, "live");
    act("approvals", "One-Tab page set live", business);
  };
  const confirmReject = () => {
    if (!rejecting) return;
    if (rejecting.kind === "influencer") {
      setInfluencerApproval(rejecting.id, "rejected", reason.trim() || undefined);
      act("approvals", "Sent influencer profile back", rejecting.name, "error");
    } else {
      setOneTabApproval(rejecting.id, "rejected");
      act("approvals", "Sent One-Tab request back", rejecting.name, "error");
    }
    setRejecting(null);
    setReason("");
  };

  const logoFor = (placeId: string) => mockPlaces.find((p) => p.id === placeId || (placeId === "biz_tang_sushie" && p.id === mockPlaces[0].id))?.logo;

  return (
    <Page title="Approvals">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Waiting" value={pendingCount} tone={pendingCount ? "brand" : "white"} />
        <StatTile label="Influencer profiles" value={pendingInfluencers.length} />
        <StatTile label="One-Tab pages" value={pendingOneTab.length} />
        <StatTile label="Decided" value={doneInfluencers.length + doneOneTab.length} />
      </div>

      <Tabs<Tab>
        items={[
          { key: "pending", label: "Pending", count: pendingCount },
          { key: "done", label: "Decided", count: doneInfluencers.length + doneOneTab.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "pending" ? (
        pendingCount === 0 ? (
          <Card>
            <EmptyState>Nothing waiting for approval.</EmptyState>
          </Card>
        ) : (
          <>
            {pendingInfluencers.length ? (
              <Section label="Influencer profiles">
                <div className="flex flex-col gap-3">
                  {pendingInfluencers.map((a) => (
                    <Card key={a.id}>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <Avatar name={a.name} size="lg" tone="gold" />
                          <div className="min-w-0">
                            <p className="text-base font-bold text-ink">
                              {a.name} <span className="font-medium text-slate">{a.handle}</span>
                            </p>
                            <p className="text-sm text-slate">
                              {a.title} · {a.city}, {a.region}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-3">
                              {a.accounts.map((x) => (
                                <span key={x.platform} className="flex items-center gap-1.5" title={PLATFORM_LABEL[x.platform]}>
                                  <PlatformLogo platform={x.platform} />
                                  <span className="text-xs font-semibold text-ink">{compact(x.followers)}</span>
                                </span>
                              ))}
                            </div>
                            <p className="mt-2 text-xs text-slate">
                              Applied {fmtDate(a.submitted)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button variant="softDanger" size="compact" onClick={() => setRejecting({ kind: "influencer", id: a.id, name: `${a.name} · ${a.handle}` })}>
                            Reject
                          </Button>
                          <Button variant="success" size="compact" onClick={() => approveInfluencer(a.id, a.name, a.handle)}>
                            Approve
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </Section>
            ) : null}

            {pendingOneTab.length ? (
              <Section label="One-Tab pages">
                <div className="flex flex-col gap-3">
                  {pendingOneTab.map((r) => (
                    <Card key={r.id}>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <Avatar name={r.business} src={logoFor(r.placeId)} square size="lg" />
                          <div className="min-w-0">
                            <p className="text-base font-bold text-ink">{r.business}</p>
                            <p className="text-sm font-medium text-deep-blue">{r.requestedUrl}</p>
                            <p className="mt-1 text-sm text-slate">{r.summary}</p>
                            <p className="mt-2 text-xs text-slate">
                              {r.nfcTags} NFC tags to mail · requested {fmtDate(r.submitted)}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button variant="softDanger" size="compact" onClick={() => setRejecting({ kind: "onetab", id: r.id, name: r.business })}>
                            Reject
                          </Button>
                          <Button variant="success" size="compact" onClick={() => approveOneTab(r.id, r.business)}>
                            Approve
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </Section>
            ) : null}
          </>
        )
      ) : doneInfluencers.length + doneOneTab.length === 0 ? (
        <Card>
          <EmptyState>Nothing decided yet.</EmptyState>
        </Card>
      ) : (
        <>
          {doneInfluencers.length ? (
            <Section label="Influencer profiles">
              <Card flush>
                <Rows className="px-5 sm:px-6">
                  {doneInfluencers.map((a) => {
                    const s = influencerApprovals[a.id];
                    return (
                      <div key={a.id} className="flex items-center gap-3 py-3.5">
                        <Avatar name={a.name} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">
                            {a.name} <span className="font-normal text-slate">{a.handle}</span>
                          </p>
                          <p className="truncate text-xs text-slate">Influencer profile{influencerNotes[a.id] ? ` · ${influencerNotes[a.id]}` : ""}</p>
                        </div>
                        <StatusBadge label={s === "approved" ? "Approved" : "Sent back"} tone={s === "approved" ? "success" : "danger"} />
                        {s === "rejected" ? (
                          <Button size="sm" variant="secondary" onClick={() => approveInfluencer(a.id, a.name, a.handle)}>
                            Approve
                          </Button>
                        ) : null}
                      </div>
                    );
                  })}
                </Rows>
              </Card>
            </Section>
          ) : null}

          {doneOneTab.length ? (
            <Section label="One-Tab pages">
              <Card flush>
                <Rows className="px-5 sm:px-6">
                  {doneOneTab.map((r) => {
                    const s = oneTabApprovals[r.id];
                    return (
                      <div key={r.id} className="flex items-center gap-3 py-3.5">
                        <Avatar name={r.business} src={logoFor(r.placeId)} square />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{r.business}</p>
                          <p className="truncate text-xs text-slate">One-Tab page · {r.requestedUrl}</p>
                        </div>
                        <StatusBadge label={ONE_TAB_TONE[s].label} tone={ONE_TAB_TONE[s].tone} />
                        {s === "approved" ? (
                          <Button size="sm" onClick={() => markLive(r.id, r.business)}>
                            Mark live
                          </Button>
                        ) : s === "rejected" ? (
                          <Button size="sm" variant="secondary" onClick={() => approveOneTab(r.id, r.business)}>
                            Approve
                          </Button>
                        ) : null}
                      </div>
                    );
                  })}
                </Rows>
              </Card>
            </Section>
          ) : null}
        </>
      )}

      <Modal
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        title={rejecting ? `Send back ${rejecting.kind === "influencer" ? "profile" : "request"}` : ""}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmReject}>
              Send back
            </Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-slate">{rejecting?.name}</p>
        <Textarea label="Reason (they'll see this)" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="e.g. Please link a second platform" autoFocus />
      </Modal>
    </Page>
  );
}
