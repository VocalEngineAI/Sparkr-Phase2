"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useAdmin, type MessageAudience } from "@/lib/admin-context";
import { fmtDate } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type Tone } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/Field";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";

type Filter = "all" | MessageAudience;

const AUDIENCE: Record<MessageAudience, { label: string; tone: Tone }> = {
  business: { label: "Business", tone: "info" },
  influencer: { label: "Influencer", tone: "gold" },
};

// Every message a staff member has sent out from anywhere in the panel — a business owner,
// an influencer, a dispute's both sides, a payment reminder — lands here, so there's one
// place to see what Sparkr has told people, not just what action was taken (the Audit Log).
export default function MessagesPage() {
  const { messages } = useAdmin();
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [viewing, setViewing] = useState<(typeof messages)[number] | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return messages.filter((m) => (filter === "all" || m.audience === filter) && (!needle || `${m.to} ${m.body} ${m.by}`.toLowerCase().includes(needle)));
  }, [messages, filter, q]);

  const toBusinesses = messages.filter((m) => m.audience === "business").length;
  const toInfluencers = messages.filter((m) => m.audience === "influencer").length;

  return (
    <Page title="Messages">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Sent" value={messages.length} />
        <StatTile label="To businesses" value={toBusinesses} />
        <StatTile label="To influencers" value={toInfluencers} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Filter>
          items={[
            { key: "all", label: "All", count: messages.length },
            { key: "business", label: "Businesses", count: toBusinesses },
            { key: "influencer", label: "Influencers", count: toInfluencers },
          ]}
          value={filter}
          onChange={setFilter}
          className="min-w-0 sm:flex-1"
        />
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recipient or message" icon={<Search size={16} />} className="sm:w-80" />
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState>No messages match.</EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>To</TH>
                <TH>Audience</TH>
                <TH>Message</TH>
                <TH>Sent by</TH>
                <TH>When</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((m) => (
                <TR key={m.id} onClick={() => setViewing(m)}>
                  <TD sticky className="font-semibold">
                    {m.to}
                  </TD>
                  <TD>
                    <Badge label={AUDIENCE[m.audience].label} tone={AUDIENCE[m.audience].tone} />
                  </TD>
                  <TD className="max-w-sm truncate">{m.body}</TD>
                  <TD>
                    <div className="flex items-center gap-2">
                      <Avatar name={m.by} size="sm" />
                      <span className="whitespace-nowrap">{m.by}</span>
                    </div>
                  </TD>
                  <TD className="whitespace-nowrap">
                    {fmtDate(m.date, false)} · {m.time}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.to ?? ""} description={viewing ? `${fmtDate(viewing.date, false)} · ${viewing.time} · ${viewing.by}` : undefined} size="sm">
        <p className="text-[15px] leading-6 text-ink">{viewing?.body}</p>
      </Modal>
    </Page>
  );
}
