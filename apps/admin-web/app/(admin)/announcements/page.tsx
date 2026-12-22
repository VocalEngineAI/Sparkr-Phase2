"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { mockAnnouncements, type Announcement } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { useQueryFlag } from "@/lib/query";
import { fmtDate, todayIso } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";
import { Menu } from "@/components/ui/Menu";
import { Modal } from "@/components/ui/Modal";

let nextId = mockAnnouncements.length + 1;
const emptyDraft = () => ({ title: "", body: "", end: "", image: "" });

// Feature 24: notices posted at the top of a dashboard. Today that's only the customer
// app's Discover screen (AnnouncementBanner) — business/influencer don't have one built yet,
// so every announcement targets "customer" and the image here IS the banner photo shown
// there, not a separate illustration.
export default function AnnouncementsPage() {
  const { act } = useAdmin();
  const [items, setItems] = useState(mockAnnouncements);
  const [draft, setDraft] = useState(emptyDraft());
  const [open, setOpen] = useQueryFlag("new");
  const [creating, setCreating] = useState(false);
  const isOpen = open || creating;

  const close = () => {
    setOpen();
    setCreating(false);
    setDraft(emptyDraft());
  };

  const canPost = draft.title.trim() && draft.body.trim();

  const create = (e: FormEvent) => {
    e.preventDefault();
    if (!canPost) return;
    const item: Announcement = {
      id: `an_${nextId++}`,
      title: draft.title.trim(),
      body: draft.body.trim(),
      audiences: ["customer"],
      start: todayIso(),
      end: draft.end || undefined,
      active: true,
      image: draft.image.trim() || undefined,
    };
    setItems((list) => [item, ...list]);
    act("announcements", "Posted announcement", item.title);
    close();
  };

  const toggleActive = (a: Announcement) => {
    setItems((list) => list.map((x) => (x.id === a.id ? { ...x, active: !x.active } : x)));
    act("announcements", a.active ? "Took down announcement" : "Posted announcement", a.title, a.active ? "error" : "success");
  };
  const remove = (a: Announcement) => {
    setItems((list) => list.filter((x) => x.id !== a.id));
    act("announcements", "Deleted announcement", a.title, "error");
  };

  const live = items.filter((a) => a.active);

  return (
    <Page
      title="Announcements"
      action={
        <Button onClick={() => setCreating(true)}>
          <Plus size={16} /> New announcement
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Live on customer app" value={live.length} />
        <StatTile label="With a banner photo" value={live.filter((a) => a.image).length} />
        <StatTile label="Total" value={items.length} />
      </div>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            action={
              <Button variant="secondary" size="compact" onClick={() => setCreating(true)}>
                <Plus size={16} /> New announcement
              </Button>
            }
          >
            No announcements yet.
          </EmptyState>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((a) => (
            <Card key={a.id} className={a.active ? undefined : "opacity-70"}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 gap-3">
                  {a.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.image} alt="" className="h-14 w-14 shrink-0 rounded-tile object-cover" />
                  ) : null}
                  <div className="min-w-0">
                  <p className="text-base font-bold text-ink">{a.title}</p>
                  <p className="mt-1.5 text-[15px] leading-6 text-ink/85">{a.body}</p>
                  <p className="mt-2 text-xs text-slate">
                    {fmtDate(a.start)} – {a.end ? fmtDate(a.end) : "until taken down"}
                  </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <StatusBadge label={a.active ? "Live" : "Off"} tone={a.active ? "success" : "neutral"} />
                  <Switch checked={a.active} onChange={() => toggleActive(a)} label={`${a.title} live`} />
                  <Menu items={[{ label: "Delete", danger: true, onSelect: () => remove(a) }]} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={isOpen}
        onClose={close}
        title="New announcement"
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form="announcement-form" disabled={!canPost}>
              Post
            </Button>
          </>
        }
      >
        <form id="announcement-form" onSubmit={create} className="flex flex-col gap-5">
          <Input label="Title" required value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="e.g. New: Events & Tickets" autoFocus />
          <Textarea label="Message" required value={draft.body} onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))} rows={3} placeholder="e.g. Sell tickets to your next event from Bookings" hint={`${draft.body.length}/160`} maxLength={160} />
          <Input
            label="Banner photo URL"
            value={draft.image}
            onChange={(e) => setDraft((d) => ({ ...d, image: e.target.value }))}
            placeholder="https://…"
            hint="This is the photo shown in the customer app's banner carousel — without one it falls back to the default banner."
          />
          {draft.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={draft.image} alt="" className="h-28 w-full rounded-tile object-cover" />
          ) : null}
          <Input label="Take down on" value={draft.end} onChange={(e) => setDraft((d) => ({ ...d, end: e.target.value }))} type="date" min={todayIso()} className="sm:w-64" />
        </form>
      </Modal>
    </Page>
  );
}
