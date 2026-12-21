import React, { useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, RefreshControl, ScrollView, View, type LayoutChangeEvent, type ScrollViewInstance } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import {
  mockBranches,
  mockBusiness,
  mockGoogleProfileStats,
  mockGooglePosts,
  mockGoogleRatingBreakdown,
  mockGoogleRatingTrend,
  mockGoogleReputation,
  mockGoogleReviews,
  type BusinessCategory,
  type GooglePost,
  type GoogleReplyTone,
} from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { GoogleLogo } from "../../../components/GoogleLogo";
import { BottomSpaceContext, Button, compact, OVERSCROLL, Page } from "@sparkr/ui/components/kit";
import {
  G,
  GAnimatedBar,
  GAnimatedColumn,
  GAvatar,
  GButton,
  GCard,
  GChip,
  GFilterChip,
  GIconBox,
  GIconButton,
  GMiniStat,
  GSearchField,
  GSection,
  GStars,
  GSwitchRow,
  GTapCard,
  GText,
  Reveal,
  type MaterialIconName,
} from "../../../components/business/google";
import { ReviewCard, type Reply } from "../../../components/business/googleReviews";
import { ConnectCard, LocationsSheet, PostComposerSheet, ToneSheet, type PostDraft } from "../../../components/business/googleSheets";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";
import { draftReply, TONES } from "../../../lib/googleDrafts";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Feature 3: connect Google (OAuth), monitor reviews with AI auto-replies, post on Google,
// and reputation insights. Needs Google API approval, so it runs on sample data for now.
//
// Built on the Google-flavoured sub-kit (components/business/google.tsx) in the app's own
// palette: the near-white page under the white native header, white floating cards, blue
// actions, DM Sans type. Sections are flat and collapsible; the chip row under the profile
// jumps to a section. Reviews expand in place.
// Connect/disconnect, locations, posts, replies and the AI tone are all screen state until
// the backend exists — the UI is complete, the wiring isn't.

type SectionKey = "reviews" | "performance" | "posts" | "settings";
type Filter = "all" | "positive" | "negative" | "unreplied";
type Sort = "newest" | "lowest" | "highest";
type Chart = "rating" | "volume";

const PAGE = 4;

const CATEGORY_LABEL: Record<BusinessCategory, string> = {
  restaurant: "Restaurant",
  nail_salon: "Nail salon",
  spa: "Spa",
};

const SECTIONS: { key: SectionKey; icon: MaterialIconName; label: string }[] = [
  { key: "reviews", icon: "rate-review", label: "Reviews" },
  { key: "performance", icon: "insights", label: "Performance" },
  { key: "posts", icon: "campaign", label: "Posts" },
  { key: "settings", icon: "settings", label: "Settings" },
];

const POST_KIND: Record<GooglePost["kind"], { icon: MaterialIconName; label: string }> = {
  update: { icon: "article", label: "Update" },
  offer: { icon: "local-offer", label: "Offer" },
  event: { icon: "event", label: "Event" },
};

const SORT_LABEL: Record<Sort, string> = { newest: "Newest", lowest: "Lowest rating", highest: "Highest rating" };

const SAMPLE_REVIEW = mockGoogleReviews.find((r) => r.rating === 5) ?? mockGoogleReviews[0];

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function GoogleScreen({ navigation }: MarketingScreenProps<"Google">) {
  // Connection
  const [connected, setConnected] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [linked, setLinked] = useState<string[]>(() => mockBranches.filter((b) => b.isMain).map((b) => b.id));
  const [locationsOpen, setLocationsOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Settings
  const [autoReply, setAutoReply] = useState(true);
  const [notify, setNotify] = useState(true);
  const [tone, setTone] = useState<GoogleReplyTone>("warm");
  const [toneOpen, setToneOpen] = useState(false);

  // Reviews
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [chart, setChart] = useState<Chart>("rating");
  const [expandedReview, setExpandedReview] = useState<string | null>(null);
  const [replies, setReplies] = useState<Record<string, Reply>>(() =>
    Object.fromEntries(
      mockGoogleReviews.filter((r) => r.aiReply).map((r) => [r.id, { text: r.aiReply!, by: "ai", status: "posted" } satisfies Reply])
    )
  );

  // Posts
  const [posts, setPosts] = useState<GooglePost[]>(mockGooglePosts);
  const [composer, setComposer] = useState<{ open: boolean; post?: GooglePost }>({ open: false });

  // Page
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();
  // The floating tab bar overlays the page: this screen owns its ScrollView, so it leaves the room itself.
  const bottomSpace = useContext(BottomSpaceContext);
  const [open, setOpen] = useState<Record<SectionKey, boolean>>({ reviews: true, performance: true, posts: true, settings: true });
  const [activeSection, setActiveSection] = useState<SectionKey | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Partial<Record<SectionKey, number>>>({});

  // Derived
  const total = mockGoogleRatingBreakdown.reduce((n, r) => n + r.count, 0);
  const maxCount = Math.max(...mockGoogleRatingBreakdown.map((r) => r.count));
  const maxVolume = Math.max(...mockGoogleReputation.volume.map((v) => v.count));
  const unreplied = mockGoogleReviews.filter((r) => !replies[r.id]).length;
  const linkedBranches = mockBranches.filter((b) => linked.includes(b.id));
  const toneLabel = TONES.find((t) => t.key === tone)?.label ?? "Warm";

  const reviews = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = mockGoogleReviews.filter((r) => {
      const byFilter =
        filter === "all" ? true : filter === "positive" ? r.rating >= 4 : filter === "negative" ? r.rating <= 3 : !replies[r.id];
      const byQuery = !q || r.text.toLowerCase().includes(q) || r.author.toLowerCase().includes(q);
      return byFilter && byQuery;
    });
    if (sort === "lowest") return [...list].sort((a, b) => a.rating - b.rating);
    if (sort === "highest") return [...list].sort((a, b) => b.rating - a.rating);
    return list; // mock order is newest first
  }, [filter, sort, query, replies]);
  const visibleReviews = reviews.slice(0, shown);

  // Actions
  const refresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      toast.info("Up to date", "Reviews, posts and performance are current.");
    }, 900);
  }, [toast]);

  const connect = async () => {
    setConnecting(true);
    await wait(1400); // OAuth hand-off goes here
    setConnecting(false);
    setConnected(true);
    toast.success("Google connected", "Pick the locations to manage.");
    setLocationsOpen(true);
  };

  const disconnect = () =>
    Alert.alert("Disconnect Google?", "Reviews, posts and performance stop syncing until you connect again. Nothing is deleted on Google.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disconnect",
        style: "destructive",
        onPress: () => {
          setConnected(false);
          toast.info("Google disconnected");
        },
      },
    ]);

  const jumpTo = (key: SectionKey) => {
    setActiveSection(key);
    setOpen((o) => ({ ...o, [key]: true }));
    const y = offsets.current[key];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
  };
  const toggle = (key: SectionKey) => setOpen((o) => ({ ...o, [key]: !o[key] }));
  const onSectionLayout = (key: SectionKey) => (e: LayoutChangeEvent) => {
    offsets.current[key] = e.nativeEvent.layout.y;
  };

  const pickSort = () => setSortOpen(true);
  const overflow = () => setMenuOpen(true);
  const onMenu = (key: "refresh" | "locations" | "disconnect") => {
    if (key === "refresh") {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      refresh();
    } else if (key === "locations") setLocationsOpen(true);
    else disconnect();
  };

  const postReply = async (id: string, text: string) => {
    await wait(900);
    setReplies((r) => ({ ...r, [id]: { text, by: "owner", status: "saved" } }));
    toast.success("Reply saved", "Publishes to Google once the connection is live.");
  };

  const savePost = async (draft: PostDraft) => {
    await wait(900);
    const editing = composer.post;
    setPosts((list) =>
      editing ? list.map((p) => (p.id === editing.id ? { ...p, ...draft } : p)) : [{ id: `gp_${Date.now()}`, ...draft, time: "Just now", views: 0 }, ...list]
    );
    setComposer({ open: false });
    toast.success(editing ? "Post updated" : "Post published");
  };

  // A post's menu is a picker sheet (edit / delete); only the delete itself asks in an Alert.
  const [postMenu, setPostMenu] = useState<GooglePost | null>(null);
  const postActions = (p: GooglePost) => setPostMenu(p);
  const deletePost = (p: GooglePost) =>
    Alert.alert("Delete this post?", "It's removed from your Business Profile on Google.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          setPosts((list) => list.filter((x) => x.id !== p.id));
          toast.info("Post deleted");
        },
      },
    ]);

  // Compact Google-style header: G mark + title; business avatar + overflow on the right.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <GoogleLogo size={22} />
          <GText variant="headline" color={G.text} style={{ fontSize: 17, lineHeight: 24 }} numberOfLines={1}>
            Google Business Profile
          </GText>
        </View>
      ),
      headerRight: () => (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full active:bg-primaryTint"
            onPress={() => navigation.navigate("More", { screen: "BusinessProfile", initial: false })}
            accessibilityLabel={`${mockBusiness.name} profile`}
          >
            <GAvatar name={mockBusiness.name} size={30} color={colors.peach} />
          </Button>
          {connected ? <GIconButton icon="more-vert" label="More options" onPress={overflow} /> : null}
        </View>
      ),
    });
  }, [navigation, connected]);

  // ------------------------------------------------------------------ not connected
  if (!connected) {
    return (
      <ScrollView overScrollMode="never" style={{ flex: 1, backgroundColor: G.page }} contentContainerStyle={{ flexGrow: 1 }}>
        <Page style={{ paddingBottom: 40 + bottomSpace + OVERSCROLL }}>
          <Reveal style={{ paddingHorizontal: 20, paddingTop: 16 }}>
            <ConnectCard connecting={connecting} onConnect={connect} businessName={mockBusiness.name} />
          </Reveal>
          <Reveal delay={60}>
            <GText variant="caption" style={{ textAlign: "center", paddingHorizontal: 32, marginTop: 28 }}>
              Sparkr is not affiliated with Google. Google and the Google logo are trademarks of Google LLC.
            </GText>
          </Reveal>
        </Page>
      </ScrollView>
    );
  }

  // ------------------------------------------------------------------ connected
  return (
    <>
      <ScrollView
        overScrollMode="never"
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: G.page }}
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={G.blueText} colors={[G.blue, G.red, G.yellow, G.green]} />
        }
      >
       <Page style={{ paddingBottom: 40 + bottomSpace + OVERSCROLL }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 28 }}>
        {/* Profile overview */}
        <Reveal>
          <GCard>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              <GAvatar name={mockBusiness.name} size={52} color={G.blue} />
              <View style={{ flex: 1 }}>
                <GText variant="title" numberOfLines={1}>
                  {mockBusiness.name}
                </GText>
                <GText variant="body" color={G.textSecondary} numberOfLines={1}>
                  {CATEGORY_LABEL[mockBusiness.category]}
                  {mockBusiness.cuisine ? ` · ${mockBusiness.cuisine}` : ""}
                </GText>
              </View>
              <GChip label="Connected" tone="green" dot />
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 }}>
              <GText variant="headline" weight="medium">
                {mockBusiness.googleRating.toFixed(1)}
              </GText>
              <GStars rating={mockBusiness.googleRating} size={16} />
              <GText variant="body" color={G.textSecondary}>
                ({mockBusiness.googleReviewCount})
              </GText>
            </View>

            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 6, marginTop: 6 }}>
              <MaterialIcons name="location-on" size={16} color={G.textSecondary} style={{ marginTop: 2 }} />
              <GText variant="body" color={G.textSecondary} style={{ flex: 1 }}>
                {linkedBranches.length === 1
                  ? `1 location linked · ${linkedBranches[0].address}`
                  : `${linkedBranches.length} locations linked · ${linkedBranches.map((b) => b.name.split(" · ").pop()).join(", ")}`}
              </GText>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
              <GButton label="Manage locations" icon="storefront" variant="outlined" compact onPress={() => setLocationsOpen(true)} />
              <GButton label="Refresh" icon="refresh" variant="text" compact loading={refreshing} onPress={refresh} />
            </View>
          </GCard>
        </Reveal>

        {/* Section chips (jump links) */}
        <Reveal delay={40}>
          <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 6 }}>
            {SECTIONS.map((s) => (
              <Button
                key={s.key}
                variant="ghost"
                // Unpicked chips in the soft tint, as the kit's `JumpChips muted`: white vanishes on this page.
                className={
                  activeSection === s.key
                    ? "h-9 rounded-full px-4 py-0 gap-1.5 bg-primaryDeep active:bg-primaryDark"
                    : "h-9 rounded-full px-4 py-0 gap-1.5 bg-muted active:bg-primaryTint"
                }
                onPress={() => jumpTo(s.key)}
                accessibilityState={{ selected: activeSection === s.key }}
              >
                <MaterialIcons name={s.icon} size={18} color={activeSection === s.key ? colors.white : G.textSecondary} />
                <GText variant="label" color={activeSection === s.key ? colors.white : G.text}>
                  {s.label}
                </GText>
              </Button>
            ))}
          </ScrollView>
        </Reveal>

        {/* Reviews */}
        <GSection
          icon="rate-review"
          title="Reviews"
          subtitle={unreplied ? `${total} total · ${unreplied} awaiting reply` : `${total} total · all replied`}
          open={open.reviews}
          onToggle={() => toggle("reviews")}
          onLayout={onSectionLayout("reviews")}
          delay={80}
        >
          {/* Rating overview */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 20 }}>
            <View style={{ alignItems: "center", minWidth: 84 }}>
              <GText variant="display">{mockBusiness.googleRating.toFixed(1)}</GText>
              <GStars rating={mockBusiness.googleRating} size={18} />
              <GText variant="caption" style={{ marginTop: 4 }}>
                {total} reviews
              </GText>
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              {mockGoogleRatingBreakdown.map((r, i) => (
                <View key={r.stars} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <GText variant="caption" color={G.text} style={{ width: 10, textAlign: "center" }}>
                    {r.stars}
                  </GText>
                  <GAnimatedBar pct={(r.count / maxCount) * 100} delay={120 + i * 60} style={{ flex: 1 }} />
                  <GText variant="caption" style={{ width: 30, textAlign: "right" }}>
                    {r.count}
                  </GText>
                </View>
              ))}
            </View>
          </View>

          {/* Reputation */}
          <View style={{ flexDirection: "row", gap: 8, marginTop: 18 }}>
            <GMiniStat icon="forum" value={`${mockGoogleReputation.replyRatePct}%`} label="Reply rate" />
            <GMiniStat icon="timer" value={mockGoogleReputation.avgReplyTime} label="Avg. time to reply" />
            <GMiniStat icon="reviews" value={String(mockGoogleReputation.volume.at(-1)?.count ?? 0)} label="New this month" />
          </View>

          {/* Trend: rating or volume */}
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 18, marginBottom: 8 }}>
            <GText variant="caption" style={{ flex: 1 }}>
              {chart === "rating" ? "Average rating · last 6 months" : "New reviews · last 6 months"}
            </GText>
            <View style={{ flexDirection: "row", gap: 6 }}>
              <GFilterChip label="Rating" selected={chart === "rating"} onPress={() => setChart("rating")} />
              <GFilterChip label="Volume" selected={chart === "volume"} onPress={() => setChart("volume")} />
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 92 }}>
            {chart === "rating"
              ? mockGoogleRatingTrend.map((m, i) => (
                  <View key={m.month} style={{ alignItems: "center", flex: 1, gap: 4 }}>
                    <GText variant="caption" weight="medium" color={G.text}>
                      {m.rating.toFixed(1)}
                    </GText>
                    <GAnimatedColumn height={Math.max(6, (m.rating - 4) * 48)} delay={i * 50} />
                    <GText variant="caption">{m.month}</GText>
                  </View>
                ))
              : mockGoogleReputation.volume.map((m, i) => (
                  <View key={m.month} style={{ alignItems: "center", flex: 1, gap: 4 }}>
                    <GText variant="caption" weight="medium" color={G.text}>
                      {m.count}
                    </GText>
                    <GAnimatedColumn height={Math.max(6, (m.count / maxVolume) * 48)} delay={i * 50} color={G.green} />
                    <GText variant="caption">{m.month}</GText>
                  </View>
                ))}
          </View>

          {/* Search, filters, sort */}
          <View style={{ marginTop: 20 }}>
            <GSearchField
              value={query}
              onChangeText={(v) => {
                setQuery(v);
                setShown(PAGE);
              }}
              placeholder="Search reviews"
            />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}>
            <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
              {(
                [
                  ["all", "All"],
                  ["positive", "4–5 stars"],
                  ["negative", "1–3 stars"],
                  ["unreplied", "Awaiting reply"],
                ] as const
              ).map(([key, label]) => (
                <GFilterChip
                  key={key}
                  label={label}
                  selected={filter === key}
                  onPress={() => {
                    setFilter(key);
                    setShown(PAGE);
                  }}
                />
              ))}
            </ScrollView>
            <GIconButton icon="sort" label={`Sort: ${SORT_LABEL[sort]}`} onPress={pickSort} />
          </View>
          <GText variant="caption" style={{ marginTop: 6 }}>
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"} · {SORT_LABEL[sort]}
          </GText>

          {/* Review cards */}
          <View style={{ gap: 10, marginTop: 12 }}>
            {reviews.length === 0 ? (
              <View style={{ alignItems: "center", paddingVertical: 24, gap: 6 }}>
                <MaterialIcons name={query ? "search" : "check-circle"} size={32} color={query ? G.textSecondary : G.green} />
                <GText variant="body" color={G.textSecondary} style={{ textAlign: "center" }}>
                  {query ? `No reviews match "${query.trim()}".` : "Nothing here — every review has a reply."}
                </GText>
              </View>
            ) : (
              visibleReviews.map((r) => (
                <ReviewCard
                  key={r.id}
                  review={r}
                  reply={replies[r.id]}
                  expanded={expandedReview === r.id}
                  onToggle={() => setExpandedReview((cur) => (cur === r.id ? null : r.id))}
                  onReply={(text) => postReply(r.id, text)}
                  autoReply={autoReply}
                  tone={tone}
                  businessName={mockBusiness.name}
                />
              ))
            )}
            {reviews.length > shown ? (
              <View style={{ alignItems: "center", marginTop: 4 }}>
                <GButton label={`Show more (${reviews.length - shown})`} icon="expand-more" variant="outlined" compact onPress={() => setShown((n) => n + PAGE)} />
              </View>
            ) : null}
          </View>
        </GSection>

        {/* Performance */}
        <GSection
          icon="insights"
          title="Performance"
          subtitle="Last 30 days · how people find you on Google"
          open={open.performance}
          onToggle={() => toggle("performance")}
          onLayout={onSectionLayout("performance")}
          delay={120}
        >
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}>
            {mockGoogleProfileStats.map((s) => {
              const up = (s.changePct ?? 0) >= 0;
              return (
                <View key={s.id} style={[{ width: "48.5%", backgroundColor: G.bg, borderRadius: 20, padding: 14 }, shadows.card]}>
                  <GText variant="caption" numberOfLines={1}>
                    {s.label}
                  </GText>
                  <GText variant="title" style={{ fontSize: 24, lineHeight: 33, marginTop: 4 }}>
                    {s.value}
                  </GText>
                  {s.changePct !== undefined ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 2, marginTop: 4 }}>
                      <MaterialIcons name={up ? "arrow-upward" : "arrow-downward"} size={14} color={up ? G.greenText : G.redText} />
                      <GText variant="caption" weight="medium" color={up ? G.greenText : G.redText}>
                        {Math.abs(s.changePct)}%
                      </GText>
                      <GText variant="caption"> vs previous</GText>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        </GSection>

        {/* Posts */}
        <GSection
          icon="campaign"
          title="Posts on Google"
          subtitle={`${posts.length} published`}
          action={<GButton label="New post" icon="add" variant="text" compact onPress={() => setComposer({ open: true })} />}
          open={open.posts}
          onToggle={() => toggle("posts")}
          onLayout={onSectionLayout("posts")}
          delay={160}
        >
          {posts.length === 0 ? (
            <View style={{ alignItems: "center", paddingVertical: 20, gap: 8 }}>
              <GIconBox icon="campaign" size={44} />
              <GText variant="body" color={G.textSecondary} style={{ textAlign: "center" }}>
                No posts yet. Updates, offers and events show up on your profile in Search and Maps.
              </GText>
              <GButton label="Write your first post" variant="tonal" compact onPress={() => setComposer({ open: true })} />
            </View>
          ) : (
            posts.map((p, i) => {
              const kind = POST_KIND[p.kind];
              return (
                <Reveal key={p.id} style={{ marginBottom: i < posts.length - 1 ? 12 : 0 }}>
                  <GTapCard onPress={() => postActions(p)} accessibilityLabel={`${p.title}, ${kind.label}`}>
                    {/* A plain glyph leads the row, as on every list in the app. */}
                    <View style={{ width: 28, alignItems: "center" }}>
                      <MaterialIcons name={kind.icon} size={22} color={G.text} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <GText variant="body" weight="medium" numberOfLines={1}>
                        {p.title}
                      </GText>
                      <GText variant="caption" numberOfLines={1}>
                        {kind.label} · {p.time}
                      </GText>
                    </View>
                    <GText variant="caption" color={G.textSecondary} style={{ marginLeft: 8 }}>
                      {compact(p.views)} views
                    </GText>
                    <MaterialIcons name="more-vert" size={20} color={G.textSecondary} style={{ marginLeft: 4 }} />
                  </GTapCard>
                </Reveal>
              );
            })
          )}
        </GSection>

        {/* Settings */}
        <GSection
          icon="settings"
          title="Review settings"
          subtitle={autoReply ? `AI auto-replies on · ${toneLabel} tone` : "AI auto-replies off"}
          open={open.settings}
          onToggle={() => toggle("settings")}
          onLayout={onSectionLayout("settings")}
          delay={200}
        >
          <GSwitchRow
            icon="auto-awesome"
            title="AI auto-replies"
            description="AI replies to every review in your tone and posts it as the owner's response."
            value={autoReply}
            onValueChange={setAutoReply}
          />
          <GTapCard className="my-3" onPress={() => setToneOpen(true)} accessibilityLabel={`AI reply tone, ${toneLabel}`}>
            <MaterialIcons name="auto-fix-high" size={22} color={G.textSecondary} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <GText variant="headline" weight="regular">
                Reply tone
              </GText>
              <GText variant="caption">{TONES.find((t) => t.key === tone)?.description}</GText>
            </View>
            <GText variant="label" color={G.blueText} style={{ marginRight: 4 }}>
              {toneLabel}
            </GText>
            <MaterialIcons name="chevron-right" size={22} color={G.textSecondary} />
          </GTapCard>
          <GSwitchRow icon="notifications-none" title="Review notifications" value={notify} onValueChange={setNotify} last />
          <View style={{ marginTop: 8 }}>
            <GButton label="Disconnect Google" icon="link-off" variant="text" compact onPress={disconnect} />
          </View>
        </GSection>

        <Reveal delay={240}>
          <GText variant="caption" style={{ textAlign: "center", paddingHorizontal: 12 }}>
            Sparkr is not affiliated with Google. Google and the Google logo are trademarks of Google LLC.
          </GText>
        </Reveal>
        </View>
       </Page>
      </ScrollView>

      <LocationsSheet
        visible={locationsOpen}
        onClose={() => setLocationsOpen(false)}
        locations={mockBranches}
        linked={linked}
        onSave={(ids) => {
          setLinked(ids);
          setLocationsOpen(false);
          toast.success("Locations updated", `${ids.length} ${ids.length === 1 ? "location" : "locations"} linked.`);
        }}
      />
      <PostComposerSheet
        visible={composer.open}
        onClose={() => setComposer({ open: false })}
        initial={composer.post}
        businessName={mockBusiness.name}
        onSave={savePost}
      />
      <PickerSheet
        visible={sortOpen}
        onClose={() => setSortOpen(false)}
        title="Sort reviews"
        options={(["newest", "lowest", "highest"] as Sort[]).map((s) => ({ key: s, label: SORT_LABEL[s] }))}
        value={sort}
        onSelect={setSort}
      />
      <PickerSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Google Business Profile"
        options={[
          { key: "refresh", label: "Refresh", icon: "refresh-outline" },
          { key: "locations", label: `Manage locations · ${linkedBranches.length} linked`, icon: "storefront-outline" },
          { key: "disconnect", label: "Disconnect Google", icon: "unlink-outline", destructive: true },
        ]}
        onSelect={onMenu}
      />
      <PickerSheet
        visible={!!postMenu}
        onClose={() => setPostMenu(null)}
        title={postMenu?.title ?? "Post"}
        subtitle={postMenu ? `${POST_KIND[postMenu.kind].label} · ${postMenu.time} · ${compact(postMenu.views)} views` : undefined}
        options={[
          { key: "edit", label: "Edit", icon: "create-outline" as const },
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = postMenu;
          setPostMenu(null);
          if (!p) return;
          setTimeout(() => (k === "edit" ? setComposer({ open: true, post: p }) : deletePost(p)), 250);
        }}
      />
      <ToneSheet
        visible={toneOpen}
        onClose={() => setToneOpen(false)}
        tone={tone}
        onSave={(t) => {
          setTone(t);
          setToneOpen(false);
          toast.success("Reply tone saved");
        }}
        preview={(t) => draftReply(SAMPLE_REVIEW, t, mockBusiness.name)}
      />
    </>
  );
}
