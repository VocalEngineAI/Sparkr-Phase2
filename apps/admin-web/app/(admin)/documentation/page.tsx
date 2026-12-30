"use client";

import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { useAdmin } from "@/lib/admin-context";
import { Page } from "@/components/admin/Page";
import { Card, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Tabs } from "@/components/ui/Tabs";
import { Button, TrashButton } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

type App = "business" | "influencer" | "customer";
type ContentType = "terms" | "faqs" | "privacy";
type LegalSection = { id: string; title: string; body: string };

let nextId = 1000;

// No backend to publish to yet — same rule as Feature Control: editing here only updates
// admin's own view, and each app still ships its own hardcoded copy until a real content
// pipeline exists. This is the one place Terms, Help & Support (per app) and the
// Privacy Policy (new — none of the three apps has one yet) can be drafted and kept in sync.
const SEED_TERMS: Record<App, LegalSection[]> = {
  business: [
    { id: "bt_1", title: "Influencer campaigns", body: "Sparkr takes 10–15% of paid campaigns depending on tier, or nothing on barter campaigns. Hired influencers are paid out once the visit is confirmed." },
    { id: "bt_2", title: "Vouchers & gift cards", body: "Sparkr takes a 5% fee on every voucher and gift card sold through the app. Funds settle to your connected Stripe account." },
    { id: "bt_3", title: "Happy hours & deals", body: "Happy hours, flash deals and limited-time offers are free to run. Sponsoring one for a top carousel spot is a paid add-on." },
    { id: "bt_4", title: "Member promotions", body: "Member-only offers don't cost anything extra to run and are visible only to your business's members." },
    { id: "bt_5", title: "Membership & coins", body: "You set your own coin reward rate and expiry. Sparkr doesn't take a cut of the coins themselves." },
    { id: "bt_6", title: "Messaging", body: "SMS and MMS blasts are billed per message at the rate shown in Fees & Pricing, charged to your wallet balance." },
    { id: "bt_7", title: "Reservations", body: "Reservations, waitlists and deposits are free features. Deposit amounts and cancellation windows are entirely up to you." },
    { id: "bt_8", title: "Analytics", body: "Basic analytics are included for every business. The exportable report add-on is priced separately." },
    { id: "bt_9", title: "One-Tab", body: "One-Tab pages are reviewed by Sparkr before going live and include physical NFC tags mailed to your business." },
  ],
  influencer: [
    { id: "it_1", title: "Campaigns", body: "Applying to a campaign is free. Paid campaigns pay out after Sparkr's fee; barter campaigns pay in dining or service credit only." },
    { id: "it_2", title: "Linked accounts", body: "A platform must be verified by Sparkr before campaigns on that platform become visible to you." },
    { id: "it_3", title: "Messages", body: "Messages with businesses and Sparkr staff happen inside the app. Sparkr may read messages if a dispute is opened." },
    { id: "it_4", title: "Payments", body: "Payouts are sent to your connected Stripe account once a business confirms your visit or posting." },
    { id: "it_5", title: "Event promotions", body: "Promo codes you're approved for earn a commission per ticket sold, set by the business." },
    { id: "it_6", title: "Disputes", body: "Either side can raise a dispute. Sparkr reviews the details from both parties before resolving it." },
  ],
  customer: [
    { id: "ct_1", title: "Your account", body: "One Sparkr account works across every business you join. You can delete your account at any time from Me → Settings." },
    { id: "ct_2", title: "Memberships & coins", body: "Joining a business is free. Coins are earned per business, at that business's own rate, and may expire." },
    { id: "ct_3", title: "Top-ups", body: "Wallet top-ups are optional and only available where a business has turned the feature on." },
    { id: "ct_4", title: "Vouchers & gift cards", body: "Purchases are final once redeemed. Unused vouchers and gift cards follow the validity shown at purchase." },
    { id: "ct_5", title: "Reservations & waitlists", body: "Some reservations require a deposit, shown before you confirm. Cancellation windows are set by the business." },
    { id: "ct_6", title: "Event tickets", body: "Ticket purchases are final. Promo codes are applied at checkout and may be limited to influencer referral codes." },
    { id: "ct_7", title: "Memories & posts", body: "Photos you share to Memories are visible to other customers of that business and may be removed by Sparkr if reported." },
  ],
};

// Business and customer FAQs mirror what's actually hardcoded today (business-app's
// mockFaqs, customer-app's own FAQS array). The influencer side has no Help screen yet, so
// these are drafted here first.
const SEED_FAQS: Record<App, LegalSection[]> = {
  business: [
    { id: "bf_1", title: "When do I pay influencers on paid campaigns?", body: "Within 72 hours of approving their post, from your Sparkr wallet. Sparkr deducts its platform fee and the rest goes to the influencer." },
    { id: "bf_2", title: "What happens if I don't review a post?", body: "Posts you don't respond to within 7 days of submission are approved automatically." },
    { id: "bf_3", title: "Can I get a refund on a wallet top-up?", body: "No. Wallet top-ups are non-refundable, but the balance never expires." },
    { id: "bf_4", title: "Who handles reservation deposits?", body: "You do. Sparkr collects deposits at booking, but your restaurant is responsible for managing each deposit against the final bill." },
    { id: "bf_5", title: "How do Sparkr Coins work?", body: "1 coin = $1 at your business only. Staff scan the customer's QR at checkout to add or redeem coins, at the reward rate you set." },
  ],
  influencer: [
    { id: "if_1", title: "When do I get paid for a campaign?", body: "Once the business approves your post, paid campaigns pay out to your connected Stripe account within 72 hours." },
    { id: "if_2", title: "Why can't I see campaigns on one of my platforms?", body: "Sparkr has to verify a linked platform before campaigns for it show up in Discover." },
    { id: "if_3", title: "What happens if a business doesn't pay?", body: "Open a dispute from the campaign. Sparkr reviews it and can disable or ban a business that doesn't pay within the window." },
    { id: "if_4", title: "How do referral codes work for events?", body: "Approved codes earn you a commission per ticket sold — the rate is set by the business running the event." },
  ],
  customer: [
    { id: "cf_1", title: "How do I join a business?", body: "Open its page and tap Join free. Your Sparkr account fills in the details, so it's one tap." },
    { id: "cf_2", title: "How do coins work?", body: "Show your member card's QR when you pay. The business adds coins for the bill, and each coin is worth $1 off at that business only." },
    { id: "cf_3", title: "Do coins expire?", body: "Some businesses set an expiry. The card's page under Me shows any coins about to expire." },
    { id: "cf_4", title: "What's a top-up?", body: "Some businesses let you buy coins ahead of time, sometimes with bonus coins. It's paid to the business, and the coins spend there." },
    { id: "cf_5", title: "Where are my tickets?", body: "Activity → My Tickets. Each ticket has its own QR for the door, and a copy is emailed to you." },
    { id: "cf_6", title: "How do I use a voucher or gift card?", body: "Open it from Activity and show the QR at the counter. To redeem a voucher you need to be a member of the business, which is free. It works only at the business it's from." },
    { id: "cf_7", title: "How do I cancel a reservation?", body: "Activity → Bookings, open it and tap Cancel booking. Deposits and refunds are handled by the business." },
  ],
};

const SEED_PRIVACY: LegalSection[] = [
  { id: "p_1", title: "Information we collect", body: "Account details you provide (name, email, phone), activity within the apps (visits, purchases, posts) and device information." },
  { id: "p_2", title: "How we use it", body: "To run your account, process payments, show relevant offers, and improve the Sparkr product across all three apps." },
  { id: "p_3", title: "Sharing & third parties", body: "Payment processing runs through Stripe. Businesses see only the activity tied to their own members — never another business's data." },
  { id: "p_4", title: "Your choices & rights", body: "You can review, correct or delete your account data at any time, and opt out of marketing SMS/MMS independently of transactional messages." },
  { id: "p_5", title: "Contact us", body: "Questions about this policy can be sent to privacy@sparkr.app." },
];

const TYPE_LABEL: Record<ContentType, string> = { terms: "Terms & Conditions", faqs: "Help & Support", privacy: "Privacy Policy" };
const APP_LABEL: Record<App, string> = { business: "Business app", influencer: "Influencer side", customer: "Customer app" };
const FIELD_LABEL: Record<ContentType, { title: string; body: string }> = {
  terms: { title: "Title", body: "Body" },
  faqs: { title: "Question", body: "Answer" },
  privacy: { title: "Title", body: "Body" },
};

function LegalCard({ section, bodyLabel, onSave, onDelete }: { section: LegalSection; bodyLabel: string; onSave: (body: string) => void; onDelete: () => void }) {
  const [body, setBody] = useState(section.body);
  const dirty = body !== section.body;
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-bold text-ink">{section.title}</p>
        <TrashButton aria-label={`Delete ${section.title}`} onClick={onDelete} />
      </div>
      <Textarea className="mt-2" label={bodyLabel} value={body} onChange={(e) => setBody(e.target.value)} rows={3} />
      {dirty ? (
        <div className="mt-3 flex justify-end">
          <Button size="sm" onClick={() => onSave(body)}>
            Save
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

export default function DocumentationPage() {
  const { act } = useAdmin();
  const [type, setType] = useState<ContentType>("terms");
  const [app, setApp] = useState<App>("business");
  const [terms, setTerms] = useState(SEED_TERMS);
  const [faqs, setFaqs] = useState(SEED_FAQS);
  const [privacy, setPrivacy] = useState(SEED_PRIVACY);
  const [adding, setAdding] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");

  const perApp = type === "terms" ? terms : type === "faqs" ? faqs : undefined;
  const setPerApp = type === "terms" ? setTerms : type === "faqs" ? setFaqs : undefined;
  const sections = perApp ? perApp[app] : privacy;
  const totalSections =
    terms.business.length + terms.influencer.length + terms.customer.length + faqs.business.length + faqs.influencer.length + faqs.customer.length + privacy.length;

  const scopeLabel = perApp ? `${APP_LABEL[app]} · ${TYPE_LABEL[type]}` : `${TYPE_LABEL[type]} · all apps`;

  const saveSection = (id: string, body: string) => {
    const title = sections.find((s) => s.id === id)?.title ?? "";
    if (perApp && setPerApp) setPerApp((t) => ({ ...t, [app]: t[app].map((s) => (s.id === id ? { ...s, body } : s)) }));
    else setPrivacy((list) => list.map((s) => (s.id === id ? { ...s, body } : s)));
    act("features", `Updated ${TYPE_LABEL[type]}`, perApp ? `${APP_LABEL[app]} · ${title}` : title, "info");
  };

  const deleteSection = (id: string) => {
    const title = sections.find((s) => s.id === id)?.title ?? "";
    if (perApp && setPerApp) setPerApp((t) => ({ ...t, [app]: t[app].filter((s) => s.id !== id) }));
    else setPrivacy((list) => list.filter((s) => s.id !== id));
    act("features", `Removed ${TYPE_LABEL[type]} entry`, perApp ? `${APP_LABEL[app]} · ${title}` : title, "error");
  };

  const addSection = (e: FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() || !draftBody.trim()) return;
    const section: LegalSection = { id: `sec_${nextId++}`, title: draftTitle.trim(), body: draftBody.trim() };
    if (perApp && setPerApp) setPerApp((t) => ({ ...t, [app]: [...t[app], section] }));
    else setPrivacy((list) => [...list, section]);
    act("features", `Added ${TYPE_LABEL[type]} entry`, perApp ? `${APP_LABEL[app]} · ${section.title}` : section.title);
    setAdding(false);
    setDraftTitle("");
    setDraftBody("");
  };

  return (
    <Page
      title="Documentation"
      action={
        <Button onClick={() => setAdding(true)}>
          <Plus size={16} /> New entry
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatTile label="Total entries" value={totalSections} />
        <StatTile label="Terms sections" value={terms.business.length + terms.influencer.length + terms.customer.length} />
        <StatTile label="FAQs" value={faqs.business.length + faqs.influencer.length + faqs.customer.length} />
        <StatTile label="Privacy sections" value={privacy.length} />
      </div>

      <Tabs<ContentType> items={[{ key: "terms", label: "Terms & Conditions" }, { key: "faqs", label: "Help & Support" }, { key: "privacy", label: "Privacy Policy" }]} value={type} onChange={setType} />

      {perApp ? (
        <Tabs<App>
          items={[
            { key: "business", label: "Business app", count: perApp.business.length },
            { key: "influencer", label: "Influencer side", count: perApp.influencer.length },
            { key: "customer", label: "Customer app", count: perApp.customer.length },
          ]}
          value={app}
          onChange={setApp}
        />
      ) : null}

      <Section label={scopeLabel}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {sections.map((s) => (
            <LegalCard key={s.id} section={s} bodyLabel={FIELD_LABEL[type].body} onSave={(body) => saveSection(s.id, body)} onDelete={() => deleteSection(s.id)} />
          ))}
        </div>
      </Section>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title={`New ${scopeLabel} entry`}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" form="legal-form" disabled={!draftTitle.trim() || !draftBody.trim()}>
              Add
            </Button>
          </>
        }
      >
        <form id="legal-form" onSubmit={addSection} className="flex flex-col gap-4">
          <Input label={FIELD_LABEL[type].title} required value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} placeholder={type === "faqs" ? "e.g. How do I cancel?" : "e.g. Refunds"} autoFocus />
          <Textarea label={FIELD_LABEL[type].body} required value={draftBody} onChange={(e) => setDraftBody(e.target.value)} rows={4} placeholder="What this tells them" />
        </form>
      </Modal>
    </Page>
  );
}
