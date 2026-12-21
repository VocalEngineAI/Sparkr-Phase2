import React, { useLayoutEffect, useState } from "react";
import { Alert, Linking, Share, View } from "react-native";
import { Icon } from "@sparkr/ui/components/icons";
import { colors } from "@sparkr/ui";
import { splitPayout, type CreatorCampaign } from "@sparkr/shared";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  HeaderPillButton,
  InfoBanner,
  LinkButton,
  ListRow,
  money,
  Note,
  PlatformIcon,
  PlatformRow,
  platformLabel,
  Screen,
  Section,
  Text,
  type IconName,
} from "@sparkr/ui/components/kit";
import { DetailRows, type DetailRow } from "@sparkr/ui/components/DetailRows";
import { Photo } from "@sparkr/ui/components/Photo";
import { useToast } from "@sparkr/ui/components/Toast";
import { BusinessMark, compactFollowers, DELIVERABLE_ITEMS, daysUntil, missingProof, dayLabel, eligibility, milesBetween, milesLabel, payLabel, relDays, stageMeta, visitLabel } from "../../components/influencer/common";
import { ApplySheet, BookVisitSheet, DisputeSheet, ProofSheet } from "../../components/influencer/sheets";
import { netPay, useInfluencer } from "../../context/InfluencerContext";
import { cn } from "@sparkr/ui/lib/utils";
import type { CampaignsScreenProps, DiscoverScreenProps } from "../../navigation/influencerTypes";

// One campaign (Features 21–23), registered in Discover and Campaigns. The top block is the
// offer (the business's mark, the title, what it pays); under it the progress tracker and the
// one thing to do next for the current stage: apply → (invite: accept) → book a visit → visit
// → post on your own accounts and submit the live links → caption / hashtag revisions →
// approved → paid within 72 hours. Your unique code appears once hired. Messaging opens once
// the business hires you; disputes from then on.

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
      headerRight: () => <HeaderPillButton iconOnly icon={c.saved ? "bookmark" : "bookmark-outline"} label={c.saved ? "Remove from saved" : "Save for later"} onPress={() => ctx.toggleSave(c.id)} />,
    });
  }, [navigation, c?.saved, c?.business]);

  if (!c) return <EmptyState icon="megaphone-outline" title="Campaign not found" />;

  const elig = eligibility(c, ctx.profile);
  const hasThread = ctx.threads.some((t) => t.campaignId === c.id);
  const visited = c.stage === "scheduled" && !!c.visit && daysUntil(c.visit.iso) < 0;
  const split = c.type === "paid" && c.payment ? splitPayout(c.payment) : null;
  const disputed = ctx.disputes.find((d) => d.campaignId === c.id && d.status !== "resolved");
  const step = trackIndex(c);
  const showProof = c.stage === "hired" || c.stage === "scheduled" || c.stage === "posted" || c.stage === "completed";
  const proofSent = !!c.liveLinks?.length;
  const missing = proofSent ? missingProof(c) : [];
  const needsShots = c.platforms.some((p) => DELIVERABLE_ITEMS[p].some((d) => d.proof === "screenshots"));
  const proofAsk = needsShots ? "your live links and Story screenshots" : "your live links";
  const proofStatus: { label: string; tone: "primary" | "warning" | "success" } =
    c.stage === "completed" || c.review?.status === "approved"
      ? { label: "Approved", tone: "success" }
      : c.review?.status === "revision"
        ? { label: "Changes asked", tone: "warning" }
        : { label: "In review", tone: "primary" };
  const pieces = c.platforms.reduce((n, p) => n + DELIVERABLE_ITEMS[p].reduce((m, d) => m + (Number(d.label.split(" ")[0]) || 1), 0), 0);
  const postSummary = `${pieces} ${pieces === 1 ? "piece" : "pieces"} on ${c.platforms.length} ${c.platforms.length === 1 ? "platform" : "platforms"}`;

  const details: DetailRow[] = [
    ["Campaign dates", `${c.startDate} – ${c.endDate}`],
    ["Visit hours", c.visitHours],
    ...(c.visit ? [["Your visit", `${visitLabel(c)} · ${c.visit.guests} ${c.visit.guests === 1 ? "person" : "people"}`] as const] : []),
    ...(c.postDueIso && c.stage !== "completed" ? [["Post due", `${dayLabel(c.postDueIso)} (${relDays(c.postDueIso)})`] as const] : []),
    ["Party size", `Up to ${c.partySize}`],
    ["Minimum followers", c.minFollowers ? `${compactFollowers(c.minFollowers)} on one platform` : "None"],
    ...(c.followerOffer ? [["Offer for your followers", c.followerOffer] as const] : []),
    ["On Sparkr", c.activity],
  ];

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

  // The offer, at the top of the page in place of a title (it scrolls with the page, above
  // the section chips).
  const offer = (
    <View className="pt-1">
      <View className="flex-row items-start">
        <View className="mr-3">
          <BusinessMark name={c.business} category={c.category} size={56} />
        </View>
        <View className="flex-1">
          <Text className="text-xl font-extrabold leading-7">{c.title}</Text>
          <Text className="text-xs text-textMuted mt-1">
            {c.business} · {c.category} · {c.neighborhood} · {milesLabel(milesBetween(ctx.profile.home.location, c.location))}
          </Text>
        </View>
      </View>
      <View className="flex-row items-end justify-between mt-4">
        <View>
          <Text className="text-xs text-textMuted">{c.type === "paid" ? "Paid" : "Barter"}</Text>
          <Text className="text-[22px] font-extrabold text-primaryDeep">{payLabel(c)}</Text>
        </View>
        <PlatformRow platforms={c.platforms} size={18} />
      </View>
      <View className="flex-row flex-wrap gap-2 mt-3">
        {c.stage ? <Badge label={stageMeta(c.stage).label} tone={stageMeta(c.stage).tone} /> : null}
        {c.featured ? <Badge label="Featured" tone="accent" icon="star" /> : null}
        <Badge label={`${c.slotsLeft} of ${c.slotsTotal} slots left`} tone={c.slotsLeft <= 2 ? "warning" : "neutral"} />
      </View>
    </View>
  );

  return (
    <Screen
      bandContent={offer}
      jumpLinks={[
        { key: "about", label: "About" },
        { key: "details", label: "Details" },
        { key: "post", label: "What you'll post" },
        ...(showProof ? [{ key: "proof", label: "Proof" }] : []),
        ...(split ? [{ key: "payment", label: "Payment" }] : []),
      ]}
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

      {/* Code, once hired: a white card with the code in brand blue, as the customer app shows a voucher code. */}
      {c.code ? (
        <Card>
          <View className="flex-row items-center">
            <View className="flex-1">
              <Text className="text-xs text-textMuted">Your code for this campaign</Text>
              <Text className="text-[28px] leading-9 font-extrabold text-primaryDeep tracking-widest mt-0.5">{c.code}</Text>
              <Text className="text-xs text-textMuted mt-1" numberOfLines={2}>
                {c.followerOffer ? `Followers get: ${c.followerOffer}` : "Followers use it to join and redeem offers"}
              </Text>
            </View>
            <Button variant="secondary" size="sm" onPress={shareCode}>
              <Icon name="share-outline" size={15} color={colors.primaryDeep} />
              <Text>Share</Text>
            </Button>
          </View>
          {c.referrals ? (
            <View className="flex-row flex-wrap items-center gap-y-1 mt-3 pt-3 border-t border-border">
              {[
                [c.referrals.joined, "joined"],
                [c.referrals.visits, "visits"],
                [c.redemptions ?? 0, "redeemed"],
                [money(c.referrals.revenue, true), "revenue"],
              ].map(([n, label]) => (
                <View key={label} className="flex-row items-baseline mr-4">
                  <Text className="text-[15px] font-bold">{n}</Text>
                  <Text className="text-xs text-textMuted ml-1">{label}</Text>
                </View>
              ))}
              <View className="ml-auto">
                <LinkButton label="All referrals" onPress={() => navigation.navigate("More", { screen: "Events", params: { tab: c.stage === "completed" ? "completed" : "active" }, initial: false })} />
              </View>
            </View>
          ) : null}
        </Card>
      ) : null}

      {/* Proof of posting: what the business reviews before approving (and paying). */}
      {showProof ? (
        <Section id="proof" title="Proof of posting" action={proofSent ? <Badge label={proofStatus.label} tone={proofStatus.tone} /> : undefined}>
          {!proofSent ? (
            <EmptyState
              icon="link-outline"
              title="Nothing sent yet"
              detail={`After you post, add ${proofAsk} so ${c.business} can approve it.`}
              action={
                <Button onPress={() => setSheet("links")}>
                  <Icon name="add" size={18} color={colors.white} />
                  <Text>Add proof</Text>
                </Button>
              }
            />
          ) : (
            <View className="gap-4">
              <View>
                {c.liveLinks!.map((l, i) => (
                  <ListRow
                    key={l.url}
                    tile={
                      <View className="w-7 items-center">
                        <PlatformIcon platform={l.platform} size={22} />
                      </View>
                    }
                    title={`${platformLabel(l.platform)} · ${DELIVERABLE_ITEMS[l.platform].find((d) => d.proof === "link")?.label ?? "post"}`}
                    subtitle={`${l.url.replace(/^https?:\/\/(www\.)?/, "")} · sent ${l.submitted}`}
                    right={<Icon name="open-outline" size={18} color={colors.textMuted} />}
                    chevron={false}
                    onPress={() => Linking.openURL(l.url).catch(() => toast.error("Couldn't open that link"))}
                    last={i === c.liveLinks!.length - 1}
                  />
                ))}
              </View>
              {c.screenshots?.length ? (
                <View>
                  <Text className="text-xs font-semibold text-textMuted mb-2">STORY SCREENSHOTS</Text>
                  <View className="flex-row flex-wrap gap-2.5">
                    {c.screenshots.map((x) => (
                      <Photo key={x.uri} uri={x.uri} style={{ width: 72, height: 128, borderRadius: 12 }} />
                    ))}
                  </View>
                </View>
              ) : null}
              {missing.length ? <Note>{`Still missing: ${missing.join(", ")}.`}</Note> : null}
              {c.stage === "posted" && c.review?.status !== "approved" ? (
                <Button variant="outline" onPress={() => setSheet("links")}>
                  <Text>Edit proof</Text>
                </Button>
              ) : null}
            </View>
          )}
        </Section>
      ) : null}

      <Section id="about" title="About">
        <Text className="text-[15px] leading-[22px]">{c.description}</Text>
      </Section>

      <Section id="details" title="Details">
        <DetailRows rows={details} />
      </Section>

      <Section id="post" title="What you'll post" subtitle={postSummary}>
        <View>
          {c.platforms.map((p, i) => (
            <View key={p} className={cn("flex-row items-center py-3", i < c.platforms.length - 1 && "border-b border-border")}>
              <View className="w-7 items-center">
                <PlatformIcon platform={p} size={22} />
              </View>
              <Text className="text-[15px] font-semibold ml-3 flex-1">{platformLabel(p)}</Text>
              <Text className="text-[13px] font-semibold text-primaryDeep">{DELIVERABLE_ITEMS[p].map((d) => d.label).join(" · ")}</Text>
            </View>
          ))}
        </View>
        <Note>Post on your own accounts. Due 10 days after your visit.</Note>
      </Section>

      {split ? (
        <Section id="payment" title="Payment">
          <DetailRows
            rows={[
              ["Business pays", money(c.payment!, true)],
              [`Sparkr fee (${split.pct}%)`, `−${money(split.fee, true)}`],
              ["You receive", money(netPay(c), true)],
              ["Plus visit credit", money(c.credit)],
            ]}
          />
        </Section>
      ) : null}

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
      <ProofSheet
        campaign={c}
        handles={Object.fromEntries(ctx.profile.accounts.map((a) => [a.platform, a.handle]))}
        visible={sheet === "links"}
        onClose={() => setSheet(null)}
        onSubmit={(proof) => {
          const resend = proofSent;
          ctx.submitProof(c.id, proof);
          setSheet(null);
          toast.success(resend ? "Proof updated" : `Sent to ${c.business}`, resend ? "They've been told it changed." : "Approved automatically in 7 days if they don't reply.");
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
                  {done ? <Icon name="checkmark" size={17} color={colors.white} /> : <Text className={cn("text-sm font-bold", current ? "text-white" : "text-textMuted")}>{i + 1}</Text>}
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

/** The one thing to do next, as a card with a plain glyph and its action. */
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
  // The glyph is ink unless the step is urgent (coral) or done (green): colour only where it means something.
  const box = (icon: IconName, tone: "neutral" | "warning" | "success", title: string, detail: string, actions: React.ReactNode) => (
    <Card>
      <View className="flex-row">
        <View className="mr-3 w-7 items-center pt-0.5">
          <Icon name={icon} size={24} color={tone === "warning" ? colors.coral : tone === "success" ? colors.green : colors.text} />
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
    // A live state, not policy: why this creator can't apply yet.
    if (eligibleReason)
      return (
        <View>
          <InfoBanner tone="warning" text={`You can't apply yet: ${eligibleReason}.`} />
          {/verified|Link/.test(eligibleReason) ? <LinkButton label="Linked accounts" onPress={onAccounts} /> : null}
        </View>
      );
    return (
      <Card>
        <View className="flex-row">
          <View className="mr-3 w-7 items-center pt-0.5">
            <Icon name="paper-plane-outline" size={24} color={colors.text} />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-base">You qualify for this campaign</Text>
            <Text className="text-[13px] text-textMuted mt-0.5 leading-[18px]">
              <Text className={cn("text-[13px] font-extrabold", c.slotsLeft <= 2 ? "text-coral" : "text-primaryDeep")}>
                {c.slotsLeft} of {c.slotsTotal} slots left
              </Text>
              {" · "}
              {c.business} reviews applications and replies in Inbox.
            </Text>
          </View>
        </View>
        <Button className="mt-4" onPress={onApply}>
          <Text>Apply now</Text>
        </Button>
      </Card>
    );
  }

  switch (c.stage) {
    case "invited":
      return box("mail-unread-outline", "neutral", `${c.business} invited you`, "Accept to be hired straight away; you'll book a visit next.", (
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
      return box("hourglass-outline", "neutral", "Application sent", `${c.business} is reviewing applications. Messaging opens if they hire you.`, (
        <Button variant="outline" size="sm" onPress={onWithdraw}>
          <Text>Withdraw</Text>
        </Button>
      ));
    case "hired":
      return box("calendar-outline", "neutral", "Book your visit", `Pick a time during ${c.visitHours}. Your post is due 10 days after.`, (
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
        ? box("link-outline", "warning", "Post, then send your proof", `Post on your own accounts, then add the links here. Due ${c.postDueIso ? relDays(c.postDueIso) : "soon"}.`, (
            <Button size="sm" onPress={onLinks}>
              <Text>Add proof</Text>
            </Button>
          ))
        : box("location-outline", "neutral", `Visit ${relDays(c.visit!.iso)}`, `${visitLabel(c)} · party of ${c.visit!.guests}. Show your code at the counter.`, (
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
      return box("hourglass-outline", "neutral", "Waiting for approval", `The business is reviewing your post. Approved automatically ${c.review?.autoApprovesIn ? `in ${c.review.autoApprovesIn}` : "after 7 days"} if they don't reply.`, null);
    case "completed":
      return box("trophy-outline", "success", c.payout?.status === "paid" ? `Paid ${c.payout.date}` : "Approved", c.type === "paid" ? `${money(netPay(c), true)} went to your wallet.` : "Barter complete. Thanks for the great content!", null);
  }
}
