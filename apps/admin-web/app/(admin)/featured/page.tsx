"use client";

/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { mockBusinessPosts, mockCreatorCampaigns, mockDeals, mockPlaces, mockPricing } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { money } from "@/lib/format";
import { Page } from "@/components/admin/Page";
import { Card, Rows } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { StatusBadge } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Tabs } from "@/components/ui/Tabs";
import { Switch } from "@/components/ui/Switch";
import { Button } from "@/components/ui/Button";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { cn } from "@/lib/cn";

type Tab = "campaigns" | "posts" | "deals" | "businesses";
const SPONSOR_DAYS = [1, 3, 7] as const;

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
                <TR key={c.id}>
                  <TD sticky className="max-w-xs truncate font-semibold">
                    {c.title}
                  </TD>
                  <TD className="text-slate">{c.business}</TD>
                  <TD className="text-slate">{c.category}</TD>
                  <TD className="text-slate">
                    {c.slotsLeft} / {c.slotsTotal}
                  </TD>
                  <TD className="whitespace-nowrap text-slate">{c.endDate}</TD>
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
                <div key={p.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{p.caption}</p>
                    <p className="mt-0.5 text-xs text-slate">
                      Tang Sushie · {p.kind === "video" ? "Reel" : "Photo"} · {p.likes} likes
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-4">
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
                <div key={d.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    {d.image ? <img src={d.image} alt="" className="h-11 w-11 shrink-0 rounded-[10px] object-cover" /> : null}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{d.title}</p>
                      <p className="mt-0.5 truncate text-xs text-slate">
                        Tang Sushie · {d.schedule}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-4">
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
              <div key={p.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={p.name} src={p.logo} square />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                    <p className="truncate text-xs text-slate">
                      {p.tagline} · {p.neighborhood}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn("hidden text-xs font-semibold sm:inline", sponsoredPlaces[p.id] ? "text-deep-blue" : "text-slate")}>{sponsoredPlaces[p.id] ? "Top spot" : "Standard"}</span>
                  <Switch checked={!!sponsoredPlaces[p.id]} onChange={() => togglePlace(p.id, p.name)} label={`Top spot for ${p.name}`} />
                </div>
              </div>
            ))}
          </Rows>
        </Card>
      ) : null}
    </Page>
  );
}
