"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { mockBusinessPosts, mockCreatorCampaigns, mockCreatorDisputes, mockEvents, mockVouchers } from "@sparkr/shared";
import type { CreatorDispute } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Button, TrashButton } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { Page } from "@/components/admin/Page";

const DISPUTE_TONE: Record<CreatorDispute["status"], StatusTone> = {
  open: "danger",
  under_review: "warning",
  resolved: "success",
};
const DISPUTE_LABEL: Record<CreatorDispute["status"], string> = {
  open: "Open",
  under_review: "Under review",
  resolved: "Resolved",
};

// Feature 24: disputes raised by a business/influencer, plus moderation of campaigns,
// business posts, vouchers and events. Disputes come from @sparkr/shared's
// mockCreatorDisputes; moderation lists real content from across the mock dataset
// (14 campaigns spanning several businesses, Tang Sushie's own posts/vouchers/events).
// Every action here (advance a dispute, remove/pause/cancel an item) only updates this
// page's own state until a backend exists to actually take content down.
export default function DisputesPage() {
  const toast = useToast();
  const [disputes, setDisputes] = useState(mockCreatorDisputes);
  const [removedCampaigns, setRemovedCampaigns] = useState<string[]>([]);
  const [removedPosts, setRemovedPosts] = useState<string[]>([]);
  const [pausedVouchers, setPausedVouchers] = useState<string[]>([]);
  const [cancelledEvents, setCancelledEvents] = useState<string[]>([]);

  const openCount = disputes.filter((d) => d.status !== "resolved").length;

  const advanceDispute = (id: string) => {
    setDisputes((list) =>
      list.map((d) => {
        if (d.id !== id) return d;
        const next: CreatorDispute["status"] = d.status === "open" ? "under_review" : "resolved";
        toast.showToast(`${d.campaignTitle} marked ${DISPUTE_LABEL[next].toLowerCase()}`);
        return { ...d, status: next };
      })
    );
  };

  const campaigns = mockCreatorCampaigns.filter((c) => !removedCampaigns.includes(c.id));
  const posts = mockBusinessPosts.filter((p) => !removedPosts.includes(p.id));

  return (
    <Page title="Disputes & Moderation" description="Disputes raised by a business or influencer, plus moderation of campaigns, posts, vouchers and events (Feature 24).">

      <Card>
        <CardHeader>
          <CardTitle>Disputes</CardTitle>
          <Badge label={`${openCount} open`} tone={openCount ? "danger" : "success"} />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {disputes.map((d) => (
            <div key={d.id} className="flex flex-col gap-3 rounded-lg border border-subtle p-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-sm font-semibold text-primary">{d.reason}</p>
                  <StatusBadge label={DISPUTE_LABEL[d.status]} tone={DISPUTE_TONE[d.status]} />
                </div>
                <p className="mt-1 text-xs text-secondary">
                  {d.business} · {d.campaignTitle} · opened {d.opened}
                </p>
                <p className="mt-2 text-sm text-primary">{d.detail}</p>
                {d.resolution ? <p className="mt-2 text-sm text-success">Resolution: {d.resolution}</p> : null}
              </div>
              {d.status !== "resolved" ? (
                <Button size="compact" variant="success" onClick={() => advanceDispute(d.id)} className="shrink-0">
                  <Check size={14} /> {d.status === "open" ? "Mark under review" : "Mark resolved"}
                </Button>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Campaigns</CardTitle>
          <span className="text-sm text-secondary">{campaigns.length} live</span>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH sticky>Campaign</TH>
                <TH>Business</TH>
                <TH>Category</TH>
                <TH>Type</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {campaigns.map((c) => (
                <TR key={c.id}>
                  <TD sticky className="font-semibold">
                    {c.title}
                  </TD>
                  <TD className="text-secondary">{c.business}</TD>
                  <TD className="text-secondary">{c.category}</TD>
                  <TD className="text-secondary">{c.type === "paid" ? `$${c.payment} paid` : "Barter"}</TD>
                  <TActions>
                    <TrashButton
                      aria-label={`Remove ${c.title}`}
                      onClick={() => {
                        setRemovedCampaigns((l) => [...l, c.id]);
                        toast.showToast(`${c.title} removed`, "error");
                      }}
                    />
                  </TActions>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Business posts</CardTitle>
          <span className="text-sm text-secondary">{posts.length} live</span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-subtle">
            {posts.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-4 admin-card-pad">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-primary">{p.caption}</p>
                  <p className="mt-0.5 text-xs text-secondary">
                    Tang Sushie · {p.kind} · {p.likes} likes
                  </p>
                </div>
                <TrashButton
                  aria-label="Remove post"
                  onClick={() => {
                    setRemovedPosts((l) => [...l, p.id]);
                    toast.showToast("Post removed", "error");
                  }}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Vouchers</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-subtle">
            {mockVouchers.map((v) => {
              const paused = pausedVouchers.includes(v.id) || v.status === "paused";
              return (
                <div key={v.id} className="flex items-center justify-between gap-4 admin-card-pad">
                  <div>
                    <p className="text-sm font-semibold text-primary">{v.title}</p>
                    <p className="mt-0.5 text-xs text-secondary">Tang Sushie · {v.sold} sold</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge label={paused ? "Paused" : "Active"} tone={paused ? "warning" : "success"} />
                    {!paused ? (
                      <Button
                        size="compact"
                        onClick={() => {
                          setPausedVouchers((l) => [...l, v.id]);
                          toast.showToast(`${v.title} paused`, "error");
                        }}
                      >
                        Pause
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Events</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-subtle">
            {mockEvents.map((e) => {
              const cancelled = cancelledEvents.includes(e.id) || e.status === "cancelled";
              return (
                <div key={e.id} className="flex items-center justify-between gap-4 admin-card-pad">
                  <div>
                    <p className="text-sm font-semibold text-primary">{e.title}</p>
                    <p className="mt-0.5 text-xs text-secondary">
                      Tang Sushie · {e.when} · {e.ticketsSold}/{e.ticketsTotal} sold
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge
                      label={cancelled ? "Cancelled" : e.status}
                      tone={cancelled ? "danger" : e.status === "published" ? "success" : "neutral"}
                    />
                    {!cancelled && e.status === "published" ? (
                      <Button
                        size="compact"
                        variant="destructive"
                        onClick={() => {
                          setCancelledEvents((l) => [...l, e.id]);
                          toast.showToast(`${e.title} cancelled`, "error");
                        }}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </Page>
  );
}
