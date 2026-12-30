"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import {
  mockAuditLog,
  mockCreator,
  mockCreatorDisputes,
  mockInfluencerApplications,
  mockOneTabRequests,
  mockWalletDues,
  type AuditArea,
  type AuditEntry,
  type CreatorDispute,
  type WalletDue,
} from "@sparkr/shared";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/Toast";
import { nowTime, todayIso } from "@/lib/format";

// The bits of admin state more than one page reads: the approvals queue (Approvals,
// Influencers, Businesses, Overview, the bell), disputes and unpaid campaigns (their pages +
// Overview), suspensions (People pages), and the audit log every action appends to. Local
// React state only — there's no backend to persist to yet, same as both mobile apps.
export type Approval = "pending" | "approved" | "rejected";
export type OneTabStatus = "pending" | "approved" | "rejected" | "live";

export type MessageAudience = "business" | "influencer";
/** One message Sparkr staff sent out, so it shows up in the Messages page no matter which
 *  page's "Message …" button sent it. */
export type SentMessage = {
  id: string;
  audience: MessageAudience;
  to: string;
  body: string;
  by: string;
  date: string;
  time: string;
};

type AdminContextValue = {
  audit: AuditEntry[];
  /** Records an admin action in the audit log and confirms it with a toast in one go. */
  act: (area: AuditArea, action: string, target: string, tone?: "success" | "error" | "info") => void;

  influencerApprovals: Record<string, Approval>;
  influencerNotes: Record<string, string>;
  setInfluencerApproval: (id: string, status: Approval, note?: string) => void;
  /** Platforms admin has verified per influencer (slide 41) — only these show campaigns. */
  verifiedPlatforms: Record<string, string[]>;
  setPlatformVerified: (influencerId: string, platform: string, verified: boolean) => void;

  oneTabApprovals: Record<string, OneTabStatus>;
  setOneTabApproval: (id: string, status: OneTabStatus) => void;

  suspended: Record<string, boolean>;
  setSuspended: (id: string, value: boolean) => void;

  disputes: CreatorDispute[];
  updateDispute: (id: string, patch: Partial<CreatorDispute>) => void;

  dues: WalletDue[];
  removeDue: (id: string) => void;

  messages: SentMessage[];
  /** Records a message in the Messages log — every "Message …" button across the panel
   *  calls this alongside its own `act()` so there's one place to see everything sent out. */
  sendMessage: (audience: MessageAudience, to: string, body: string) => void;
};

const AdminContext = createContext<AdminContextValue | undefined>(undefined);

let nextAuditId = 1000;
let nextMessageId = 1000;

export function AdminProvider({ children }: { children: ReactNode }) {
  const { admin } = useAuth();
  const toast = useToast();

  const [audit, setAudit] = useState<AuditEntry[]>(mockAuditLog);
  const [influencerApprovals, setInfluencerApprovals] = useState<Record<string, Approval>>(() => ({
    creator: mockCreator.approval,
    ...Object.fromEntries(mockInfluencerApplications.map((a) => [a.id, a.status])),
  }));
  const [influencerNotes, setInfluencerNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(mockInfluencerApplications.filter((a) => a.note).map((a) => [a.id, a.note as string]))
  );
  // Seeded from mockCreator.accounts so admin starts in sync with what the influencer app's
  // own eligibility check (apps/business-app's eligibility() in components/influencer/common.tsx)
  // already reads and enforces — a campaign's Apply step is blocked until its platform is
  // verified there. Like Feature Control above, flipping this switch only updates admin's own
  // view until a real backend exists to push the change back into the influencer app.
  const [verifiedPlatforms, setVerifiedPlatforms] = useState<Record<string, string[]>>(() => ({
    creator: mockCreator.accounts.filter((a) => a.status === "verified").map((a) => a.platform),
    ...Object.fromEntries(mockInfluencerApplications.map((a) => [a.id, a.accounts.filter((x) => x.verified).map((x) => x.platform)])),
  }));
  const [oneTabApprovals, setOneTabApprovals] = useState<Record<string, OneTabStatus>>(() => Object.fromEntries(mockOneTabRequests.map((r) => [r.id, r.status])));
  const [suspended, setSuspendedMap] = useState<Record<string, boolean>>({ pl_glow_nail_bar: true });
  const [disputes, setDisputes] = useState<CreatorDispute[]>(mockCreatorDisputes);
  const [dues, setDues] = useState<WalletDue[]>(mockWalletDues);
  const [messages, setMessages] = useState<SentMessage[]>(() => [
    { id: "msg_1", audience: "business", to: "Kenny Moy · Tang Sushie", body: "Reminder: your Omakase Night campaign payout to Sam Nakamura is due in 24 hours.", by: "Jordan Lee", date: "2026-12-19", time: "3:40 PM" },
    { id: "msg_2", audience: "influencer", to: "Sam Nakamura", body: "Your profile has been approved — welcome to Sparkr!", by: "Jordan Lee", date: "2026-12-18", time: "11:02 AM" },
    { id: "msg_3", audience: "business", to: "Bella Nails & Lash", body: "Your One-Tab page request is in review, we'll follow up within 5 business days.", by: "Marco Silva", date: "2026-12-17", time: "9:15 AM" },
  ]);

  const sendMessage = useCallback<AdminContextValue["sendMessage"]>(
    (audience, to, body) => {
      setMessages((list) => [{ id: `msg_${nextMessageId++}`, audience, to, body, by: admin?.name ?? "Sparkr admin", date: todayIso(), time: nowTime() }, ...list]);
    },
    [admin?.name]
  );

  const act = useCallback<AdminContextValue["act"]>(
    (area, action, target, tone = "success") => {
      setAudit((list) => [{ id: `au_${nextAuditId++}`, area, action, target, by: admin?.name ?? "Sparkr admin", date: todayIso(), time: nowTime() }, ...list]);
      toast.show(`${action}: ${target}`, tone);
    },
    [admin?.name, toast]
  );

  const value = useMemo<AdminContextValue>(
    () => ({
      audit,
      act,
      influencerApprovals,
      influencerNotes,
      setInfluencerApproval: (id, status, note) => {
        setInfluencerApprovals((m) => ({ ...m, [id]: status }));
        if (note !== undefined) setInfluencerNotes((m) => ({ ...m, [id]: note }));
      },
      verifiedPlatforms,
      setPlatformVerified: (id, platform, verified) =>
        setVerifiedPlatforms((m) => {
          const cur = m[id] ?? [];
          return { ...m, [id]: verified ? Array.from(new Set([...cur, platform])) : cur.filter((p) => p !== platform) };
        }),
      oneTabApprovals,
      setOneTabApproval: (id, status) => setOneTabApprovals((m) => ({ ...m, [id]: status })),
      suspended,
      setSuspended: (id, v) => setSuspendedMap((m) => ({ ...m, [id]: v })),
      disputes,
      updateDispute: (id, patch) => setDisputes((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d))),
      dues,
      removeDue: (id) => setDues((list) => list.filter((d) => d.id !== id)),
      messages,
      sendMessage,
    }),
    [audit, act, influencerApprovals, influencerNotes, verifiedPlatforms, oneTabApprovals, suspended, disputes, dues, messages, sendMessage]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used within AdminProvider");
  return ctx;
}

/** The items the Overview, the bell and the sidebar all count as "needs attention". */
export function useAttention() {
  const { influencerApprovals, oneTabApprovals, disputes, dues } = useAdmin();
  const pendingInfluencers = mockInfluencerApplications.filter((a) => influencerApprovals[a.id] === "pending");
  const pendingOneTab = mockOneTabRequests.filter((r) => oneTabApprovals[r.id] === "pending");
  const openDisputes = disputes.filter((d) => d.status !== "resolved");
  return {
    pendingInfluencers,
    pendingOneTab,
    approvals: pendingInfluencers.length + pendingOneTab.length,
    openDisputes,
    dues,
    total: pendingInfluencers.length + pendingOneTab.length + openDisputes.length + dues.length,
  };
}
