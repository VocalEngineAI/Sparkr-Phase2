import React, { useMemo, useState } from "react";
import { Alert, View } from "react-native";
import {
  mockApplicants,
  mockInfluencerDirectory,
  mockInfluencerVisits,
  mockPostReviews,
  type Campaign,
  type CampaignApplicant,
  type InfluencerPlatform,
  type InfluencerProfile,
  type InfluencerVisit,
} from "@sparkr/shared";
import {
  Actions,
  Avatar,
  Badge,
  Button,
  Card,
  Chips,
  compact,
  EmptyState,
  ListCard,
  ListRow,
  money,
  OptionCard,
  PlatformIcon,
  PlatformRow,
  ProgressBar,
  Screen,
  Section,
  Segmented,
  Text,
  tileTone,
  useHeaderButton,
} from "@sparkr/ui/components/kit";
import { formatMinutes, isoDate } from "@sparkr/ui/components/DateTimeSheets";
import { useToast } from "@sparkr/ui/components/Toast";
import { InfluencerSheet, type InfluencerSummary } from "../../../components/business/marketing/InfluencerSheet";
import { MessageSheet } from "../../../components/business/marketing/MessageSheet";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { useMarketing } from "../../../context/MarketingContext";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";
import { CampaignCoverMedia } from "../../../components/CampaignCoverMedia";
import { CampaignSheet } from "../../../components/business/marketing/CampaignSheet";

// Feature 1: create campaigns, see booked visits, review applications, hire influencers, review live posts.
// Campaigns live in MarketingContext so the builder screen can add and edit them; posts to
// review, applicants and the directory are screen state on sample data.

const CHANGE_PRESETS = [
  "Please add #tangsushie and tag @tangsushie in the caption.",
  "Could you mention the follower offer and your code in the caption?",
  "Please remove the competitor mention from the caption.",
];

type Profile = { kind: "applicant"; a: CampaignApplicant } | { kind: "directory"; i: InfluencerProfile };

export default function CampaignsScreen({ navigation }: MarketingScreenProps<"Campaigns">) {
  const { campaigns, updateCampaign, removeCampaign } = useMarketing();
  const [status, setStatus] = useState<Campaign["status"]>("active");
  const [reviews, setReviews] = useState(mockPostReviews);
  const [applicants, setApplicants] = useState(mockApplicants);
  const [changesFor, setChangesFor] = useState<string | null>(null); // review id with the message sheet open
  const [profile, setProfile] = useState<Profile | null>(null);
  const [inviting, setInviting] = useState<InfluencerProfile | null>(null); // directory influencer picking a campaign
  const toast = useToast();

  const [builder, setBuilder] = useState<{ open: boolean; campaignId?: string }>({ open: false });
  const [menuFor, setMenuFor] = useState<Campaign | null>(null);
  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setBuilder({ open: true }) });

  const count = (s: Campaign["status"]) => campaigns.filter((c) => c.status === s).length;
  const shown = campaigns.filter((c) => c.status === status);
  const openCampaigns = campaigns.filter((c) => c.status === "active" && c.slotsFilled < c.slotsTotal);

  const publish = (id: string) => {
    updateCampaign(id, { status: "active" });
    setStatus("active");
    toast.success("Campaign published", "Influencers can apply now.");
  };

  const approve = (id: string) => {
    setReviews((list) => list.filter((r) => r.id !== id));
    toast.success("Post approved", "Paid from your wallet within 72 hours.");
  };

  const requestChanges = () => {
    const r = reviews.find((x) => x.id === changesFor);
    setChangesFor(null);
    if (r) toast.success(`Sent to ${r.handle}`, "The 7-day approval window pauses until they reply.");
  };

  const hire = (a: CampaignApplicant) => {
    setApplicants((list) => list.filter((x) => x.id !== a.id));
    setProfile(null);
    const c = campaigns.find((x) => x.title === a.campaignTitle);
    if (c) updateCampaign(c.id, { slotsFilled: Math.min(c.slotsTotal, c.slotsFilled + 1), applicants: Math.max(0, c.applicants - 1) });
    toast.success(`${a.handle} hired`, "They get a unique code to share with followers.");
  };

  const decline = (a: CampaignApplicant) =>
    Alert.alert(`Decline ${a.handle}?`, "They're told the campaign isn't taking them this time. Their application is removed.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Decline",
        style: "destructive",
        onPress: () => {
          setApplicants((list) => list.filter((x) => x.id !== a.id));
          setProfile(null);
          const c = campaigns.find((x) => x.title === a.campaignTitle);
          if (c) updateCampaign(c.id, { applicants: Math.max(0, c.applicants - 1) });
          toast.info(`${a.handle} declined`);
        },
      },
    ]);

  const remove = (c: Campaign) =>
    Alert.alert(`Delete ${c.title}?`, c.status === "active" ? "Influencers can't apply any more. Anyone already hired keeps their booking. This can't be undone." : "The draft is removed. This can't be undone.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          removeCampaign(c.id);
          toast.info("Campaign deleted", `"${c.title}" is gone.`);
        },
      },
    ]);

  const invite = (i: InfluencerProfile, campaignId: string) => {
    const c = campaigns.find((x) => x.id === campaignId);
    setInviting(null);
    toast.success(`${i.handle} invited`, c ? `They'll see ${c.title} in their invitations.` : undefined);
  };

  const summaryOf = (p: Profile): InfluencerSummary =>
    p.kind === "applicant"
      ? {
          handle: p.a.handle,
          name: p.a.name,
          location: p.a.location,
          pastCollabs: p.a.pastCollabs,
          accounts: [{ platform: p.a.platform, followers: p.a.followers }],
          partySize: p.a.partySize,
          campaignTitle: p.a.campaignTitle,
        }
      : { handle: p.i.handle, name: p.i.name, location: p.i.location, category: p.i.category, pastCollabs: p.i.pastCollabs, accounts: p.i.accounts };

  return (
    <Screen jumpLinks={[{ key: "visits", label: "Visits", icon: "calendar-outline" }, { key: "reviews", label: "Posts to review", icon: "checkmark-done-outline" }, { key: "applicants", label: "Applicants", icon: "people-outline" }, { key: "find", label: "Find influencers", icon: "search-outline" }]}>
      <View>
        <Segmented
          options={[
            ["active", `Active (${count("active")})`],
            ["draft", `Drafts (${count("draft")})`],
            ["completed", `Done (${count("completed")})`],
          ]}
          value={status}
          onChange={setStatus}
          className="mb-3"
        />
        <View className="gap-3">
          {shown.length === 0 ? (
            <EmptyState
              icon="megaphone-outline"
              title={status === "active" ? "No campaigns running" : status === "draft" ? "No drafts" : "Nothing finished yet"}
              detail={status === "completed" ? "Campaigns show up here once their last post is approved." : "Create one and verified influencers can apply."}
              action={
                status === "completed" ? undefined : (
                  <Button className="px-5" onPress={() => setBuilder({ open: true })}>
                    <Text>New campaign</Text>
                  </Button>
                )
              }
            />
          ) : (
            shown.map((c) => <CampaignCard key={c.id} c={c} onPress={() => setMenuFor(c)} />)
          )}
        </View>
      </View>

      <ScheduledVisits onOpen={(v) => navigation.navigate("InfluencerChat", { threadId: v.threadId })} />

      <Section id="reviews" title="Posts to review">
        {reviews.length === 0 ? (
          <EmptyState icon="checkmark-done-outline" title="You're all caught up" detail="New posts land here, with 7 days to review before they approve themselves." />
        ) : (
          <View className="gap-3">
            {reviews.map((r) => (
              <Card key={r.id}>
                <View className="flex-row items-center gap-2">
                  <PlatformIcon platform={r.platform} size={18} />
                  <Text className="font-semibold flex-1">{r.handle}</Text>
                  <Badge label={r.autoApprovesIn} tone="warning" icon="time-outline" />
                </View>
                <Text className="text-xs text-textMuted mt-1">
                  {r.campaignTitle} · {r.submitted}
                </Text>
                <View className="bg-muted rounded-xl p-3 mt-3">
                  <Text className="text-sm">{r.caption}</Text>
                </View>
                <Actions>
                  <Button variant="outline" size="sm" onPress={() => setChangesFor(r.id)}>
                    <Text>Request changes</Text>
                  </Button>
                  <Button size="sm" onPress={() => approve(r.id)}>
                    <Text>Approve</Text>
                  </Button>
                </Actions>
              </Card>
            ))}
          </View>
        )}
      </Section>

      <Section id="applicants" title="Applicants">
        {applicants.length === 0 ? (
          <EmptyState icon="people-outline" title="No new applications" detail="Influencers who apply to an open campaign show up here." />
        ) : (
          <View className="gap-3">
            {applicants.map((a) => (
              <Card key={a.id}>
                <View className="flex-row items-center gap-2">
                  <PlatformIcon platform={a.platform} size={18} />
                  <Text className="font-semibold">{a.handle}</Text>
                  <Text className="text-sm text-textMuted">· {compact(a.followers)} followers</Text>
                </View>
                <Text className="text-sm text-textMuted mt-1">
                  {a.name} · {a.location} · {a.pastCollabs} past collabs · party of {a.partySize}
                </Text>
                <Text className="text-xs text-textMuted mt-1">Applied to {a.campaignTitle}</Text>
                <Actions>
                  <Button variant="ghost" size="sm" onPress={() => decline(a)}>
                    <Text>Decline</Text>
                  </Button>
                  <Button variant="outline" size="sm" onPress={() => setProfile({ kind: "applicant", a })}>
                    <Text>Profile</Text>
                  </Button>
                  <Button size="sm" onPress={() => hire(a)}>
                    <Text>Hire</Text>
                  </Button>
                </Actions>
              </Card>
            ))}
          </View>
        )}
      </Section>

      <FindInfluencers onOpen={(i) => setProfile({ kind: "directory", i })} />

      <MessageSheet
        visible={!!changesFor}
        onClose={() => setChangesFor(null)}
        title="Request changes"
        subtitle="Caption and hashtag changes only. Sent through in-app messaging."
        quote={reviews.find((r) => r.id === changesFor)?.caption}
        presets={CHANGE_PRESETS}
        onSend={requestChanges}
      />

      <InfluencerSheet
        influencer={profile ? summaryOf(profile) : null}
        onClose={() => setProfile(null)}
        action={profile?.kind === "applicant" ? "hire" : "invite"}
        onAction={() => {
          if (!profile) return;
          if (profile.kind === "applicant") hire(profile.a);
          else {
            const i = profile.i;
            setProfile(null);
            setTimeout(() => setInviting(i), 250);
          }
        }}
        onDecline={profile?.kind === "applicant" ? () => decline(profile.a) : undefined}
      />

      <PickerSheet
        visible={!!inviting}
        onClose={() => setInviting(null)}
        title={inviting ? `Invite ${inviting.handle}` : "Invite"}
        subtitle={openCampaigns.length ? "Which campaign should they apply to?" : "Publish a campaign with open slots first."}
        options={openCampaigns.map((c) => ({
          key: c.id,
          label: `${c.title} · ${c.slotsTotal - c.slotsFilled} open`,
          icon: "megaphone-outline" as const,
        }))}
        onSelect={(id) => inviting && invite(inviting, id)}
      />

      {/* One campaign's menu */}
      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor?.title ?? "Campaign"}
        subtitle={menuFor ? `${menuFor.startDate} – ${menuFor.endDate} · ${menuFor.branch}` : undefined}
        options={[
          ...(menuFor?.status === "draft" ? [{ key: "publish", label: "Publish", icon: "paper-plane-outline" as const, tone: "success" as const }] : []),
          ...(menuFor?.status !== "completed" ? [{ key: "edit", label: "Edit", icon: "create-outline" as const }] : []),
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const c = menuFor;
          setMenuFor(null);
          if (!c) return;
          setTimeout(() => {
            if (k === "publish") publish(c.id);
            if (k === "edit") setBuilder({ open: true, campaignId: c.id });
            if (k === "delete") remove(c);
          }, 250);
        }}
      />
      <CampaignSheet visible={builder.open} campaignId={builder.campaignId} onClose={() => setBuilder((b) => ({ ...b, open: false }))} />
    </Screen>
  );
}

/** "Today", "Tomorrow" or "Sunday, January 3". */
function visitDay(iso: string) {
  const d = new Date();
  if (iso === isoDate(d)) return "Today";
  d.setDate(d.getDate() + 1);
  if (iso === isoDate(d)) return "Tomorrow";
  const [y, m, day] = iso.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

/** Who's coming and when: booked influencer visits from today on, listed by day (a plain
 *  list by request, no calendar grid). Tapping one opens the chat with that influencer. */
function ScheduledVisits({ onOpen }: { onOpen: (v: InfluencerVisit) => void }) {
  const today = isoDate(new Date());
  const visits = mockInfluencerVisits.filter((v) => v.iso >= today).sort((a, b) => a.iso.localeCompare(b.iso) || a.minutes - b.minutes);
  const days = [...new Set(visits.map((v) => v.iso))];
  return (
    <Section id="visits" title="Scheduled visits">
      {days.length === 0 ? (
        <EmptyState icon="calendar-outline" title="No visits booked" detail="When a hired influencer books a visit, it shows here." />
      ) : (
        <View className="gap-4">
          {days.map((iso) => {
            const list = visits.filter((v) => v.iso === iso);
            return (
              <View key={iso}>
                <Text className="text-sm font-semibold text-textMuted mb-2">{visitDay(iso)}</Text>
                <ListCard>
                  {list.map((v, i) => (
                    <ListRow
                      key={v.id}
                      tile={<Avatar name={v.name} size={40} tone={tileTone(i)} />}
                      title={v.handle}
                      subtitle={`${v.campaignTitle} · party of ${v.guests}`}
                      right={<Text className="text-sm font-semibold">{formatMinutes(v.minutes)}</Text>}
                      onPress={() => onOpen(v)}
                      last={i === list.length - 1}
                    />
                  ))}
                </ListCard>
              </View>
            );
          })}
        </View>
      )}
    </Section>
  );
}

/** One campaign. Tappable (the card rule): it opens the campaign's menu — publish, edit, delete. */
function CampaignCard({ c, onPress }: { c: Campaign; onPress: () => void }) {
  const open = c.slotsTotal - c.slotsFilled;
  return (
    <OptionCard column onPress={onPress} accessibilityLabel={`${c.title}, ${c.status}, ${c.slotsFilled} of ${c.slotsTotal} slots hired`}>
      <CampaignCoverMedia cover={c.cover} className="mb-3.5" />
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="font-bold text-base">{c.title}</Text>
          <Text className="text-xs text-textMuted mt-0.5">
            {c.startDate} – {c.endDate} · {c.branch}
          </Text>
        </View>
        <Badge label={c.type === "paid" ? "Paid" : "Barter"} tone={c.type === "paid" ? "primary" : "accent"} />
      </View>

      <View className="flex-row items-center justify-between mt-3">
        <PlatformRow platforms={c.platforms} size={16} />
        <Text className="text-xs text-textMuted">
          {c.minFollowers ? `${compact(c.minFollowers)}+ followers` : "No follower minimum"}
        </Text>
      </View>

      <ProgressBar pct={(c.slotsFilled / c.slotsTotal) * 100} className="mt-3" />
      <View className="flex-row justify-between mt-1.5">
        <Text className="text-xs text-textMuted">
          {c.slotsFilled} of {c.slotsTotal} slots hired
        </Text>
        <Text className="text-xs text-textMuted">
          {c.status === "active" ? (open === 0 ? "Closed" : "Open") : ""}
        </Text>
      </View>

      <View className="bg-muted rounded-xl p-3 mt-3 gap-1">
        <Text className="text-sm">
          {money(c.creditOffered)} dining credit
          {c.paymentPerInfluencer ? ` + ${money(c.paymentPerInfluencer)} per influencer` : ""}
        </Text>
        <Text className="text-xs text-textMuted">
          Visits {c.visitHours} · party size {c.partySize === 1 ? "1" : `up to ${c.partySize}`}
        </Text>
        {c.followerOffer ? <Text className="text-xs text-textMuted">Follower offer: {c.followerOffer}</Text> : null}
      </View>

      {c.status === "draft" ? <Text className="text-xs text-primaryDeep font-semibold mt-3">Draft · tap to publish</Text> : null}
    </OptionCard>
  );
}

// Slide 41: filter influencers by platform, followers and location.
function FindInfluencers({ onOpen }: { onOpen: (i: InfluencerProfile) => void }) {
  const [platform, setPlatform] = useState<"all" | InfluencerPlatform>("all");
  const [minFollowers, setMinFollowers] = useState<"0" | "10000" | "50000">("0");

  const results = useMemo(
    () =>
      mockInfluencerDirectory.filter((i) =>
        i.accounts.some(
          (a) => (platform === "all" || a.platform === platform) && a.followers >= Number(minFollowers)
        )
      ),
    [platform, minFollowers]
  );

  return (
    <Section id="find" title="Find influencers">
      <View className="gap-2 mb-3">
        <Chips
          options={[
            ["all", "All platforms"],
            ["instagram", "Instagram"],
            ["tiktok", "TikTok"],
            ["youtube", "YouTube"],
            ["rednote", "RedNote"],
          ]}
          value={platform}
          onChange={setPlatform}
        />
        <Chips
          options={[
            ["0", "Any followers"],
            ["10000", "10K+"],
            ["50000", "50K+"],
          ]}
          value={minFollowers}
          onChange={setMinFollowers}
        />
      </View>
      {results.length === 0 ? (
        <EmptyState icon="search-outline" title="No influencers match" detail="Try a different platform or follower range." />
      ) : (
        <ListCard>
          {/* Just who they are, how big and where: category, location and past collabs are
              on their profile, one tap away. */}
          {results.map((i, idx) => (
            <ListRow
              key={i.id}
              tile={<Avatar name={i.name} size={40} tone={tileTone(idx)} />}
              title={i.name}
              subtitle={`${compact(i.accounts.reduce((n, a) => n + a.followers, 0))} followers`}
              right={<PlatformRow platforms={i.accounts.map((a) => a.platform)} />}
              onPress={() => onOpen(i)}
              last={idx === results.length - 1}
            />
          ))}
        </ListCard>
      )}
    </Section>
  );
}
