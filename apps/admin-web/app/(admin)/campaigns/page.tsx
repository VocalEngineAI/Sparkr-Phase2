"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Search } from "lucide-react";
import { mockCreatorCampaigns, splitPayout, type CreatorCampaign } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { useQueryValue } from "@/lib/query";
import { compact, daysUntil, money, PLATFORM_LABEL } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card, Rows } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Badge, StatusBadge, type Tone } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/Field";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Menu } from "@/components/ui/Menu";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/Modal";
import { MediaModal, type Media } from "@/components/ui/MediaModal";
import { Drawer, DetailRow } from "@/components/ui/Drawer";

type Filter = "all" | "paid" | "barter" | "featured";
type Status = "live" | "paused" | "ended" | "removed";
type Sort = "default" | "newest" | "oldest" | "ending_soon" | "highest_pay" | "most_filled";

const SORT_LABEL: Record<Sort, string> = {
  default: "Default",
  newest: "Newest first",
  oldest: "Oldest first",
  ending_soon: "Ending soonest",
  highest_pay: "Highest pay",
  most_filled: "Most filled",
};

const STATUS: Record<Status, { label: string; tone: Tone }> = {
  live: { label: "Live", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  ended: { label: "Ended", tone: "neutral" },
  removed: { label: "Removed", tone: "danger" },
};

const STAGE_LABEL: Record<NonNullable<CreatorCampaign["stage"]>, string> = {
  invited: "Invited",
  applied: "Applied",
  hired: "Hired",
  scheduled: "Visit booked",
  posted: "Posted",
  completed: "Completed",
};

// Every influencer campaign across every business (Feature 1 from the platform's side):
// what it pays, Sparkr's cut, how full it is. Pause takes it out of Discover; remove is
// moderation. Featuring lives on the Featured Marketing page.
export default function CampaignsPage() {
  const { act } = useAdmin();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("default");
  const [paused, setPaused] = useState<Record<string, boolean>>({});
  const [removed, setRemoved] = useState<Record<string, boolean>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<CreatorCampaign | null>(null);
  const [media, setMedia] = useState<Record<string, Media>>({});
  const [editingMedia, setEditingMedia] = useState<CreatorCampaign | null>(null);
  useQueryValue("q", setQ);

  const statusOf = (c: CreatorCampaign): Status => (removed[c.id] ? "removed" : paused[c.id] ? "paused" : daysUntil(c.endsIso) < 0 ? "ended" : "live");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const matches = mockCreatorCampaigns.filter((c) => {
      const inFilter = filter === "all" || (filter === "featured" ? !!c.featured : c.type === filter);
      return inFilter && (!needle || `${c.title} ${c.business} ${c.category} ${c.neighborhood}`.toLowerCase().includes(needle));
    });
    switch (sort) {
      case "newest":
        return [...matches].sort((a, b) => b.createdIso.localeCompare(a.createdIso));
      case "oldest":
        return [...matches].sort((a, b) => a.createdIso.localeCompare(b.createdIso));
      case "ending_soon":
        return [...matches].sort((a, b) => a.endsIso.localeCompare(b.endsIso));
      case "highest_pay":
        return [...matches].sort((a, b) => (b.payment ?? 0) - (a.payment ?? 0));
      case "most_filled":
        return [...matches].sort((a, b) => (b.slotsTotal - b.slotsLeft) / b.slotsTotal - (a.slotsTotal - a.slotsLeft) / a.slotsTotal);
      default:
        return matches;
    }
  }, [q, filter, sort]);

  const selected = mockCreatorCampaigns.find((c) => c.id === selectedId) ?? null;
  const live = mockCreatorCampaigns.filter((c) => statusOf(c) === "live");
  const paid = mockCreatorCampaigns.filter((c) => c.type === "paid");
  const projectedFees = paid.reduce((s, c) => s + splitPayout(c.payment ?? 0).fee * c.slotsTotal, 0);

  const togglePause = (c: CreatorCampaign) => {
    const next = !paused[c.id];
    setPaused((m) => ({ ...m, [c.id]: next }));
    act("content", next ? "Paused campaign" : "Resumed campaign", `${c.title} · ${c.business}`, next ? "error" : "success");
  };
  const confirmRemove = () => {
    if (!removing) return;
    setRemoved((m) => ({ ...m, [removing.id]: true }));
    act("content", "Removed campaign", `${removing.title} · ${removing.business}`, "error");
    if (selectedId === removing.id) setSelectedId(null);
  };
  const saveMedia = (c: CreatorCampaign, m: Media) => {
    setMedia((map) => ({ ...map, [c.id]: m }));
    act("content", "Updated campaign media", `${c.title} · ${c.business}`, "info");
  };

  return (
    <Page title="Campaigns">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Live campaigns" value={live.length} />
        <StatTile label="Paid" value={paid.length} />
        <StatTile label="Projected Sparkr fees" value={money(Math.round(projectedFees))} tone="gold" />
        <StatTile label="Featured" value={mockCreatorCampaigns.filter((c) => c.featured).length} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Filter>
          items={[
            { key: "all", label: "All", count: mockCreatorCampaigns.length },
            { key: "paid", label: "Paid", count: paid.length },
            { key: "barter", label: "Barter", count: mockCreatorCampaigns.length - paid.length },
            { key: "featured", label: "Featured" },
          ]}
          value={filter}
          onChange={setFilter}
          className="min-w-0 sm:flex-1"
        />
        <div className="flex gap-3">
          <Menu
            align="left"
            label="Sort"
            trigger={
              <button
                type="button"
                className="flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-fill"
              >
                <ArrowUpDown size={15} className="text-slate" />
                Sort: {SORT_LABEL[sort]}
              </button>
            }
            items={(Object.keys(SORT_LABEL) as Sort[]).map((k) => ({
              label: sort === k ? `✓ ${SORT_LABEL[k]}` : SORT_LABEL[k],
              onSelect: () => setSort(k),
            }))}
          />
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search campaigns or businesses" icon={<Search size={16} />} className="sm:w-80" />
        </div>
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState>No campaign matches “{q.trim()}”.</EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>Campaign</TH>
                <TH>Pays</TH>
                <TH>Sparkr fee</TH>
                <TH>Platforms</TH>
                <TH>Slots</TH>
                <TH>Ends</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {rows.map((c) => {
                const s = statusOf(c);
                const split = c.type === "paid" ? splitPayout(c.payment ?? 0) : null;
                const filled = c.slotsTotal - c.slotsLeft;
                return (
                  <TR key={c.id} onClick={() => setSelectedId(c.id)} className={s === "removed" ? "opacity-50" : undefined}>
                    <TD sticky>
                      <p className="max-w-xs truncate font-semibold">{c.title}</p>
                      <p className="truncate text-xs text-slate">
                        {c.business} · {c.category}
                      </p>
                    </TD>
                    <TD>
                      {split ? (
                        <span className="font-semibold">
                          {money(c.payment ?? 0)} <span className="font-normal text-slate">+ {money(c.credit)} credit</span>
                        </span>
                      ) : (
                        <span className="text-slate">Barter · {money(c.credit)} credit</span>
                      )}
                    </TD>
                    <TD>{split ? <Badge label={`${split.pct}% · ${money(split.fee)}`} tone="gold" /> : <Badge label="Free" tone="neutral" />}</TD>
                    <TD className="text-slate">{c.platforms.map((p) => PLATFORM_LABEL[p]).join(", ")}</TD>
                    <TD className="whitespace-nowrap font-semibold text-ink">
                      {filled} / {c.slotsTotal}
                    </TD>
                    <TD className="whitespace-nowrap text-slate">{c.endDate}</TD>
                    <TD>
                      <StatusBadge label={STATUS[s].label} tone={STATUS[s].tone} sub={c.featured && s === "live" ? "Featured" : undefined} />
                    </TD>
                    <TActions>
                      {s !== "removed" ? (
                        <Menu
                          items={[
                            { label: "View details", onSelect: () => setSelectedId(c.id) },
                            { label: "Edit media", onSelect: () => setEditingMedia(c) },
                            ...(s !== "ended" ? [{ label: paused[c.id] ? "Resume" : "Pause", onSelect: () => togglePause(c) }] : []),
                            { label: "Remove", danger: true, onSelect: () => setRemoving(c) },
                          ]}
                        />
                      ) : null}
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
        onClose={() => setSelectedId(null)}
        title={selected?.title ?? ""}
        sub={selected ? `${selected.business} · ${selected.neighborhood}, ${selected.region}` : undefined}
        footer={
          selected && statusOf(selected) !== "removed" ? (
            <>
              <Button variant="secondary" size="compact" onClick={() => setEditingMedia(selected)}>
                Edit media
              </Button>
              {statusOf(selected) !== "ended" ? (
                <Button variant="secondary" size="compact" onClick={() => togglePause(selected)}>
                  {paused[selected.id] ? "Resume" : "Pause"}
                </Button>
              ) : null}
              <Button variant="softDanger" size="compact" onClick={() => setRemoving(selected)}>
                Remove
              </Button>
            </>
          ) : undefined
        }
      >
        {selected ? (
          <>
            <p className="text-[15px] leading-6 text-ink/85">{selected.description}</p>
            {media[selected.id]?.logoUrl || media[selected.id]?.coverUrl ? (
              <>
                <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Business media (admin override)</p>
                <Rows>
                  {media[selected.id]?.logoUrl ? <DetailRow label="Logo" value={media[selected.id]!.logoUrl!} /> : null}
                  {media[selected.id]?.coverUrl ? <DetailRow label="Cover" value={media[selected.id]!.coverUrl!} /> : null}
                </Rows>
              </>
            ) : null}
            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Offer</p>
            <Rows>
              <DetailRow label="Type" value={selected.type === "paid" ? `Paid · ${money(selected.payment ?? 0)} per influencer` : "Barter"} />
              <DetailRow label="Credit" value={money(selected.credit)} />
              {selected.type === "paid" ? <DetailRow label="Sparkr fee" value={`${splitPayout(selected.payment ?? 0).pct}% · ${money(splitPayout(selected.payment ?? 0).fee)} each`} /> : null}
              {selected.followerOffer ? <DetailRow label="Follower offer" value={selected.followerOffer} /> : null}
              <DetailRow label="Platforms" value={selected.platforms.map((p) => PLATFORM_LABEL[p]).join(", ")} />
              <DetailRow label="Minimum followers" value={selected.minFollowers ? compact(selected.minFollowers) : "None"} />
              <DetailRow label="Party size" value={`Up to ${selected.partySize}`} />
              <DetailRow label="Visit hours" value={selected.visitHours} />
            </Rows>
            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Progress</p>
            <Rows>
              <DetailRow label="Runs" value={`${selected.startDate} – ${selected.endDate}`} />
              <DetailRow label="Slots" value={`${selected.slotsTotal - selected.slotsLeft} of ${selected.slotsTotal} filled`} />
              <DetailRow label="Status" value={<StatusBadge label={STATUS[statusOf(selected)].label} tone={STATUS[statusOf(selected)].tone} />} />
              <DetailRow label="Featured" value={selected.featured ? "Yes" : "No"} />
              {selected.stage ? <DetailRow label="Demo creator" value={`${STAGE_LABEL[selected.stage]}${selected.code ? ` · ${selected.code}` : ""}`} /> : null}
            </Rows>
          </>
        ) : null}
      </Drawer>

      <ConfirmModal
        open={!!removing}
        onClose={() => setRemoving(null)}
        onConfirm={confirmRemove}
        title="Remove this campaign?"
        body={<>Influencers can no longer see or apply to “{removing?.title}”. Hired influencers keep their bookings.</>}
        confirmLabel="Remove"
        danger
      />

      <MediaModal
        open={!!editingMedia}
        onClose={() => setEditingMedia(null)}
        title={editingMedia ? `${editingMedia.business} · ${editingMedia.title}` : ""}
        value={editingMedia ? (media[editingMedia.id] ?? {}) : {}}
        onSave={(m) => editingMedia && saveMedia(editingMedia, m)}
      />
    </Page>
  );
}
