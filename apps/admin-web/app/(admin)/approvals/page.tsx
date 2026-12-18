"use client";

import { useState } from "react";
import { Check, Globe, User, X } from "lucide-react";
import { mockCreator, mockOneTab } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { StatusBadge, type StatusTone } from "@/components/ui/StatusBadge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { Page } from "@/components/admin/Page";

// Feature 25: one approvals queue for influencer profiles and One-Tab pages. There's one
// of each in the current mock dataset (Sam Nakamura, Tang Sushie) — both already approved —
// so this renders from local state seeded off @sparkr/shared rather than a backend queue;
// approve/reject here only updates this page's own state, there's nowhere else for it to go yet.
type Approval = "approved" | "pending" | "rejected";
const STATUS_META: Record<Approval, { label: string; tone: StatusTone }> = {
  approved: { label: "Approved", tone: "success" },
  pending: { label: "In review", tone: "warning" },
  rejected: { label: "Changes needed", tone: "danger" },
};

export default function ApprovalsPage() {
  const toast = useToast();
  const [profileStatus, setProfileStatus] = useState<Approval>(mockCreator.approval);
  const [oneTabStatus, setOneTabStatus] = useState<Approval>(mockOneTab.status === "live" ? "approved" : mockOneTab.status === "in_review" ? "pending" : "rejected");

  const pendingCount = [profileStatus, oneTabStatus].filter((s) => s === "pending").length;

  return (
    <Page title="Approvals" description="Influencer profiles and One-Tab pages, from one queue (Feature 25).">

      <Card>
        <CardHeader>
          <CardTitle>Queue</CardTitle>
          <Badge label={pendingCount ? `${pendingCount} pending` : "Nothing pending"} tone={pendingCount ? "warning" : "success"} />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 rounded-lg border border-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
                <User size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold text-primary">{mockCreator.name}'s creator profile</p>
                <p className="mt-0.5 text-xs text-secondary">
                  {mockCreator.handle} · {mockCreator.title} · {mockCreator.city}, {mockCreator.region}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={STATUS_META[profileStatus].label} tone={STATUS_META[profileStatus].tone} className="mr-2" />
              {profileStatus !== "approved" ? (
                <Button
                  size="compact"
                  variant="success"
                  onClick={() => {
                    setProfileStatus("approved");
                    toast.showToast(`${mockCreator.name} approved`);
                  }}
                >
                  <Check size={14} /> Approve
                </Button>
              ) : null}
              {profileStatus !== "rejected" ? (
                <Button
                  size="compact"
                  variant="destructive"
                  onClick={() => {
                    setProfileStatus("rejected");
                    toast.showToast(`${mockCreator.name} sent back for changes`, "error");
                  }}
                >
                  <X size={14} /> Reject
                </Button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border border-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue">
                <Globe size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold text-primary">Tang Sushie's One-Tab page</p>
                <p className="mt-0.5 text-xs text-secondary">{mockOneTab.url}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={STATUS_META[oneTabStatus].label} tone={STATUS_META[oneTabStatus].tone} className="mr-2" />
              {oneTabStatus !== "approved" ? (
                <Button
                  size="compact"
                  variant="success"
                  onClick={() => {
                    setOneTabStatus("approved");
                    toast.showToast("Tang Sushie's One-Tab page approved");
                  }}
                >
                  <Check size={14} /> Approve
                </Button>
              ) : null}
              {oneTabStatus !== "rejected" ? (
                <Button
                  size="compact"
                  variant="destructive"
                  onClick={() => {
                    setOneTabStatus("rejected");
                    toast.showToast("Tang Sushie's One-Tab page sent back for changes", "error");
                  }}
                >
                  <X size={14} /> Reject
                </Button>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>About this queue</CardTitle>
        </CardHeader>
        <CardContent>
          <CardDescription>
            Every new influencer sign-up is blocked from using the app until approved here (slide 41). Every new One-Tab add-on request is approved here within 5 business days before
            Sparkr builds the page (slide 23). Approvals and rejections notify the business/influencer once the backend exists.
          </CardDescription>
        </CardContent>
      </Card>
    </Page>
  );
}
