"use client";

import { useState } from "react";
import { mockBusinessPosts, mockCreatorCampaigns, mockDeals } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Button } from "@/components/ui/Button";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/components/ui/Toast";
import { Page } from "@/components/admin/Page";

const SPONSOR_DAYS = [1, 3, 7] as const;

// Feature 24: featured campaigns (influencer Discover, up to 30 days, paid) and sponsored
// posts/deals (customer discovery carousel, 1/3/7-day buys) — both already real fields on
// the shared types (CreatorCampaign.featured, BusinessPost/Deal.sponsoredDaysLeft). Toggling
// here only updates this page's own state until a backend exists to bill for and expire them.
export default function FeaturedPage() {
  const toast = useToast();
  const [featured, setFeatured] = useState<Record<string, boolean>>(() => Object.fromEntries(mockCreatorCampaigns.map((c) => [c.id, !!c.featured])));
  const [postDays, setPostDays] = useState<Record<string, number | undefined>>(() => Object.fromEntries(mockBusinessPosts.map((p) => [p.id, p.sponsoredDaysLeft])));
  const [dealDays, setDealDays] = useState<Record<string, number | undefined>>(() => Object.fromEntries(mockDeals.map((d) => [d.id, d.sponsoredDaysLeft])));

  const toggleFeatured = (id: string, title: string) =>
    setFeatured((s) => {
      const next = !s[id];
      toast.showToast(`${title} ${next ? "featured" : "unfeatured"}`, next ? "success" : "error");
      return { ...s, [id]: next };
    });

  const sponsor = (kind: "post" | "deal", id: string, title: string, days: number | undefined) => {
    const setter = kind === "post" ? setPostDays : setDealDays;
    setter((s) => ({ ...s, [id]: days }));
    toast.showToast(days ? `${title} sponsored for ${days} day${days === 1 ? "" : "s"}` : `${title} un-sponsored`, days ? "success" : "error");
  };

  const featuredCount = Object.values(featured).filter(Boolean).length;

  return (
    <Page title="Featured Marketing" description="Featured campaigns and sponsored posts/deals shown in each dashboard's carousel (Feature 24).">

      <Card>
        <CardHeader>
          <CardTitle>Featured campaigns</CardTitle>
          <span className="text-sm text-secondary">{featuredCount} of {mockCreatorCampaigns.length} featured</span>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH sticky>Campaign</TH>
                <TH>Business</TH>
                <TH>Category</TH>
                <TH>Slots left</TH>
                <TH className="text-right">Featured</TH>
              </TR>
            </THead>
            <TBody>
              {mockCreatorCampaigns.map((c) => (
                <TR key={c.id}>
                  <TD sticky className="font-semibold">
                    {c.title}
                  </TD>
                  <TD className="text-secondary">{c.business}</TD>
                  <TD className="text-secondary">{c.category}</TD>
                  <TD className="text-secondary">
                    {c.slotsLeft} / {c.slotsTotal}
                  </TD>
                  <TActions>
                    <Switch checked={!!featured[c.id]} onChange={() => toggleFeatured(c.id, c.title)} label={`Feature ${c.title}`} />
                  </TActions>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sponsored posts</CardTitle>
          <span className="text-sm text-secondary">Tang Sushie</span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-subtle">
            {mockBusinessPosts.map((p) => {
              const days = postDays[p.id];
              return (
                <div key={p.id} className="flex flex-col gap-3 admin-card-pad sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-primary">{p.caption}</p>
                    <p className="mt-0.5 text-xs text-secondary">
                      {p.kind} · {p.likes} likes
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <StatusBadge label={days ? "Sponsored" : "Not sponsored"} tone={days ? "success" : "neutral"} sub={days ? `${days}d left` : undefined} className="mr-2" />
                    {SPONSOR_DAYS.map((n) => (
                      <Button key={n} size="compact" variant={days === n ? "primary" : "outline"} onClick={() => sponsor("post", p.id, p.caption, n)}>
                        {n}d
                      </Button>
                    ))}
                    {days ? (
                      <Button size="compact" variant="outline" onClick={() => sponsor("post", p.id, p.caption, undefined)}>
                        Stop
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sponsored deals</CardTitle>
          <span className="text-sm text-secondary">Tang Sushie</span>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-subtle">
            {mockDeals.map((d) => {
              const days = dealDays[d.id];
              return (
                <div key={d.id} className="flex flex-col gap-3 admin-card-pad sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-primary">{d.title}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <StatusBadge label={days ? "Sponsored" : "Not sponsored"} tone={days ? "success" : "neutral"} sub={days ? `${days}d left` : undefined} className="mr-2" />
                    {SPONSOR_DAYS.map((n) => (
                      <Button key={n} size="compact" variant={days === n ? "primary" : "outline"} onClick={() => sponsor("deal", d.id, d.title, n)}>
                        {n}d
                      </Button>
                    ))}
                    {days ? (
                      <Button size="compact" variant="outline" onClick={() => sponsor("deal", d.id, d.title, undefined)}>
                        Stop
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CardDescription>Posting and listing are free — only the top-spot rotation (1/3/7 days) and featured-campaign placement are paid, per the proposal&apos;s revenue model.</CardDescription>
        </CardContent>
      </Card>
    </Page>
  );
}
