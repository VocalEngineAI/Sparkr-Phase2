"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { BANNER_IMAGES, mockAnnouncements, type Announcement, type AnnouncementAudience } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { useQueryFlag } from "@/lib/query";
import { fmtDate, todayIso } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Chips } from "@/components/ui/Chips";
import { Switch } from "@/components/ui/Switch";
import { Tabs } from "@/components/ui/Tabs";
import { Menu } from "@/components/ui/Menu";
import { Modal } from "@/components/ui/Modal";

let nextId = mockAnnouncements.length + 1;
const emptyDraft = () => ({ end: "", image: "", audience: "customer" as AnnouncementAudience });
const isBundled = (image: string) => (BANNER_IMAGES as readonly string[]).includes(image);

const AUDIENCE_LABEL: Record<AnnouncementAudience, string> = { customer: "Customer", business: "Business", influencer: "Influencer" };
const AUDIENCE_ITEMS = (Object.keys(AUDIENCE_LABEL) as AnnouncementAudience[]).map((k) => ({ key: k, label: AUDIENCE_LABEL[k] }));

type Tab = "all" | AnnouncementAudience;

/** `BANNER_IMAGES` entries resolve to this app's own copy in public/images/announcements —
 *  the same files apps/customer-app bundles for its carousel — so a non-bundled value is
 *  read as a plain URL. */
const bannerSrc = (image: string) => (isBundled(image) ? `/images/announcements/${image}` : image);

/** A short label for the audit log only — the banner carries no text on either app, so
 *  nothing here is customer-facing copy, just what Sparkr staff sees for "what did I post". */
const labelFor = (image: string) =>
  isBundled(image)
    ? image
        .replace(/\.[a-z]+$/, "")
        .split("-")
        .map((w) => w[0]!.toUpperCase() + w.slice(1))
        .join(" ")
    : image
      ? "Custom banner"
      : "Untitled banner";

// Feature 24: notices posted at the top of a dashboard — the customer app's Discover screen,
// and the business and influencer apps' own home screens, each board controlled separately
// (an announcement targets exactly one of the three). It's purely a photo: "plain rounded
// cards, no text drawn over them" (AnnouncementBanner's own comment), so there's nothing here
// to write — just which dashboard, which banner shows and for how long. A dashboard's board
// only appears on it while at least one announcement for it is live.
export default function AnnouncementsPage() {
  const { act } = useAdmin();
  const [items, setItems] = useState(mockAnnouncements);
  const [tab, setTab] = useState<Tab>("all");
  const [draft, setDraft] = useState(emptyDraft());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [open, setOpen] = useQueryFlag("new");
  const [creating, setCreating] = useState(false);
  const isOpen = open || creating || !!editingId;
  const editing = editingId ? items.find((a) => a.id === editingId) : null;

  const close = () => {
    setOpen();
    setCreating(false);
    setEditingId(null);
    setDraft(emptyDraft());
  };

  const startCreate = () => {
    setDraft(emptyDraft());
    setCreating(true);
  };
  const startEdit = (a: Announcement) => {
    setDraft({ end: a.end ?? "", image: a.image ?? "", audience: a.audiences[0] ?? "customer" });
    setEditingId(a.id);
  };

  const canPost = draft.image.trim().length > 0;

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!canPost) return;
    const image = draft.image.trim();
    const end = draft.end || undefined;
    const label = labelFor(image);
    const audiences: AnnouncementAudience[] = [draft.audience];

    if (editing) {
      setItems((list) => list.map((x) => (x.id === editing.id ? { ...x, title: label, image, end, audiences } : x)));
      act("announcements", "Edited announcement", `${label} · ${AUDIENCE_LABEL[draft.audience]}`);
    } else {
      const item: Announcement = { id: `an_${nextId++}`, title: label, body: "", audiences, start: todayIso(), end, active: true, image };
      setItems((list) => [item, ...list]);
      act("announcements", "Posted announcement", `${label} · ${AUDIENCE_LABEL[draft.audience]}`);
    }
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
  const liveFor = (audience: AnnouncementAudience) => live.filter((a) => a.audiences.includes(audience)).length;
  const countFor = (t: Tab) => (t === "all" ? items.length : items.filter((a) => a.audiences.includes(t)).length);
  const shown = tab === "all" ? items : items.filter((a) => a.audiences.includes(tab));

  return (
    <Page
      title="Announcements"
      action={
        <Button onClick={startCreate}>
          <Plus size={16} /> New announcement
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatTile label="Live on customer app" value={liveFor("customer")} />
        <StatTile label="Live on business app" value={liveFor("business")} />
        <StatTile label="Live on influencer app" value={liveFor("influencer")} />
        <StatTile label="Total" value={items.length} />
      </div>

      <Tabs<Tab>
        items={[
          { key: "all", label: "All", count: countFor("all") },
          { key: "customer", label: "Customer", count: countFor("customer") },
          { key: "business", label: "Business", count: countFor("business") },
          { key: "influencer", label: "Influencer", count: countFor("influencer") },
        ]}
        value={tab}
        onChange={setTab}
      />

      {shown.length === 0 ? (
        <Card>
          <EmptyState
            action={
              <Button variant="secondary" size="compact" onClick={startCreate}>
                <Plus size={16} /> New announcement
              </Button>
            }
          >
            {items.length === 0 ? "No announcements yet." : `No ${AUDIENCE_LABEL[tab as AnnouncementAudience]?.toLowerCase() ?? ""} announcements.`}
          </EmptyState>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {shown.map((a) => (
            <Card key={a.id} className={a.active ? undefined : "opacity-70"}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {a.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={bannerSrc(a.image)} alt="" className="h-16 w-24 shrink-0 rounded-tile object-cover" />
                  ) : (
                    <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-tile bg-fill text-xs text-slate">No photo</div>
                  )}
                  <div className="min-w-0">
                    <Badge label={AUDIENCE_LABEL[a.audiences[0] ?? "customer"]} tone="info" />
                    <p className="mt-1.5 text-sm text-slate">
                      {fmtDate(a.start)} – {a.end ? fmtDate(a.end) : "until taken down"}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <StatusBadge label={a.active ? "Live" : "Off"} tone={a.active ? "success" : "neutral"} />
                  <Switch checked={a.active} onChange={() => toggleActive(a)} label={`${a.title} live`} />
                  <Menu items={[{ label: "Edit", onSelect: () => startEdit(a) }, { label: "Delete", danger: true, onSelect: () => remove(a) }]} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={isOpen}
        onClose={close}
        title={editing ? "Edit announcement" : "New announcement"}
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" form="announcement-form" disabled={!canPost}>
              {editing ? "Save" : "Post"}
            </Button>
          </>
        }
      >
        <form id="announcement-form" onSubmit={save} className="flex flex-col gap-5">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate">Dashboard</p>
            <Chips items={AUDIENCE_ITEMS} value={draft.audience} onChange={(k) => setDraft((d) => ({ ...d, audience: k }))} />
          </div>
          <Input
            label="Banner photo URL"
            value={draft.image}
            onChange={(e) => setDraft((d) => ({ ...d, image: e.target.value }))}
            placeholder="https://…"
            hint={`Shown as the banner on the ${AUDIENCE_LABEL[draft.audience].toLowerCase()} app's board — without one it falls back to the default banner.`}
            autoFocus
          />
          {draft.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={bannerSrc(draft.image)} alt="" className="h-28 w-full rounded-tile object-cover" />
          ) : null}
          <Input label="Take down on" value={draft.end} onChange={(e) => setDraft((d) => ({ ...d, end: e.target.value }))} type="date" min={todayIso()} className="sm:w-64" />
        </form>
      </Modal>
    </Page>
  );
}
