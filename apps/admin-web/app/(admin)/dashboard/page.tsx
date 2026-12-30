"use client";

import Link from "next/link";
import { mockCustomers, mockInfluencerApplications, mockInfluencerDirectory, mockPlaceEvents, mockPlaces, mockPlatformRevenue, type RevenueMonth } from "@sparkr/shared";
import { useAdmin, useAttention } from "@/lib/admin-context";
import { AREA_LABEL, count, daysUntil, fmtDate, money } from "@/lib/format";
import { Page } from "@/components/admin/Page";
import { Card, CardHeader, Rows, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type Tone } from "@/components/ui/Badge";
import { BarRow } from "@/components/ui/ProgressBar";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { LinkButton } from "@/components/ui/Button";

const STREAMS: { key: keyof Omit<RevenueMonth, "month">; label: string; tone: "primary" | "gold" | "green" | "coral" }[] = [
  { key: "campaigns", label: "Campaign fees", tone: "primary" },
  { key: "tickets", label: "Ticket fees", tone: "primary" },
  { key: "vouchers", label: "Voucher fees", tone: "gold" },
  { key: "sponsored", label: "Sponsored", tone: "gold" },
  { key: "messaging", label: "SMS & MMS", tone: "green" },
  { key: "addons", label: "Add-ons", tone: "green" },
];

const total = (m: RevenueMonth) => m.campaigns + m.vouchers + m.tickets + m.sponsored + m.messaging + m.addons;


// The first screen: the reference's quick-access tiles for what needs doing, the platform's
// headline numbers, then the queue itself and the latest admin actions.
export default function DashboardPage() {
  const { audit, influencerApprovals } = useAdmin();
  const attention = useAttention();

  const thisMonth = mockPlatformRevenue[mockPlatformRevenue.length - 1];
  const lastMonth = mockPlatformRevenue[mockPlatformRevenue.length - 2];
  const trend = Math.round(((total(thisMonth) - total(lastMonth)) / total(lastMonth)) * 100);
  const onSale = mockPlaceEvents.filter((e) => daysUntil(e.date) >= 0).length;
  const approvedInfluencers = 1 + mockInfluencerDirectory.length + mockInfluencerApplications.filter((a) => influencerApprovals[a.id] === "approved").length;
  const byCategory = { restaurant: 0, nail_salon: 0, spa: 0 };
  mockPlaces.forEach((p) => (byCategory[p.category] += 1));
  const maxStream = Math.max(...STREAMS.map((s) => thisMonth[s.key]));

  const queue: { id: string; title: string; meta: string; tag: string; tone: Tone; href: string }[] = [
    ...attention.pendingInfluencers.map((a) => ({ id: a.id, title: `${a.name} · ${a.handle}`, meta: `Influencer sign-up · ${fmtDate(a.submitted, false)}`, tag: "Approval", tone: "warning" as Tone, href: "/approvals?from=overview" })),
    ...attention.pendingOneTab.map((r) => ({ id: r.id, title: `${r.business} · One-Tab page`, meta: `${r.summary} · ${fmtDate(r.submitted, false)}`, tag: "Approval", tone: "warning" as Tone, href: "/approvals?from=overview" })),
    ...attention.openDisputes.map((d) => ({ id: d.id, title: d.reason, meta: `${d.business} · ${d.campaignTitle} · opened ${d.opened}`, tag: d.status === "open" ? "Dispute" : "Under review", tone: "danger" as Tone, href: "/disputes?from=overview" })),
    ...attention.dues.map((d) => ({ id: d.id, title: `${d.campaign} · ${d.handle}`, meta: `${money(d.amount)} unpaid · ${d.hoursLeft <= 0 ? "past the 72-hour window" : `${d.hoursLeft}h left`}`, tag: "Unpaid", tone: "gold" as Tone, href: "/payments?from=overview" })),
  ];

  return (
    <Page title="Overview">
      <Section label="Quick access">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile tone="brand" label="Approvals" value={attention.approvals} href="/approvals?from=overview" />
          <StatTile label="Open disputes" value={attention.openDisputes.length} href="/disputes?from=overview" />
          <StatTile label="Unpaid campaigns" value={attention.dues.length} href="/payments?from=overview" />
          <StatTile label="Events on sale" value={onSale} href="/events?from=overview" />
        </div>
      </Section>

      <Section label="Sparkr this month">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Sparkr revenue" value={money(total(thisMonth))} trendPct={trend} />
          <StatTile label="Businesses" value={mockPlaces.length} />
          <StatTile label="Influencers" value={approvedInfluencers} />
          <StatTile label="Customers" value={count(mockCustomers.length)} />
        </div>
      </Section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card flush className="lg:col-span-3">
          <CardHeader className="px-5 pt-5 sm:px-6 sm:pt-6" title="Needs attention" sub={`${queue.length} open`} aside={<Link href="/approvals?from=overview" className="text-sm font-semibold text-deep-blue hover:underline">Approvals</Link>} />
          {queue.length === 0 ? (
            <p className="px-6 pb-8 pt-2 text-center text-sm text-slate">Nothing waiting on you right now.</p>
          ) : (
            <Rows className="px-5 pb-2 sm:px-6">
              {queue.slice(0, 7).map((q) => (
                <Link key={q.id} href={q.href} className="flex items-center gap-4 py-3.5 transition-colors hover:bg-fill/60 -mx-2 px-2 rounded-lg">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{q.title}</p>
                    <p className="truncate text-xs text-slate">{q.meta}</p>
                  </div>
                  <Badge label={q.tag} tone={q.tone} />
                </Link>
              ))}
            </Rows>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={`Revenue by stream · ${thisMonth.month}`} sub={<span className="text-ink">{money(total(thisMonth))} to Sparkr</span>} aside={<Link href="/reports?from=overview" className="text-sm font-semibold text-deep-blue hover:underline">Reports</Link>} />
          <div className="mt-2 -mb-2">
            {STREAMS.map((s) => (
              <BarRow key={s.key} label={s.label} value={thisMonth[s.key]} max={maxStream} display={money(thisMonth[s.key])} tone={s.tone} labelClassName="text-ink" />
            ))}
          </div>
        </Card>
      </div>

      <Section
        label="Recent activity"
        aside={
          <Link href="/audit?from=overview">
            <LinkButton tabIndex={-1}>View log</LinkButton>
          </Link>
        }
      >
        <Card flush>
          <Table>
            <THead>
              <TR>
                <TH sticky>Action</TH>
                <TH>On</TH>
                <TH>Area</TH>
                <TH>By</TH>
                <TH>When</TH>
              </TR>
            </THead>
            <TBody>
              {audit.slice(0, 6).map((a) => (
                <TR key={a.id}>
                  <TD sticky className="font-semibold">
                    {a.action}
                  </TD>
                  <TD className="max-w-sm truncate">{a.target}</TD>
                  <TD>
                    <Badge label={AREA_LABEL[a.area].label} tone={AREA_LABEL[a.area].tone} />
                  </TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <Avatar name={a.by} size="sm" />
                      <span className="whitespace-nowrap">{a.by}</span>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap">
                    {fmtDate(a.date, false)} · {a.time}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      </Section>
    </Page>
  );
}
