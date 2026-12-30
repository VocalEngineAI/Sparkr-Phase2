"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { Heart, Play, Bookmark, Eye } from "lucide-react";
import { mockBusinessPosts, mockCreatorCampaigns, mockDeals, mockPlaces, mockPricing } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { CATEGORY_LABEL, PLATFORM_LABEL, compact, money } from "@/lib/format";
import { Page } from "@/components/admin/Page";
import { Card, Rows } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Tabs } from "@/components/ui/Tabs";
import { Switch } from "@/components/ui/Switch";
import { Button } from "@/components/ui/Button";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Drawer, DetailRow } from "@/components/ui/Drawer";
import { cn } from "@/lib/cn";

type Tab = "campaigns" | "posts" | "deals" | "businesses";
type Selected = { kind: Tab; id: string } | null;
const SPONSOR_DAYS = [1, 3, 7] as const;
const DEAL_KIND: Record<string, string> = { happy_hour: "Happy hour", flash: "Flash deal", secret_menu: "Secret menu", limited_time: "Limited time" };

const priceOf = (id: string) => mockPricing.find((p) => p.id === id)?.amount ?? 0;

/** The 1 / 3 / 7-day buttons and a Stop, for one sponsored item. */
function DayPicker({ days, onPick }: { days?: number; onPick: (d: number | undefined) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      {SPONSOR_DAYS.map((n) => (
        <button
          key={n}
          type="button"
          aria-pressed={days === n}
          onClick={() => onPick(n)}
          className={cn("h-9 min-w-11 rounded-full px-3 text-[13px] font-semibold transition-colors", days === n ? "bg-deep-blue text-white" : "bg-fill text-deep-blue hover:bg-deep-blue-tint")}
        >
          {n}d
        </button>
      ))}
      {days ? (
        <Button size="sm" variant="ghost" onClick={() => onPick(undefined)}>
          Stop
        </Button>
      ) : null}
    </div>
  );
}

// Feature 24: what sits in each app's carousel. Featured campaigns top the influencer
// Discover feed (paid, up to 30 days); sponsored posts and deals take the 1 / 3 / 7-day top
// spot in customer discovery; a sponsored business holds the top spot in the stores list.
export default function FeaturedPage() {
  const { act } = useAdmin();
  const [tab, setTab] = useState<Tab>("campaigns");
  const [featured, setFeatured] = useState<Record<string, boolean>>(() => Object.fromEntries(mockCreatorCampaigns.map((c) => [c.id, !!c.featured])));
  const [postDays, setPostDays] = useState<Record<string, number | undefined>>(() => Object.fromEntries(mockBusinessPosts.map((p) => [p.id, p.sponsoredDaysLeft])));
  const [dealDays, setDealDays] = useState<Record<string, number | undefined>>(() => Object.fromEntries(mockDeals.map((d) => [d.id, d.sponsoredDaysLeft])));
  const [sponsoredPlaces, setSponsoredPlaces] = useState<Record<string, boolean>>(() => Object.fromEntries(mockPlaces.map((p) => [p.id, !!p.sponsored])));
  const [selected, setSelected] = useState<Selected>(null);

  const selectedCampaign = selected?.kind === "campaigns" ? mockCreatorCampaigns.find((c) => c.id === selected.id) : undefined;
  const selectedPost = selected?.kind === "posts" ? mockBusinessPosts.find((p) => p.id === selected.id) : undefined;
  const selectedDeal = selected?.kind === "deals" ? mockDeals.find((d) => d.id === selected.id) : undefined;
  const selectedPlace = selected?.kind === "businesses" ? mockPlaces.find((p) => p.id === selected.id) : undefined;

  // Posts and deals here are all Tang Sushie's; its photo set stands in for the post/deal's
  // own media so the preview reads like the real app card, not a placeholder.
  const tangSushie = mockPlaces[0];
  const postPhoto = selectedPost ? tangSushie.photos[mockBusinessPosts.indexOf(selectedPost) % tangSushie.photos.length] : undefined;
  const campaignPlace = selectedCampaign ? mockPlaces.find((p) => p.name === selectedCampaign.business) : undefined;

  const featuredCount = Object.values(featured).filter(Boolean).length;
  const sponsoredPosts = Object.values(postDays).filter(Boolean).length;
  const sponsoredDeals = Object.values(dealDays).filter(Boolean).length;
  const sponsoredBiz = Object.values(sponsoredPlaces).filter(Boolean).length;

  const toggleFeatured = (id: string, title: string, business: string) =>
    setFeatured((s) => {
      const next = !s[id];
      act("featured", next ? "Featured campaign" : "Unfeatured campaign", `${title} · ${business}`, next ? "success" : "info");
      return { ...s, [id]: next };
    });

  const sponsor = (kind: "post" | "deal", id: string, title: string, days: number | undefined) => {
    (kind === "post" ? setPostDays : setDealDays)((s) => ({ ...s, [id]: days }));
    act("featured", days ? `Sponsored ${kind} for ${days} day${days === 1 ? "" : "s"}` : `Stopped sponsoring ${kind}`, title, days ? "success" : "info");
  };

  const togglePlace = (id: string, name: string) =>
    setSponsoredPlaces((s) => {
      const next = !s[id];
      act("featured", next ? "Gave top spot to business" : "Removed business top spot", name, next ? "success" : "info");
      return { ...s, [id]: next };
    });

  return (
    <Page title="Featured Marketing">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Featured campaigns" value={featuredCount} tone="brand" />
        <StatTile label="Sponsored posts" value={sponsoredPosts} />
        <StatTile label="Sponsored deals" value={sponsoredDeals} />
        <StatTile label="Business top spots" value={sponsoredBiz} />
      </div>

      <Tabs<Tab>
        items={[
          { key: "campaigns", label: "Campaigns", count: featuredCount },
          { key: "posts", label: "Posts", count: sponsoredPosts },
          { key: "deals", label: "Happy hours & deals", count: sponsoredDeals },
          { key: "businesses", label: "Businesses", count: sponsoredBiz },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "campaigns" ? (
        <Card flush>
          <Table>
            <THead>
              <TR>
                <TH sticky>Campaign</TH>
                <TH>Business</TH>
                <TH>Category</TH>
                <TH>Slots left</TH>
                <TH>Ends</TH>
                <TH className="text-right">Featured</TH>
              </TR>
            </THead>
            <TBody>
              {mockCreatorCampaigns.map((c) => (
                <TR key={c.id} onClick={() => setSelected({ kind: "campaigns", id: c.id })}>
                  <TD sticky className="max-w-xs truncate font-semibold">
                    {c.title}
                  </TD>
                  <TD>{c.business}</TD>
                  <TD>{c.category}</TD>
                  <TD>
                    {c.slotsLeft} / {c.slotsTotal}
                  </TD>
                  <TD className="whitespace-nowrap">{c.endDate}</TD>
                  <TActions>
                    <span className={cn("text-xs font-semibold", featured[c.id] ? "text-deep-blue" : "text-slate")}>{featured[c.id] ? "Featured" : "Not featured"}</span>
                    <Switch checked={!!featured[c.id]} onChange={() => toggleFeatured(c.id, c.title, c.business)} label={`Feature ${c.title}`} />
                  </TActions>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      ) : null}

      {tab === "posts" ? (
        <Card flush>
          <Rows className="px-5 sm:px-6">
            {mockBusinessPosts.map((p) => {
              const days = postDays[p.id];
              return (
                <div key={p.id} onClick={() => setSelected({ kind: "posts", id: p.id })} className="flex cursor-pointer flex-col gap-3 py-4 transition-colors hover:bg-fill/50 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{p.caption}</p>
                    <p className="mt-0.5 text-xs text-slate">
                      Tang Sushie · {p.kind === "video" ? "Reel" : "Photo"} · {p.likes} likes
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-4" onClick={(e) => e.stopPropagation()}>
                    <StatusBadge label={days ? "Sponsored" : "Not sponsored"} tone={days ? "success" : "neutral"} sub={days ? `${days}d left` : undefined} />
                    <DayPicker days={days} onPick={(d) => sponsor("post", p.id, p.caption, d)} />
                  </div>
                </div>
              );
            })}
          </Rows>
        </Card>
      ) : null}

      {tab === "deals" ? (
        <Card flush>
          <Rows className="px-5 sm:px-6">
            {mockDeals.map((d) => {
              const days = dealDays[d.id];
              return (
                <div key={d.id} onClick={() => setSelected({ kind: "deals", id: d.id })} className="flex cursor-pointer flex-col gap-3 py-4 transition-colors hover:bg-fill/50 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    {d.image ? <img src={d.image} alt="" className="h-11 w-11 shrink-0 rounded-[10px] object-cover" /> : null}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{d.title}</p>
                      <p className="mt-0.5 truncate text-xs text-slate">
                        Tang Sushie · {d.schedule}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-4" onClick={(e) => e.stopPropagation()}>
                    <StatusBadge label={days ? "Sponsored" : "Not sponsored"} tone={days ? "success" : "neutral"} sub={days ? `${days}d left` : undefined} />
                    <DayPicker days={days} onPick={(n) => sponsor("deal", d.id, d.title, n)} />
                  </div>
                </div>
              );
            })}
          </Rows>
        </Card>
      ) : null}

      {tab === "businesses" ? (
        <Card flush>
          <Rows className="px-5 sm:px-6">
            {mockPlaces.map((p) => (
              <div key={p.id} onClick={() => setSelected({ kind: "businesses", id: p.id })} className="flex cursor-pointer items-center justify-between gap-4 py-3.5 transition-colors hover:bg-fill/50">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={p.name} src={p.logo} square />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                    <p className="truncate text-xs text-slate">
                      {p.tagline} · {p.neighborhood}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
                  <span className={cn("hidden text-xs font-semibold sm:inline", sponsoredPlaces[p.id] ? "text-deep-blue" : "text-slate")}>{sponsoredPlaces[p.id] ? "Top spot" : "Standard"}</span>
                  <Switch checked={!!sponsoredPlaces[p.id]} onChange={() => togglePlace(p.id, p.name)} label={`Top spot for ${p.name}`} />
                </div>
              </div>
            ))}
          </Rows>
        </Card>
      ) : null}

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selectedCampaign?.title ?? selectedPost?.caption ?? selectedDeal?.title ?? selectedPlace?.name ?? ""}
        sub={
          selectedCampaign
            ? `${selectedCampaign.business} · ${selectedCampaign.category}`
            : selectedPost
              ? `Tang Sushie · ${selectedPost.kind === "video" ? "Reel" : "Photo"}`
              : selectedDeal
                ? `Tang Sushie · ${selectedDeal.schedule}`
                : selectedPlace
                  ? `${selectedPlace.tagline} · ${selectedPlace.neighborhood}`
                  : undefined
        }
        lead={selectedPlace ? <Avatar name={selectedPlace.name} src={selectedPlace.logo} square /> : undefined}
        footer={
          selectedCampaign ? (
            <Button variant={featured[selectedCampaign.id] ? "secondary" : "primary"} size="compact" onClick={() => toggleFeatured(selectedCampaign.id, selectedCampaign.title, selectedCampaign.business)}>
              {featured[selectedCampaign.id] ? "Unfeature" : "Feature"}
            </Button>
          ) : selectedPost ? (
            <DayPicker days={postDays[selectedPost.id]} onPick={(d) => sponsor("post", selectedPost.id, selectedPost.caption, d)} />
          ) : selectedDeal ? (
            <DayPicker days={dealDays[selectedDeal.id]} onPick={(d) => sponsor("deal", selectedDeal.id, selectedDeal.title, d)} />
          ) : selectedPlace ? (
            <Button variant={sponsoredPlaces[selectedPlace.id] ? "secondary" : "primary"} size="compact" onClick={() => togglePlace(selectedPlace.id, selectedPlace.name)}>
              {sponsoredPlaces[selectedPlace.id] ? "Remove top spot" : "Give top spot"}
            </Button>
          ) : undefined
        }
      >
        {selectedCampaign ? (
          <>
            {/* How this sits at the top of the influencer app's Discover feed when featured. */}
            <div className="overflow-hidden rounded-card border border-line">
              <div className="relative h-32 w-full bg-fill">
                {campaignPlace ? <img src={campaignPlace.cover} alt="" className="h-full w-full object-cover" /> : null}
                {featured[selectedCampaign.id] ? <span className="absolute left-3 top-3 rounded-full bg-deep-blue px-2.5 py-1 text-xs font-bold text-white shadow-float">Featured</span> : null}
                <span className="absolute bottom-3 left-3 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-semibold text-white">{selectedCampaign.category}</span>
              </div>
              <div className="px-3.5 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{selectedCampaign.title}</p>
                    <p className="mt-0.5 text-xs text-slate">
                      {selectedCampaign.business} · {selectedCampaign.neighborhood}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-bold text-deep-blue">{selectedCampaign.type === "paid" ? money(selectedCampaign.payment ?? 0) : "Barter"}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {selectedCampaign.platforms.map((p) => (
                    <Badge key={p} label={PLATFORM_LABEL[p] ?? p} tone="neutral" />
                  ))}
                </div>
              </div>
            </div>

            <Rows className="mt-4">
              <DetailRow label="Slots" value={`${selectedCampaign.slotsTotal - selectedCampaign.slotsLeft} of ${selectedCampaign.slotsTotal} filled`} />
              <DetailRow label="Ends" value={selectedCampaign.endDate} />
              <DetailRow label="Featured" value={<StatusBadge label={featured[selectedCampaign.id] ? "Featured" : "Not featured"} tone={featured[selectedCampaign.id] ? "info" : "neutral"} />} />
            </Rows>
          </>
        ) : null}

        {selectedPost ? (
          <>
            {/* How this post looks on the business app's own Posts feed. */}
            <div className="overflow-hidden rounded-card border border-line">
              <div className="flex items-center gap-2 px-3 py-2.5">
                <Avatar name={tangSushie.name} src={tangSushie.logo} square size="sm" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold text-ink">{tangSushie.name}</p>
                  <p className="text-xs text-slate">{selectedPost.time}</p>
                </div>
              </div>
              <div className="relative aspect-square w-full bg-fill">
                <img src={postPhoto} alt="" className="h-full w-full object-cover" />
                {selectedPost.kind === "video" ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-ink/15">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90">
                      <Play size={20} className="ml-0.5 fill-ink text-ink" />
                    </span>
                  </span>
                ) : null}
              </div>
              <div className="px-3 py-2.5">
                <div className="flex items-center gap-4 text-slate">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Heart size={16} /> {compact(selectedPost.likes)}
                  </span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Bookmark size={16} /> {compact(selectedPost.saves)}
                  </span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    <Eye size={16} /> {compact(selectedPost.views)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink">{selectedPost.caption}</p>
              </div>
            </div>

            <Rows className="mt-4">
              {selectedPost.linkedVoucher ? <DetailRow label="Linked voucher" value={selectedPost.linkedVoucher} /> : null}
              <DetailRow
                label="Sponsored"
                value={<StatusBadge label={postDays[selectedPost.id] ? "Sponsored" : "Not sponsored"} tone={postDays[selectedPost.id] ? "success" : "neutral"} sub={postDays[selectedPost.id] ? `${postDays[selectedPost.id]}d left` : undefined} />}
              />
            </Rows>
          </>
        ) : null}

        {selectedDeal ? (
          <>
            {/* How this deal looks on the customer app's Offers tab. */}
            <div className="overflow-hidden rounded-card border border-line">
              <div className="relative h-32 w-full bg-fill">
                <img src={selectedDeal.image || tangSushie.cover} alt="" className="h-full w-full object-cover" />
                {selectedDeal.highlight ? (
                  <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-ink shadow-float">{selectedDeal.highlight}</span>
                ) : null}
              </div>
              <div className="px-3.5 py-3">
                <p className="text-sm font-semibold text-ink">{selectedDeal.title}</p>
                <p className="mt-0.5 text-xs text-slate">{selectedDeal.schedule}</p>
                {selectedDeal.offer ? <p className="mt-1.5 text-sm text-ink">{selectedDeal.offer}</p> : null}
              </div>
            </div>

            <Rows className="mt-4">
              <DetailRow label="Kind" value={DEAL_KIND[selectedDeal.kind] ?? selectedDeal.kind} />
              {selectedDeal.minSpend ? <DetailRow label="Minimum spend" value={money(selectedDeal.minSpend)} /> : null}
              {selectedDeal.redemptionLimit ? <DetailRow label="Redemption limit" value={String(selectedDeal.redemptionLimit)} /> : null}
              {selectedDeal.expires ? <DetailRow label="Expires" value={selectedDeal.expires} /> : null}
              <DetailRow label="Active" value={selectedDeal.active ? "Yes" : "No"} />
              <DetailRow
                label="Sponsored"
                value={<StatusBadge label={dealDays[selectedDeal.id] ? "Sponsored" : "Not sponsored"} tone={dealDays[selectedDeal.id] ? "success" : "neutral"} sub={dealDays[selectedDeal.id] ? `${dealDays[selectedDeal.id]}d left` : undefined} />}
              />
            </Rows>
          </>
        ) : null}

        {selectedPlace ? (
          <>
            {/* How this business's profile opens on the customer app. */}
            <div className="overflow-hidden rounded-card border border-line">
              <div className="relative h-28 w-full bg-fill">
                <img src={selectedPlace.cover} alt="" className="h-full w-full object-cover" />
              </div>
              <div className="relative px-3.5 pb-3">
                <div className="-mt-6 mb-2 inline-flex rounded-full border-4 border-surface">
                  <Avatar name={selectedPlace.name} src={selectedPlace.logo} square size="lg" />
                </div>
                <p className="text-base font-bold text-ink">{selectedPlace.name}</p>
                <p className="text-sm text-slate">
                  {selectedPlace.tagline} · {selectedPlace.priceRange}
                </p>
                <p className="mt-0.5 text-xs text-slate">{selectedPlace.neighborhood}</p>
              </div>
            </div>

            <Rows className="mt-4">
              <DetailRow label="Category" value={CATEGORY_LABEL[selectedPlace.category]} />
              <DetailRow label="Followers" value={compact(selectedPlace.followers)} />
              <DetailRow label="Check-ins · 30d" value={compact(selectedPlace.checkIns30d)} />
              <DetailRow label="Top spot" value={<StatusBadge label={sponsoredPlaces[selectedPlace.id] ? "Sponsored" : "Standard"} tone={sponsoredPlaces[selectedPlace.id] ? "info" : "neutral"} />} />
            </Rows>
          </>
        ) : null}
      </Drawer>
    </Page>
  );
}
