"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { mockMemories, mockPlaceDeals, mockPlacePosts, mockPlaceVouchers, mockPlaces, type CreatorDispute } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { money } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card, Rows } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Badge, StatusBadge, type Tone } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { ConfirmModal, MessageModal, Modal } from "@/components/ui/Modal";
import { MediaModal, type Media } from "@/components/ui/MediaModal";
import { Textarea } from "@/components/ui/Field";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";

type Tab = "disputes" | "posts" | "vouchers" | "deals" | "photos";

const DISPUTE: Record<CreatorDispute["status"], { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "danger" },
  under_review: { label: "Under review", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
};

const DEAL_KIND: Record<string, string> = { happy_hour: "Happy hour", flash: "Flash deal", secret_menu: "Secret menu", limited_time: "Limited time" };

const placeName = (id: string) => mockPlaces.find((p) => p.id === id)?.name ?? "—";

type Removing = { kind: "post" | "photo"; id: string; label: string } | null;

// Feature 24: disputes raised by a business or influencer, then everything customers can
// see that Sparkr may need to take down — posts, vouchers, deals and Memories photos — from
// every business, not just the demo one.
export default function DisputesPage() {
  const { disputes, updateDispute, act } = useAdmin();
  const [tab, setTab] = useState<Tab>("disputes");
  const [resolving, setResolving] = useState<CreatorDispute | null>(null);
  const [resolution, setResolution] = useState("");
  const [removed, setRemoved] = useState<Record<string, boolean>>({});
  const [paused, setPaused] = useState<Record<string, boolean>>({});
  const [removing, setRemoving] = useState<Removing>(null);
  const [messaging, setMessaging] = useState<CreatorDispute | null>(null);
  const [dealMedia, setDealMedia] = useState<Record<string, Media>>({});
  const [editingDealMedia, setEditingDealMedia] = useState<(typeof mockPlaceDeals)[number] | null>(null);

  const open = disputes.filter((d) => d.status !== "resolved");
  const posts = mockPlacePosts.filter((p) => !removed[p.id]);
  const photos = mockMemories.filter((m) => !removed[m.id]);

  const startReview = (d: CreatorDispute) => {
    updateDispute(d.id, { status: "under_review" });
    act("disputes", "Started reviewing dispute", `${d.campaignTitle} · ${d.business}`, "info");
  };
  const resolve = () => {
    if (!resolving) return;
    updateDispute(resolving.id, { status: "resolved", resolution: resolution.trim() || "Resolved by Sparkr." });
    act("disputes", "Resolved dispute", `${resolving.campaignTitle} · ${resolving.business}`);
    setResolving(null);
    setResolution("");
  };
  const togglePause = (id: string, label: string) => {
    const next = !paused[id];
    setPaused((m) => ({ ...m, [id]: next }));
    act("content", next ? "Paused" : "Resumed", label, next ? "error" : "success");
  };
  const confirmRemove = () => {
    if (!removing) return;
    setRemoved((m) => ({ ...m, [removing.id]: true }));
    act("content", removing.kind === "post" ? "Removed post" : "Removed photo", removing.label, "error");
  };
  const saveDealMedia = (d: (typeof mockPlaceDeals)[number], m: Media) => {
    setDealMedia((map) => ({ ...map, [d.id]: m }));
    act("content", "Updated deal media", `${placeName(d.placeId)} · ${d.title}`, "info");
  };

  return (
    <Page title="Disputes & Moderation">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Open disputes" value={open.length} tone={open.length ? "coral" : "white"} />
        <StatTile label="Business posts" value={posts.length} />
        <StatTile label="Vouchers & deals" value={mockPlaceVouchers.length + mockPlaceDeals.length} />
        <StatTile label="Customer photos" value={photos.length} />
      </div>

      <Tabs<Tab>
        items={[
          { key: "disputes", label: "Disputes", count: open.length },
          { key: "posts", label: "Posts", count: posts.length },
          { key: "vouchers", label: "Vouchers", count: mockPlaceVouchers.length },
          { key: "deals", label: "Happy hours & deals", count: mockPlaceDeals.length },
          { key: "photos", label: "Photos", count: photos.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "disputes" ? (
        <div className="flex flex-col gap-3">
          {disputes.map((d) => (
            <Card key={d.id}>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="text-base font-bold text-ink">{d.reason}</p>
                    <StatusBadge label={DISPUTE[d.status].label} tone={DISPUTE[d.status].tone} />
                  </div>
                  <p className="mt-0.5 text-sm text-slate">
                    {d.business} · {d.campaignTitle} · opened {d.opened}
                  </p>
                  <p className="mt-3 text-[15px] leading-6 text-ink/85">“{d.detail}”</p>
                  {d.resolution ? (
                    <div className="mt-3 rounded-tile bg-green-tint px-4 py-3 text-sm text-ink">
                      <span className="font-semibold text-green">Resolution · </span>
                      {d.resolution}
                    </div>
                  ) : null}
                </div>
                {d.status !== "resolved" ? (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button variant="secondary" size="compact" onClick={() => setMessaging(d)}>
                      Message both sides
                    </Button>
                    {d.status === "open" ? (
                      <Button size="compact" onClick={() => startReview(d)}>
                        Start review
                      </Button>
                    ) : (
                      <Button variant="success" size="compact" onClick={() => setResolving(d)}>
                        Resolve
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {tab === "posts" ? (
        <Card flush>
          {posts.length === 0 ? (
            <EmptyState>No posts left to review.</EmptyState>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH sticky>Post</TH>
                  <TH>Business</TH>
                  <TH>Kind</TH>
                  <TH>Posted</TH>
                  <TH />
                </TR>
              </THead>
              <TBody>
                {posts.map((p) => (
                  <TR key={p.id}>
                    <TD sticky>
                      <div className="flex items-center gap-3">
                        <img src={p.image} alt="" className="h-11 w-11 shrink-0 rounded-[10px] object-cover" />
                        <p className="max-w-md truncate font-semibold">{p.caption}</p>
                      </div>
                    </TD>
                    <TD className="text-slate">{placeName(p.placeId)}</TD>
                    <TD>
                      <Badge label={p.kind === "video" ? "Reel" : "Photo"} tone="neutral" />
                    </TD>
                    <TD className="whitespace-nowrap text-slate">{p.time}</TD>
                    <TActions>
                      <Button size="sm" variant="softDanger" onClick={() => setRemoving({ kind: "post", id: p.id, label: `${placeName(p.placeId)} · ${p.caption}` })}>
                        Remove
                      </Button>
                    </TActions>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      ) : null}

      {tab === "vouchers" ? (
        <Card flush>
          <Table>
            <THead>
              <TR>
                <TH sticky>Voucher</TH>
                <TH>Business</TH>
                <TH>Offer</TH>
                <TH>Valid</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {mockPlaceVouchers.map((v) => {
                const off = !!paused[v.id];
                return (
                  <TR key={v.id}>
                    <TD sticky className="font-semibold">
                      {v.title}
                    </TD>
                    <TD className="text-slate">{placeName(v.placeId)}</TD>
                    <TD className="text-slate">{v.kind === "paid" ? `${money(v.price ?? 0)} for ${money(v.value)}` : `Free · worth ${money(v.value)}`}</TD>
                    <TD className="text-slate">{v.validity}</TD>
                    <TD>
                      <StatusBadge label={off ? "Paused" : "On sale"} tone={off ? "warning" : "success"} />
                    </TD>
                    <TActions>
                      <Button size="sm" variant={off ? "secondary" : "softDanger"} onClick={() => togglePause(v.id, `${placeName(v.placeId)} · ${v.title}`)}>
                        {off ? "Resume" : "Pause"}
                      </Button>
                    </TActions>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Card>
      ) : null}

      {tab === "deals" ? (
        <Card flush>
          <Table>
            <THead>
              <TR>
                <TH sticky>Deal</TH>
                <TH>Business</TH>
                <TH>Kind</TH>
                <TH>When</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {mockPlaceDeals.map((d) => {
                const off = !!paused[d.id];
                return (
                  <TR key={d.id}>
                    <TD sticky>
                      <div className="flex items-center gap-3">
                        <img src={dealMedia[d.id]?.coverUrl || d.image} alt="" className="h-11 w-11 shrink-0 rounded-[10px] object-cover" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-semibold">{d.title}</p>
                            {dealMedia[d.id]?.logoUrl || dealMedia[d.id]?.coverUrl ? <Badge label="Media edited" tone="info" /> : null}
                          </div>
                          <p className="truncate text-xs text-slate">{d.highlight}</p>
                        </div>
                      </div>
                    </TD>
                    <TD className="text-slate">{placeName(d.placeId)}</TD>
                    <TD>
                      <Badge label={DEAL_KIND[d.kind] ?? d.kind} tone="gold" />
                    </TD>
                    <TD className="text-slate">{d.schedule}</TD>
                    <TD>
                      <StatusBadge label={off ? "Paused" : d.liveNow ? "Live now" : "Scheduled"} tone={off ? "warning" : d.liveNow ? "success" : "neutral"} />
                    </TD>
                    <TActions>
                      <Button size="sm" variant="secondary" onClick={() => setEditingDealMedia(d)}>
                        Edit media
                      </Button>
                      <Button size="sm" variant={off ? "secondary" : "softDanger"} onClick={() => togglePause(d.id, `${placeName(d.placeId)} · ${d.title}`)}>
                        {off ? "Resume" : "Pause"}
                      </Button>
                    </TActions>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Card>
      ) : null}

      {tab === "photos" ? (
        photos.length === 0 ? (
          <Card>
            <EmptyState>No photos left to review.</EmptyState>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {photos.map((m) => (
              <Card key={m.id} flush className="overflow-hidden">
                <img src={m.uri} alt="" className="aspect-square w-full object-cover" />
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{m.by}</p>
                    <p className="truncate text-xs text-slate">
                      {placeName(m.placeId)} · {m.date}
                    </p>
                  </div>
                  <Button size="sm" variant="softDanger" onClick={() => setRemoving({ kind: "photo", id: m.id, label: `${m.by} at ${placeName(m.placeId)}` })}>
                    Remove
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : null}

      <Modal
        open={!!resolving}
        onClose={() => setResolving(null)}
        title="Resolve dispute"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResolving(null)}>
              Cancel
            </Button>
            <Button variant="success" onClick={resolve}>
              Mark resolved
            </Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-slate">
          {resolving?.reason} · {resolving?.business}
        </p>
        <Textarea label="Resolution (both sides see this)" value={resolution} onChange={(e) => setResolution(e.target.value)} rows={3} placeholder="e.g. Business paid the $150 from its wallet on Dec 21" autoFocus />
      </Modal>

      <ConfirmModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={confirmRemove}
        title={removing?.kind === "post" ? "Remove this post?" : "Remove this photo?"}
        body={<>It disappears from the customer app straight away. {removing?.label}</>}
        confirmLabel="Remove"
        danger
      />

      <MessageModal
        open={!!messaging}
        onClose={() => setMessaging(null)}
        to={messaging ? `${messaging.business} & ${messaging.campaignTitle}` : ""}
        onSend={(message) => act("disputes", "Messaged both sides", `${messaging?.campaignTitle} · ${messaging?.business} · “${message}”`, "info")}
      />

      <MediaModal
        open={!!editingDealMedia}
        onClose={() => setEditingDealMedia(null)}
        title={editingDealMedia ? `${placeName(editingDealMedia.placeId)} · ${editingDealMedia.title}` : ""}
        value={editingDealMedia ? (dealMedia[editingDealMedia.id] ?? {}) : {}}
        onSave={(m) => editingDealMedia && saveDealMedia(editingDealMedia, m)}
      />
    </Page>
  );
}
