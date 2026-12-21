import React, { useState } from "react";
import { View } from "react-native";
import { mockCampaigns, mockHiredInfluencers, type GuideArticle } from "@sparkr/shared";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import Field from "@sparkr/ui/components/Field";
import { Button, Text } from "@sparkr/ui/components/kit";
import { PhotoStrip } from "@sparkr/ui/components/PhotoPicker";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";

// Help & Support's sheets: a reader for the user-guide articles, and the two forms that go
// to the Sparkr team — a dispute about a campaign (slide 43: either side can raise one when
// the terms weren't met) and a general problem report. Sending is mocked until the backend
// lands; the forms validate and clear exactly as they will then. Like every sheet, they carry
// labels, hints, live counts and inline errors only.

/** One guide article, read in place. */
export function GuideArticleSheet({ article, onClose }: { article: GuideArticle | null; onClose: () => void }) {
  return (
    <BottomSheet visible={!!article} onClose={onClose} title={article?.title ?? ""}>
      {article ? (
        <View className="pb-3">
          <Text className="text-sm text-textMuted leading-5">{article.intro}</Text>
          {article.sections.map((s) => (
            <View key={s.heading} className="mt-5">
              <Text className="font-bold">{s.heading}</Text>
              <Text className="text-sm text-textMuted leading-5 mt-1">{s.body}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </BottomSheet>
  );
}

const DISPUTE_REASONS = [
  { key: "no_post", label: "The post never went up" },
  { key: "not_as_agreed", label: "The post wasn't what we agreed" },
  { key: "no_show", label: "Didn't show up for the visit" },
  { key: "other", label: "Something else" },
] as const;
type DisputeReason = (typeof DISPUTE_REASONS)[number]["key"];

const MIN_DETAIL = 20;
const MAX_DETAIL = 500;
const MAX_SHOTS = 3;

/** The live count under a details field, or how far it is from the minimum. */
const detailCount = (text: string) => {
  const n = text.trim().length;
  return n < MIN_DETAIL ? `${n}/${MAX_DETAIL} · at least ${MIN_DETAIL} characters` : `${n}/${MAX_DETAIL}`;
};

/** Screenshots as evidence: the shared strip, tall tiles since a screenshot is a phone screen. */
function Screenshots({ shots, onChange }: { shots: string[]; onChange: (shots: string[]) => void }) {
  return <PhotoStrip photos={shots} onChange={onChange} max={MAX_SHOTS} size={72} portrait coverLabel={null} addLabel="Add screenshot" inset />;
}

/** Raise a dispute about a campaign: which one, what went wrong, the details, optional proof. */
export function DisputeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const toast = useToast();
  // Disputes are about campaigns that ran, so drafts stay out of the list.
  const campaigns = mockCampaigns.filter((c) => c.status !== "draft");
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [influencerId, setInfluencerId] = useState<string | null>(null);
  const [reason, setReason] = useState<DisputeReason | null>(null);
  const [details, setDetails] = useState("");
  const [shots, setShots] = useState<string[]>([]);
  const [picking, setPicking] = useState<"campaign" | "influencer" | "reason" | null>(null);
  const [sending, setSending] = useState(false);

  const campaign = campaigns.find((c) => c.id === campaignId);
  // Only the influencers hired on the chosen campaign can be disputed.
  const hired = campaign
    ? mockHiredInfluencers.filter((h) => h.campaignTitle === campaign.title)
    : mockHiredInfluencers.filter((h, i, all) => all.findIndex((x) => x.handle === h.handle) === i);
  const influencer = hired.find((h) => h.id === influencerId);
  const ready = !!campaign && !!influencer && !!reason && details.trim().length >= MIN_DETAIL;

  const reset = () => {
    setCampaignId(null);
    setInfluencerId(null);
    setReason(null);
    setDetails("");
    setShots([]);
  };
  const close = () => {
    reset();
    onClose();
  };
  const send = () => {
    if (!ready) return;
    setSending(true);
    setTimeout(() => {
      setSending(false);
      close();
      toast.success("Dispute sent", "The Sparkr team reviews every dispute and will message you here.");
    }, 700);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title="Raise a dispute"
      footer={
        <Button onPress={send} disabled={!ready || sending}>
          <Text>{sending ? "Sending…" : "Send to Sparkr"}</Text>
        </Button>
      }
    >
      <View className="gap-2">
        <SelectField label="Campaign" value={campaign?.title} placeholder="Campaign" onPress={() => setPicking("campaign")} />
        <SelectField
          label="Influencer"
          value={influencer ? `${influencer.handle} · ${influencer.name}` : undefined}
          placeholder="Influencer"
          onPress={() => setPicking("influencer")}
        />
        <SelectField
          label="What went wrong"
          value={reason ? DISPUTE_REASONS.find((r) => r.key === reason)?.label : undefined}
          placeholder="What went wrong"
          onPress={() => setPicking("reason")}
        />
        <Field
          label="What happened"
          hint="e.g. Agreed on a Reel by Dec 10; nothing was posted"
          value={details}
          onChangeText={(v) => setDetails(v.slice(0, MAX_DETAIL))}
          multiline
          helper={detailCount(details)}
        />
        <View className="mt-2">
          <Screenshots shots={shots} onChange={setShots} />
        </View>
      </View>

      {/* Pickers stack inside this sheet (iOS shows one modal tree at a time) */}
      <PickerSheet
        visible={picking === "campaign"}
        onClose={() => setPicking(null)}
        title="Which campaign?"
        options={campaigns.map((c) => ({ key: c.id, label: c.title }))}
        value={campaignId}
        onSelect={(id) => {
          setCampaignId(id);
          setInfluencerId(null);
        }}
      />
      <PickerSheet
        visible={picking === "influencer"}
        onClose={() => setPicking(null)}
        title="Which influencer?"
        options={hired.map((h) => ({ key: h.id, label: `${h.handle} · ${h.name}` }))}
        value={influencerId}
        onSelect={setInfluencerId}
      />
      <PickerSheet
        visible={picking === "reason"}
        onClose={() => setPicking(null)}
        title="What went wrong?"
        options={DISPUTE_REASONS.map((r) => ({ key: r.key, label: r.label }))}
        value={reason}
        onSelect={setReason}
      />
    </BottomSheet>
  );
}

const PROBLEM_AREAS = [
  ["campaigns", "Influencer campaigns"],
  ["bookings", "Reservations & events"],
  ["wallet", "Wallet & payments"],
  ["customers", "Customers, coins & messages"],
  ["google", "Google & social"],
  ["account", "My account or the app itself"],
  ["other", "Other"],
] as const;
type ProblemArea = (typeof PROBLEM_AREAS)[number][0];

/** Report a problem: where it happened, what happened, optional screenshots. */
export function ReportProblemSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const toast = useToast();
  const [area, setArea] = useState<ProblemArea | null>(null);
  const [details, setDetails] = useState("");
  const [shots, setShots] = useState<string[]>([]);
  const [areaOpen, setAreaOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const ready = !!area && details.trim().length >= MIN_DETAIL;

  const close = () => {
    setArea(null);
    setDetails("");
    setShots([]);
    onClose();
  };
  const send = () => {
    if (!ready) return;
    setSending(true);
    setTimeout(() => {
      setSending(false);
      close();
      toast.success("Thanks, we've got it", "Support replies by email, usually within a day.");
    }, 700);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title="Report a problem"
      footer={
        <Button onPress={send} disabled={!ready || sending}>
          <Text>{sending ? "Sending…" : "Send report"}</Text>
        </Button>
      }
    >
      <View className="gap-2">
        <SelectField label="Where" value={area ? PROBLEM_AREAS.find(([k]) => k === area)?.[1] : undefined} placeholder="Where" onPress={() => setAreaOpen(true)} />
        <Field
          label="What happened"
          hint="e.g. The QR scanner wouldn't open at the counter"
          value={details}
          onChangeText={(v) => setDetails(v.slice(0, MAX_DETAIL))}
          multiline
          helper={detailCount(details)}
        />
        <View className="mt-2">
          <Screenshots shots={shots} onChange={setShots} />
        </View>
      </View>

      <PickerSheet
        visible={areaOpen}
        onClose={() => setAreaOpen(false)}
        title="Where did it happen?"
        options={PROBLEM_AREAS.map(([key, label]) => ({ key, label }))}
        value={area}
        onSelect={setArea}
      />
    </BottomSheet>
  );
}
