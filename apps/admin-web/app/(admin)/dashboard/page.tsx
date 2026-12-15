import Link from "next/link";
import { AlertTriangle, Coins, LayoutDashboard, ShieldAlert, Store, Ticket, Users, Wallet } from "lucide-react";
import { mockBusiness, mockCreator, mockCreatorDisputes, mockOneTab, mockPlaces, mockTickets } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function DashboardPage() {
  const openDisputes = mockCreatorDisputes.filter((d) => d.status === "open");
  const pendingApprovals = (mockCreator.approval !== "approved" ? 1 : 0) + (mockOneTab.status === "in_review" ? 1 : 0);

  return (
    <div className="flex flex-col admin-section-gap">
      <div>
        <h1 className="admin-title font-bold text-primary">Overview</h1>
        <p className="mt-1 text-sm text-secondary">Cross-app metrics for every business, customer and influencer on Sparkr.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Store} label="Businesses on Sparkr" value={mockPlaces.length} />
        <StatCard icon={Users} label="Members (Tang Sushie)" value={mockBusiness.memberCount.toLocaleString()} />
        <StatCard icon={Coins} label="Coins outstanding" value={mockBusiness.coinsOutstanding.toLocaleString()} />
        <StatCard icon={Wallet} label="Business wallet balance" value={money(mockBusiness.walletBalance)} />
        <StatCard icon={Ticket} label="Event tickets sold" value={mockTickets.length} />
        <StatCard
          icon={ShieldAlert}
          label="Approvals pending"
          value={pendingApprovals}
          iconClassName={pendingApprovals ? "bg-warning/10 text-warning" : "bg-success/10 text-success"}
        />
        <StatCard
          icon={AlertTriangle}
          label="Open disputes"
          value={openDisputes.length}
          iconClassName={openDisputes.length ? "bg-danger/10 text-danger" : "bg-success/10 text-success"}
        />
        <StatCard icon={LayoutDashboard} label="One-Tab pages live" value={mockOneTab.status === "live" ? 1 : 0} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
            <Link href="/disputes" className="text-sm font-semibold text-brand-blue hover:underline">
              View disputes
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {openDisputes.length === 0 ? (
              <p className="text-sm text-secondary">Nothing open right now.</p>
            ) : (
              openDisputes.map((d) => (
                <div key={d.id} className="flex items-start justify-between gap-3 rounded-lg border border-subtle p-3">
                  <div>
                    <p className="text-sm font-semibold text-primary">{d.reason}</p>
                    <p className="mt-0.5 text-xs text-secondary">
                      {d.business} · {d.campaignTitle} · opened {d.opened}
                    </p>
                  </div>
                  <Badge label="Open" tone="danger" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Influencer profile</CardTitle>
            <Link href="/approvals" className="text-sm font-semibold text-brand-blue hover:underline">
              View approvals
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center justify-between rounded-lg border border-subtle p-3">
              <div>
                <p className="text-sm font-semibold text-primary">{mockCreator.name}</p>
                <p className="mt-0.5 text-xs text-secondary">
                  {mockCreator.title} · {mockCreator.pastCollabs} past collabs
                </p>
              </div>
              <Badge label={mockCreator.approval === "approved" ? "Approved" : mockCreator.approval === "pending" ? "In review" : "Changes needed"} tone={mockCreator.approval === "approved" ? "success" : "warning"} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-subtle p-3">
              <div>
                <p className="text-sm font-semibold text-primary">{mockBusiness.name} · One-Tab page</p>
                <p className="mt-0.5 text-xs text-secondary">{mockOneTab.url}</p>
              </div>
              <Badge label={mockOneTab.status === "live" ? "Live" : mockOneTab.status === "in_review" ? "In review" : mockOneTab.status} tone={mockOneTab.status === "live" ? "success" : "warning"} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
