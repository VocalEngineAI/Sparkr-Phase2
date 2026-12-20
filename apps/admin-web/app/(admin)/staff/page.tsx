"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { mockStaff, type StaffMember, type StaffRole } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { useAuth } from "@/lib/auth-context";
import { useQueryFlag } from "@/lib/query";
import { Page } from "@/components/admin/Page";
import { Card, Rows, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { Menu } from "@/components/ui/Menu";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";

const ROLES: { key: StaffRole; label: string; can: string }[] = [
  { key: "owner", label: "Owner", can: "Everything, including staff, roles, fees and feature control." },
  { key: "admin", label: "Admin", can: "Approvals, moderation, campaigns, events, featured spots, announcements, coupons." },
  { key: "support", label: "Support", can: "People pages, approvals, disputes and moderation. No money or settings." },
  { key: "finance", label: "Finance", can: "Payments, fees and pricing, coupons, reports. No moderation." },
];
const ROLE_TONE: Record<StaffRole, "info" | "gold" | "success" | "neutral"> = { owner: "gold", admin: "info", support: "success", finance: "neutral" };

let nextId = mockStaff.length + 1;
const emptyDraft = () => ({ name: "", email: "", role: "support" as StaffRole });

// Slide 58's role-based access: who is on the Sparkr team and what each role can do.
export default function StaffPage() {
  const { act } = useAdmin();
  const { admin } = useAuth();
  const [staff, setStaff] = useState(mockStaff);
  const [draft, setDraft] = useState(emptyDraft());
  const [open, setOpen] = useQueryFlag("invite");
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const isOpen = open || inviting;

  const close = () => {
    setOpen();
    setInviting(false);
    setDraft(emptyDraft());
  };

  const canInvite = draft.name.trim() && /\S+@\S+\.\S+/.test(draft.email);

  const invite = (e: FormEvent) => {
    e.preventDefault();
    if (!canInvite) return;
    const member: StaffMember = { id: `st_${nextId++}`, name: draft.name.trim(), email: draft.email.trim(), role: draft.role, lastActive: "Invite just sent", status: "invited" };
    setStaff((list) => [...list, member]);
    act("staff", "Invited staff member", `${member.name} · ${ROLES.find((r) => r.key === member.role)?.label}`);
    close();
  };
  const changeRole = (m: StaffMember, role: StaffRole) => {
    setStaff((list) => list.map((x) => (x.id === m.id ? { ...x, role } : x)));
    act("staff", "Changed role", `${m.name} · ${ROLES.find((r) => r.key === role)?.label}`);
  };
  const resend = (m: StaffMember) => act("staff", "Resent invite", m.email, "info");
  const confirmRemove = () => {
    if (!removing) return;
    setStaff((list) => list.filter((x) => x.id !== removing.id));
    act("staff", "Removed staff member", removing.name, "error");
  };

  const active = staff.filter((s) => s.status === "active").length;

  return (
    <Page
      title="Staff & Roles"
      action={
        <Button onClick={() => setInviting(true)}>
          <Plus size={16} /> Invite
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Team" value={staff.length} />
        <StatTile label="Owners" value={staff.filter((s) => s.role === "owner").length} />
        <StatTile label="Signed in as" value={admin?.name ?? "—"} />
      </div>

      <Card flush>
        <Table>
          <THead>
            <TR>
              <TH sticky>Member</TH>
              <TH>Role</TH>
              <TH>Last active</TH>
              <TH>Status</TH>
              <TH />
            </TR>
          </THead>
          <TBody>
            {staff.map((m) => (
              <TR key={m.id}>
                <TD sticky>
                  <div className="flex items-center gap-3">
                    <Avatar name={m.name} tone={m.role === "owner" ? "brand" : "tint"} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{m.name}</p>
                      <p className="truncate text-xs text-slate">{m.email}</p>
                    </div>
                  </div>
                </TD>
                <TD>
                  <Badge label={ROLES.find((r) => r.key === m.role)?.label ?? m.role} tone={ROLE_TONE[m.role]} />
                </TD>
                <TD className="whitespace-nowrap text-slate">{m.lastActive}</TD>
                <TD>
                  <StatusBadge label={m.status === "active" ? "Active" : "Invited"} tone={m.status === "active" ? "success" : "warning"} />
                </TD>
                <TActions>
                  <Menu
                    items={[
                      ...ROLES.filter((r) => r.key !== m.role).map((r) => ({ label: `Make ${r.label}`, onSelect: () => changeRole(m, r.key) })),
                      ...(m.status === "invited" ? [{ label: "Resend invite", onSelect: () => resend(m) }] : []),
                      { label: "Remove", danger: true, onSelect: () => setRemoving(m), disabled: m.role === "owner" && staff.filter((s) => s.role === "owner").length === 1 },
                    ]}
                  />
                </TActions>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>

      <Section label="What each role can do">
        <Card flush className="px-5 sm:px-6">
          <Rows>
            {ROLES.map((r) => (
              <div key={r.key} className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:gap-6">
                <div className="w-28 shrink-0">
                  <Badge label={r.label} tone={ROLE_TONE[r.key]} />
                </div>
                <p className="text-sm text-ink/85">{r.can}</p>
              </div>
            ))}
          </Rows>
        </Card>
      </Section>

      <Modal
        open={isOpen}
        onClose={close}
        title="Invite to the team"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form="invite-form" disabled={!canInvite}>
              Send invite
            </Button>
          </>
        }
      >
        <form id="invite-form" onSubmit={invite} className="flex flex-col gap-5">
          <Input label="Name" required value={draft.name} onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))} placeholder="e.g. Alex Kim" autoFocus />
          <Input label="Work email" required type="email" value={draft.email} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} placeholder="e.g. alex@sparkr.app" />
          <Select label="Role" value={draft.role} onChange={(e) => setDraft((d) => ({ ...d, role: e.target.value as StaffRole }))}>
            {ROLES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </Select>
        </form>
      </Modal>

      <ConfirmModal open={!!removing} onClose={() => setRemoving(null)} onConfirm={confirmRemove} title="Remove from the team?" body={<>{removing?.name} loses access to the admin panel straight away.</>} confirmLabel="Remove" danger />
    </Page>
  );
}
