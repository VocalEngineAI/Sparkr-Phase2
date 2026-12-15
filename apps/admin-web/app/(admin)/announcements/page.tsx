"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { mockAnnouncements } from "@sparkr/shared";
import type { Announcement, AnnouncementAudience } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";

const AUDIENCES: { key: AnnouncementAudience; label: string }[] = [
  { key: "business", label: "Business" },
  { key: "customer", label: "Customer" },
  { key: "influencer", label: "Influencer" },
];

let nextId = mockAnnouncements.length + 1;
const emptyDraft = () => ({ title: "", body: "", audiences: [] as AnnouncementAudience[] });

// Feature 24: posted at the top of the business, customer or influencer dashboard. Seeded
// from @sparkr/shared's mockAnnouncements; create/toggle/delete only updates this page's
// own state until a backend exists to actually surface these on the mobile apps' bands.
export default function AnnouncementsPage() {
  const toast = useToast();
  const [items, setItems] = useState(mockAnnouncements);
  const [draft, setDraft] = useState(emptyDraft());

  const toggleAudience = (a: AnnouncementAudience) =>
    setDraft((d) => ({ ...d, audiences: d.audiences.includes(a) ? d.audiences.filter((x) => x !== a) : [...d.audiences, a] }));

  const create = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.body.trim() || draft.audiences.length === 0) return;
    const item: Announcement = {
      id: `an_${nextId++}`,
      title: draft.title.trim(),
      body: draft.body.trim(),
      audiences: draft.audiences,
      start: new Date().toISOString().slice(0, 10),
      active: true,
    };
    setItems((list) => [item, ...list]);
    setDraft(emptyDraft());
    toast.showToast("Announcement posted");
  };

  const toggleActive = (id: string) =>
    setItems((list) =>
      list.map((a) => {
        if (a.id !== id) return a;
        toast.showToast(a.active ? "Announcement taken down" : "Announcement posted", a.active ? "error" : "success");
        return { ...a, active: !a.active };
      })
    );
  const remove = (id: string) => {
    setItems((list) => list.filter((a) => a.id !== id));
    toast.showToast("Announcement deleted", "error");
  };

  return (
    <div className="flex flex-col admin-section-gap">
      <div>
        <h1 className="admin-title font-bold text-primary">Announcements</h1>
        <p className="mt-1 text-sm text-secondary">Posted at the top of the business, customer or influencer dashboard (Feature 24).</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New announcement</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={create} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Title
              <input
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="New: Events & Tickets"
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Message
              <textarea
                value={draft.body}
                onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
                rows={2}
                placeholder="What's new, and why it matters."
                className="rounded-lg border border-subtle bg-card px-3 py-2 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
            <div>
              <p className="mb-1.5 text-sm font-medium text-primary">Show on</p>
              <div className="flex flex-wrap gap-2">
                {AUDIENCES.map((a) => {
                  const on = draft.audiences.includes(a.key);
                  return (
                    <button
                      key={a.key}
                      type="button"
                      onClick={() => toggleAudience(a.key)}
                      className={`min-h-9 rounded-full border px-3 text-sm font-medium transition-colors ${on ? "border-brand-blue bg-brand-blue text-white" : "border-subtle bg-card text-secondary"}`}
                    >
                      {a.label}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <Button type="submit" disabled={!draft.title.trim() || !draft.body.trim() || draft.audiences.length === 0}>
                <Plus size={16} /> Post announcement
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All announcements</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-subtle">
            {items.map((a) => (
              <div key={a.id} className="flex flex-col gap-3 admin-card-pad sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-primary">{a.title}</p>
                    {a.audiences.map((aud) => (
                      <Badge key={aud} label={aud} tone="info" />
                    ))}
                  </div>
                  <p className="mt-1 text-sm text-secondary">{a.body}</p>
                  <p className="mt-1 text-xs text-secondary">
                    {a.start}
                    {a.end ? ` – ${a.end}` : " – ongoing"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <Switch checked={a.active} onChange={() => toggleActive(a.id)} label={`${a.title} active`} />
                  <Button size="sm" variant="outline" onClick={() => remove(a.id)} aria-label={`Delete ${a.title}`}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
