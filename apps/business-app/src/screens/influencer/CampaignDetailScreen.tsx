import React, { useLayoutEffect, useState } from "react";
import { Alert, Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { PLATFORM_DELIVERABLES, splitPayout, type CreatorCampaign } from "@sparkr/shared";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconTile,
  InfoBanner,
  LinkButton,
  ListCard,
  ListRow,
  money,
  PlatformIcon,
  platformLabel,
  Screen,
  Section,
  Text,
  type IconName,
} from "../../components/business/kit";
import { useToast } from "../../components/business/Toast";
import { CATEGORY, compactFollowers, daysUntil, dayLabel, eligibility, milesBetween, milesLabel, payLabel, relDays, stageMeta, visitLabel } from "../../components/influencer/common";
import { ApplySheet, BookVisitSheet, DisputeSheet, SubmitLinksSheet } from "../../components/influencer/sheets";
import { netPay, useInfluencer } from "../../context/InfluencerContext";
import { cn } from "../../lib/utils";
import type { CampaignsScreenProps, DiscoverScreenProps } from "../../navigation/influencerTypes";

// One campaign (Features 21–23), registered in Discover and Campaigns. The top card is the
// offer; under it the progress tracker and the one thing to do next for the current stage:
// apply → (invite: accept) → book a visit → visit → post on your own accounts and submit the
// live links → caption / hashtag revisions → approved → paid within 72 hours. Your unique code
// appears once hired. Messaging opens once the business hires you; disputes from then on.

type Props = DiscoverScreenProps<"CampaignDetail"> | CampaignsScreenProps<"CampaignDetail">;

const TRACK = [
  { key: "applied", label: "Applied" },
  { key: "hired", label: "Hired" },
  { key: "scheduled", label: "Visit" },
  { key: "posted", label: "Posted" },
  { key: "completed", label: "Paid" },
] as const;
const trackIndex = (c: CreatorCampaign) => {
  if (!c.stage || c.stage === "invited") return -1;
  if (c.stage === "scheduled" && c.visit && daysUntil(c.visit.iso) < 0) return 3; // visited, post next
  return TRACK.findIndex((t) => t.key === c.stage);
};

export default function CampaignDetailScreen({ navigation: nav, route }: Props) {
  const navigation = nav as unknown as CampaignsScreenProps<"CampaignDetail">["navigation"];
  const toast = useToast();
  const ctx = useInfluencer();
  const c = ctx.campaign(route.params.campaignId);
  const [sheet, setSheet] = useState<"apply" | "book" | "links" | "dispute" | null>(null);

  useLayoutEffect(() => {
    if (!c) return;
    navigation.setOptions({
      title: c.business,
      headerRight: () => (
        <Button variant="ghost" size="icon" className="rounded-full active:bg-white/20" onPress={() => ctx.toggleSave(c.id)} accessibilityLabel={c.saved ? "Remove from saved" : "Save for later"}>
          <Ionicons name={c.saved ? "bookmark" : "bookmark-outline"} size={22} color={colors.white} />
        </Button>
      ),
    });
  }, [navigation, c?.saved, c?.business]);

  if (!c) return <EmptyState icon="megaphone-outline" title="Campaign not found" />;

  const cat = CATEGORY[c.category];
  const elig = eligibility(c, ctx.profile);
  const hasThread = ctx.threads.some((t) => t.campaignId === c.id);
  const visited = c.stage === "scheduled" && !!c.visit && daysUntil(c.visit.iso) < 0;
  const split = c.type === "paid" && c.payment ? splitPayout(c.payment) : null;
  const disputed = ctx.disputes.find((d) => d.campaignId === c.id && d.status !== "resolved");
  const step = trackIndex(c);

  const openChat = () => navigation.navigate("Inbox", { screen: "Chat", params: { campaignId: c.id }, initial: false });

  const shareCode = () =>
    Share.share({
      message: `I'm loving ${c.business}! Use my code ${c.code} on Sparkr${c.followerOffer ? ` for ${c.followerOffer.charAt(0).toLowerCase()}${c.followerOffer.slice(1)}` : ""}. sparkr.app/c/${c.code}`,
    }).catch(() => {});

  const confirm = (title: string, body: string, action: string, run: () => void, destructive = true) =>
    Alert.alert(title, body, [
      { text: "Keep", style: "cancel" },
      { text: action, style: destructive ? "destructive" : "default", onPress: run },
    ]);

  return (
    <Screen
      hero={
        <Card>
          <View className="flex-row items-start">
            <View className="mr-3">
              <IconTile icon={cat.icon} tone={cat.tone} size={52} />
            </View>
            <View className="flex-1">
              <Text className="text-xs text-textMuted">
                {c.category} · {c.neighborhood} · {milesLabel(milesBetween(ctx.profile.home.location, c.location))}
              </Text>
              <Text className="text-xl font-extrabold leading-7">{c.title}</Text>
            </View>
          </View>
          <View className="flex-row items-end justify-between mt-4">
            <View>
              <Text className="text-xs text-textMuted">{c.type === "paid" ? "You get" : "Barter"}</Text>
              <Text className="text-[22px] font-extrabold text-primaryDeep">{payLabel(c)}</Text>
            </View>
            <View className="flex-row gap-1.5">
              {c.platforms.map((p) => (
                <View key={p} className="w-9 h-9 rounded-full bg-muted items-center justify-center">
                  <PlatformIcon platform={p} size={17} />
                </View>
              ))}
            </View>
          </View>
          <View className="flex-row flex-wrap gap-2 mt-3">
            {c.stage ? <Badge label={stageMeta(c.stage).label} tone={stageMeta(c.stage).tone} icon={stageMeta(c.stage).icon} /> : null}
            {c.featured ? <Badge label="Featured" tone="accent" icon="star" /> : null}
            <Badge label={`${c.match}% match`} tone="success" icon="sparkles" />
            <Badge label={`${c.slotsLeft} of ${c.slotsTotal} slots left`} />
          </View>
        </Card>
      }
    >
      {/* Progress */}
      {step >= 0 ? <Tracker step={step} /> : null}

      {/* What to do now */}
      <NextStep
        c={c}
        visited={visited}
        eligibleReason={elig.ok ? null : elig.reason}
        onApply={() => setSheet("apply")}
        onWithdraw={() => confirm("Withdraw your application?", "The business won't see it any more. You can apply again while slots are open.", "Withdraw", () => {
          ctx.withdraw(c.id);
          toast.show("Application withdrawn", "neutral");
        })}
        onAccept={() => {
          ctx.acceptInvite(c.id);
          toast.success("You're hired!", "Book your visit, and chat with the business in Inbox.");
        }}
        onDecline={() => confirm("Decline this invite?", `${c.business} will be told you can't take part.`, "Decline", () => {
          ctx.declineInvite(c.id);
          toast.show("Invite declined", "neutral");
          navigation.goBack();
        })}
        onBook={() => setSheet("book")}
        onLinks={() => setSheet("links")}
        onRevised={() => {
          ctx.confirmRevision(c.id);
          toast.success("Business notified", "They'll approve it or it's approved automatically.");
        }}
        onAccounts={() => navigation.navigate("More", { screen: "LinkedAccounts", initial: false })}
        onChat={openChat}
      />

      {/* Code, once hired */}
      {c.code ? (
        <Card tone="primary">
          <View className="flex-row items-center">
            <View className="flex-1">
              <Text className="text-xs text-white/80">Your code for this campaign</Text>
              <Text className="text-[28px] font-extrabold text-white tracking-widest mt-0.5">{c.code}</Text>
              <Text className="text-xs text-white/80 mt-1" numberOfLines={2}>
                {c.followerOffer ? `Followers get: ${c.followerOffer}` : "Followers use it to join and redeem offers"}
                {c.redemptions !== undefined ? ` · used ${c.redemptions} times` : ""}
              </Text>
            </View>
            <Button variant="secondary" size="sm" className="bg-white" onPress={shareCode}>
              <Ionicons name="share-outline" size={15} color={colors.primaryDeep} />
              <Text>Share</Text>
            </Button>
          </View>
        </Card>
      ) : null}

      {/* Live links */}
      {c.liveLinks?.length ? (
        <Section title="Live posts" count={c.liveLinks.length}>
          <ListCard>
            {c.liveLinks.map((l, i) => (
              <ListRow
                key={l.url}
                tile={
                  <View className="w-[42px] h-[42px] rounded-2xl bg-muted items-center justify-center">
                    <PlatformIcon platform={l.platform} size={20} />
                  </View>
                }
                title={platformLabel(l.platform)}
                subtitle={`${l.url.replace(/^https?:\/\//, "")} · submitted ${l.submitted}`}
                last={i === c.liveLinks!.length - 1}
              />
            ))}
          </ListCard>
        </Section>
      ) : null}

      <Section title="About">
        <Text className="text-[15px] leading-[22px]">{c.description}</Text>
      </Section>

      <Section title="Details">
        <ListCard>
          <Detail icon="calendar-outline" label="Campaign dates" value={`${c.startDate} – ${c.endDate}`} />
          <Detail icon="time-outline" label="Visit hours" value={c.visitHours} />
          {c.visit ? <Detail icon="location-outline" label="Your visit" value={`${visitLabel(c)} · ${c.visit.guests} ${c.visit.guests === 1 ? "person" : "people"}`} /> : null}
          {c.postDueIso && c.stage !== "completed" ? <Detail icon="alarm-outline" label="Post due" value={`${dayLabel(c.postDueIso)} (${relDays(c.postDueIso)})`} /> : null}
          <Detail icon="people-outline" label="Party size" value={`Up to ${c.partySize}`} />
          <Detail icon="trending-up-outline" label="Minimum followers" value={c.minFollowers ? `${compactFollowers(c.minFollowers)} on one platform` : "None"} />
          {c.followerOffer ? <Detail icon="gift-outline" label="Offer for your followers" value={c.followerOffer} /> : null}
          <Detail icon="pulse-outline" label="On Sparkr" value={c.activity} last />
        </ListCard>
      </Section>

      <Section title="What you'll post">
        <ListCard>
          {c.platforms.map((p, i) => (
            <ListRow
              key={p}
              tile={
                <View className="w-[42px] h-[42px] rounded-2xl bg-muted items-center justify-center">
                  <PlatformIcon platform={p} size={20} />
                </View>
              }
              title={platformLabel(p)}
              subtitle={PLATFORM_DELIVERABLES[p]}
              last={i === c.platforms.length - 1}
            />
          ))}
        </ListCard>
      </Section>

      {split ? (
        <Section title="Payment">
          <View className="rounded-2xl bg-muted p-4 gap-2">
            <Line label="Business pays" value={money(c.payment!, true)} />
            <Line label={`Sparkr fee (${split.pct}%)`} value={`−${money(split.fee, true)}`} />
            <View className="h-px bg-border my-1" />
            <Line label="You receive" value={money(netPay(c), true)} bold />
            <Line label="Plus visit credit" value={money(c.credit)} />
          </View>
          <Text className="text-xs text-textMuted mt-2 leading-4">Paid to your wallet within 72 hours of the business approving your post.</Text>
        </Section>
      ) : null}

      <Section title="Rules">
        <View className="gap-2.5">
          {[
            "Post on your own accounts within 10 days of your visit. No approval needed before posting.",
            "The business can ask for caption or hashtag changes only, within 7 days. No reply means approved.",
            "Need a new visit time? The business approves the change. Cancelling tells them right away.",
            "Your code tracks visits and redemptions; customer details are never shared with you.",
          ].map((r) => (
            <View key={r} className="flex-row gap-2.5">
              <Ionicons name="checkmark-circle" size={16} color={colors.green} style={{ marginTop: 2 }} />
              <Text className="text-sm text-textMuted flex-1 leading-5">{r}</Text>
            </View>
          ))}
        </View>
      </Section>

      {/* Secondary actions */}
      {c.stage && c.stage !== "invited" && c.stage !== "applied" ? (
        <View className="gap-1 items-start">
          {hasThread ? <LinkButton label={`Message ${c.business}`} onPress={openChat} /> : null}
          {c.stage === "scheduled" && !visited ? (
            <LinkButton
              label="Cancel visit"
              onPress={() =>
                confirm("Cancel your visit?", `${c.business} is notified and the time is freed up. You can book a new one.`, "Cancel visit", () => {
                  ctx.cancelVisit(c.id);
                  toast.show("Visit cancelled", "neutral");
                })
              }
            />
          ) : null}
          {disputed ? (
            <Text className="text-sm text-textMuted">Dispute open · {disputed.reason}</Text>
          ) : (
            <LinkButton label="Raise a dispute" onPress={() => setSheet("dispute")} />
          )}
        </View>
      ) : null}

      <ApplySheet
        campaign={c}
        visible={sheet === "apply"}
        onClose={() => setSheet(null)}
        onApply={(note, guests) => {
          ctx.apply(c.id, note, guests);
          setSheet(null);
          toast.success("Application sent", `${c.business} reviews it and you'll hear back here.`);
        }}
      />
      <BookVisitSheet
        campaign={c}
        visible={sheet === "book"}
        onClose={() => setSheet(null)}
        onBook={(iso, minutes, guests) => {
          const changing = !!c.visit;
          ctx.bookVisit(c.id, iso, minutes, guests);
          setSheet(null);
          toast.success(changing ? "New time requested" : "Visit booked", `${dayLabel(iso)} · post due 10 days after.`);
        }}
      />
      <SubmitLinksSheet
        campaign={c}
        visible={sheet === "links"}
        onClose={() => setSheet(null)}
        onSubmit={(links) => {
          ctx.submitLinks(c.id, links);
          setSheet(null);
          toast.success("Links submitted", "Approved automatically in 7 days if the business doesn't reply.");
        }}
      />
      <DisputeSheet
        campaign={c}
        visible={sheet === "dispute"}
        onClose={() => setSheet(null)}
        onSubmit={(reason, detail) => {
          ctx.raiseDispute(c.id, reason, detail);
          setSheet(null);
          toast.info("Dispute opened", "Sparkr will reply within 2 business days.");
        }}
      />
    </Screen>
  );
}

// ---------------------------------------------------------------------------

function Tracker({ step }: { step: number }) {
  return (
    <Card>
      <View className="flex-row items-start">
        {TRACK.map((t, i) => {
          const done = i < step || (i === step && t.key === "completed");
          const current = i === step && t.key !== "completed";
          return (
            <React.Fragment key={t.key}>
              <View className="items-center w-[52px]">
                <View className={cn("w-8 h-8 rounded-full items-center justify-center", done ? "bg-green" : current ? "bg-primaryDeep" : "bg-muted")}>
                  {done ? <Ionicons name="checkmark" size={17} color={colors.white} /> : <Text className={cn("text-sm font-bold", current ? "text-white" : "text-textMuted")}>{i + 1}</Text>}
                </View>
                <Text className={cn("text-[11px] mt-1.5", current ? "font-bold" : "text-textMuted")}>{t.label}</Text>
              </View>
              {i < TRACK.length - 1 ? <View className={cn("flex-1 h-[2px] mt-4 rounded-full", i < step ? "bg-green" : "bg-muted")} /> : null}
            </React.Fragment>
          );
        })}
      </View>
    </Card>
  );
}

/** The one thing to do next, as a highlighted card with its action. */
function NextStep({
  c,
  visited,
  eligibleReason,
  onApply,
  onWithdraw,
  onAccept,
  onDecline,
  onBook,
  onLinks,
  onRevised,
  onAccounts,
  onChat,
}: {
  c: CreatorCampaign;
  visited: boolean;
  eligibleReason: string | null;
  onApply: () => void;
  onWithdraw: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onBook: () => void;
  onLinks: () => void;
  onRevised: () => void;
  onAccounts: () => void;
  onChat: () => void;
}) {
  const box = (icon: IconName, tone: "primary" | "accent" | "warning" | "success", title: string, detail: string, actions: React.ReactNode) => (
    <Card>
      <View className="flex-row">
        <View className="mr-3">
          <IconTile icon={icon} tone={tone} size={44} />
        </View>
        <View className="flex-1">
          <Text className="font-bold text-base">{title}</Text>
          <Text className="text-[13px] text-textMuted mt-0.5 leading-[18px]">{detail}</Text>
        </View>
      </View>
      {actions ? <View className="flex-row justify-end gap-2 mt-4">{actions}</View> : null}
    </Card>
  );

  if (!c.stage) {
    if (eligibleReason)
      return (
        <View>
          <InfoBanner tone="warning" text={`You can't apply yet: ${eligibleReason}.`} />
          {/verified|Link/.test(eligibleReason) ? <LinkButton label="Linked accounts" onPress={onAccounts} /> : null}
        </View>
      );
    // A card like every other step, so it floats over the band edge instead of a bare button
    // sitting half on the band.
    return (
      <Card>
        <View className="flex-row">
          <View className="mr-3">
            <IconTile icon="paper-plane-outline" tone="primary" size={44} />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-base">You qualify for this campaign</Text>
            <Text className="text-[13px] text-textMuted mt-0.5 leading-[18px]">
              {c.slotsLeft} of {c.slotsTotal} slots left · {c.business} reviews applications and replies in Inbox.
            </Text>
          </View>
        </View>
        <Button className="mt-4" onPress={onApply}>
          <Ionicons name="paper-plane-outline" size={18} color={colors.onPrimary} />
          <Text>Apply now</Text>
        </Button>
      </Card>
    );
  }

  switch (c.stage) {
    case "invited":
      return box("mail-unread-outline", "accent", `${c.business} invited you`, "Accept to be hired straight away; you'll book a visit next.", (
        <>
          <Button variant="outline" size="sm" onPress={onDecline}>
            <Text>Decline</Text>
          </Button>
          <Button size="sm" onPress={onAccept}>
            <Text>Accept invite</Text>
          </Button>
        </>
      ));
    case "applied":
      return box("hourglass-outline", "primary", "Application sent", `${c.business} is reviewing applications. Messaging opens if they hire you.`, (
        <Button variant="outline" size="sm" onPress={onWithdraw}>
          <Text>Withdraw</Text>
        </Button>
      ));
    case "hired":
      return box("calendar-outline", "primary", "Book your visit", `Pick a time during ${c.visitHours}. Your post is due 10 days after.`, (
        <>
          <Button variant="outline" size="sm" onPress={onChat}>
            <Text>Message</Text>
          </Button>
          <Button size="sm" onPress={onBook}>
            <Text>Book visit</Text>
          </Button>
        </>
      ));
    case "scheduled":
      return visited
        ? box("link-outline", "warning", "Post and submit your live links", `Post on your own accounts, then paste the links here. Due ${c.postDueIso ? relDays(c.postDueIso) : "soon"}.`, (
            <Button size="sm" onPress={onLinks}>
              <Text>Submit links</Text>
            </Button>
          ))
        : box("location-outline", "primary", `Visit ${relDays(c.visit!.iso)}`, `${visitLabel(c)} · party of ${c.visit!.guests}. Show your code at the counter.`, (
            <>
              <Button variant="outline" size="sm" onPress={onBook}>
                <Text>Change time</Text>
              </Button>
              <Button size="sm" onPress={onLinks}>
                <Text>I've posted</Text>
              </Button>
            </>
          ));
    case "posted":
      if (c.review?.status === "revision")
        return box("create-outline", "warning", "Revision requested", `“${c.review.request}” Edit the caption on the platform, then let them know.`, (
          <>
            <Button variant="outline" size="sm" onPress={onChat}>
              <Text>Message</Text>
            </Button>
            <Button size="sm" onPress={onRevised}>
              <Text>Done, I've updated it</Text>
            </Button>
          </>
        ));
      return box("hourglass-outline", "primary", "Waiting for approval", `The business is reviewing your post. Approved automatically ${c.review?.autoApprovesIn ? `in ${c.review.autoApprovesIn}` : "after 7 days"} if they don't reply.`, null);
    case "completed":
      return box("trophy-outline", "success", c.payout?.status === "paid" ? `Paid ${c.payout.date}` : "Approved", c.type === "paid" ? `${money(netPay(c), true)} went to your wallet.` : "Barter complete. Thanks for the great content!", null);
  }
}

function Detail({ icon, label, value, last }: { icon: IconName; label: string; value: string; last?: boolean }) {
  return (
    <View className={cn("flex-row items-start py-3", !last && "border-b border-border")}>
      <Ionicons name={icon} size={18} color={colors.textMuted} style={{ marginTop: 1 }} />
      <Text className="text-sm text-textMuted ml-3 w-[130px]">{label}</Text>
      <Text className="text-sm font-semibold flex-1 text-right">{value}</Text>
    </View>
  );
}

function Line({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row justify-between">
      <Text className={cn("text-sm", bold ? "font-bold" : "text-textMuted")}>{label}</Text>
      <Text className={cn("text-sm", bold ? "font-extrabold text-primaryDeep" : "font-semibold")}>{value}</Text>
    </View>
  );
}
