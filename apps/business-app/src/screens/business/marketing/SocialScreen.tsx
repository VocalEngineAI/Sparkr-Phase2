import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, RefreshControl, ScrollView, View, type LayoutChangeEvent, type ScrollViewInstance } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { shadows } from "@sparkr/ui";
import { mockBusiness, mockSocialAccounts, mockSocialPosts, type ScheduledSocialPost, type SocialAccount, type SocialPlatform } from "@sparkr/shared";
import { Button, compact, HeaderBand, OVERSCROLL, Page, PlatformIcon, PlatformRow, platformLabel, Text } from "../../../components/business/kit";
import {
  G,
  GAvatar,
  GButton,
  GCard,
  GChip,
  GFilterChip,
  GIconBox,
  GIconButton,
  GMiniStat,
  GNotice,
  GSection,
  GText,
  Reveal,
  type MaterialIconName,
} from "../../../components/business/google";
import { BottomSheet } from "../../../components/business/BottomSheet";
import Field from "../../../components/business/Field";
import { PlatformCheckRow, SocialComposerSheet } from "../../../components/business/marketing/SocialComposerSheet";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Social media management: connected platforms, default "post to" platforms, content
// calendar & scheduling (write once, post to the platforms you pick), AI captions & hashtags,
// and performance tracking. Business posting only — influencers can't post through this.
//
// Laid out like the Google Business Profile screen (google.tsx sub-kit): a profile overview
// card floating on the blue band, jump chips, then flat collapsible sections. Accounts, posts
// and defaults are screen state on sample data; connecting a platform stands in for its OAuth.

type SectionKey = "accounts" | "calendar" | "posts" | "captions";
type Composer = { open: boolean; caption?: string; platforms?: SocialPlatform[] };

const SECTIONS: { key: SectionKey; icon: MaterialIconName; label: string }[] = [
  { key: "accounts", icon: "hub", label: "Accounts" },
  { key: "calendar", icon: "calendar-month", label: "Calendar" },
  { key: "posts", icon: "dynamic-feed", label: "Posts" },
  { key: "captions", icon: "auto-awesome", label: "AI captions" },
];

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dayStrip() {
  const today = new Date();
  return Array.from({ length: 7 }, (_, offset) => {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    return { offset, label: offset === 0 ? "Today" : DAY[d.getDay()], date: d.getDate() };
  });
}

// Stand-in for the AI caption generator until the LLM is wired up.
function fakeCaption(topic: string) {
  const t = topic.trim() || "tonight's specials";
  return `Come hungry 🍣 ${t.charAt(0).toUpperCase() + t.slice(1)} at Tang Sushie, Grand St. Members earn coins on every visit.\n\n#nycsushi #omakase #chinatownnyc #tangsushie`;
}

export default function SocialScreen({ navigation }: MarketingScreenProps<"Social">) {
  const [accounts, setAccounts] = useState<SocialAccount[]>(mockSocialAccounts);
  const [posts, setPosts] = useState<ScheduledSocialPost[]>(mockSocialPosts);
  const [defaults, setDefaults] = useState<SocialPlatform[]>(["instagram", "facebook"]);
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [draftDefaults, setDraftDefaults] = useState<SocialPlatform[]>([]);
  const [selectedDay, setSelectedDay] = useState(0);
  const [tab, setTab] = useState<"scheduled" | "posted">("scheduled");
  const [platformFilter, setPlatformFilter] = useState<SocialPlatform | "all">("all");
  const [topic, setTopic] = useState("");
  const [caption, setCaption] = useState("");
  const [composer, setComposer] = useState<Composer>({ open: false });
  const [managing, setManaging] = useState<SocialPlatform | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const toast = useToast();

  const [open, setOpen] = useState<Record<SectionKey, boolean>>({ accounts: true, calendar: true, posts: true, captions: true });
  const [activeSection, setActiveSection] = useState<SectionKey | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Partial<Record<SectionKey, number>>>({});

  // Derived
  const connected = accounts.filter((a) => a.connected);
  const liveDefaults = defaults.filter((p) => connected.some((a) => a.platform === p));
  const followers = connected.reduce((n, a) => n + (a.followers ?? 0), 0);
  const posted = posts.filter((p) => p.status === "posted");
  const scheduledCount = posts.filter((p) => p.status === "scheduled").length;
  const withEngagement = posted.filter((p) => p.engagementPct);
  const avgEngagement = withEngagement.length ? withEngagement.reduce((n, p) => n + (p.engagementPct ?? 0), 0) / withEngagement.length : 0;
  const totalReach = posted.reduce((n, p) => n + (p.reach ?? 0), 0);
  const days = dayStrip();
  const dayPosts = posts.filter((p) => p.status === "scheduled" && p.dayOffset === selectedDay);
  const listed = useMemo(
    () => posts.filter((p) => p.status === tab && (platformFilter === "all" || p.platforms.includes(platformFilter))),
    [posts, tab, platformFilter]
  );
  const managed = accounts.find((a) => a.platform === managing);

  // Actions
  const refresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 900);
  }, []);

  const openComposer = (c: Omit<Composer, "open"> = {}) => setComposer({ open: true, ...c });

  const connect = (platform: SocialPlatform) => {
    const name = platformLabel(platform);
    Alert.alert(`Connect ${name}?`, `You'll sign in to ${name} and allow Sparkr to publish posts for ${mockBusiness.name}. Sparkr never sees your password.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Continue",
        onPress: () => {
          setAccounts((list) => list.map((a) => (a.platform === platform ? { ...a, connected: true, handle: "@tangsushie", followers: 0 } : a)));
          toast.success(`${name} connected`, "You can post and schedule to it now.");
        },
      },
    ]);
  };

  const disconnect = (platform: SocialPlatform) => {
    const name = platformLabel(platform);
    Alert.alert(`Disconnect ${name}?`, "Scheduled posts to it won't go out until you reconnect.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disconnect",
        style: "destructive",
        onPress: () => {
          setAccounts((list) => list.map((a) => (a.platform === platform ? { ...a, connected: false, handle: undefined, followers: undefined } : a)));
          setDefaults((list) => list.filter((p) => p !== platform));
          if (platformFilter === platform) setPlatformFilter("all");
          toast.show(`${name} disconnected`, "neutral");
        },
      },
    ]);
  };

  const toggleDefault = (platform: SocialPlatform) => {
    const on = defaults.includes(platform);
    setDefaults((list) => (on ? list.filter((p) => p !== platform) : [...list, platform]));
    toast.show(on ? `${platformLabel(platform)} removed from defaults` : `${platformLabel(platform)} added to defaults`, "neutral");
  };

  const openDefaults = () => {
    setDraftDefaults(liveDefaults);
    setDefaultsOpen(true);
  };

  const submit = (post: ScheduledSocialPost) => {
    setPosts((list) => [post, ...list]);
    setComposer({ open: false });
    const where = post.platforms.map(platformLabel).join(", ");
    setPlatformFilter("all");
    if (post.status === "posted") {
      setTab("posted");
      toast.success(`Posted to ${where}`, "Performance shows here as it comes in.");
    } else {
      setTab("scheduled");
      setSelectedDay(post.dayOffset);
      toast.success(`Scheduled for ${post.when}`, where);
    }
  };

  const deletePost = (p: ScheduledSocialPost) =>
    Alert.alert(p.status === "scheduled" ? "Cancel this post?" : "Remove from Sparkr?", p.status === "scheduled" ? "It won't go out." : "It stays live on each platform.", [
      { text: "Keep", style: "cancel" },
      {
        text: p.status === "scheduled" ? "Cancel post" : "Remove",
        style: "destructive",
        onPress: () => {
          setPosts((list) => list.filter((x) => x.id !== p.id));
          toast.show(p.status === "scheduled" ? "Post cancelled" : "Post removed", "neutral");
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

  // Header: title + new-post and overflow actions.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
          <GIconButton icon="edit-square" label="New post" color="#FFFFFF" onPress={() => openComposer()} />
          <GIconButton icon="more-vert" label="More options" color="#FFFFFF" onPress={() => setMenuOpen(true)} />
        </View>
      ),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);

  return (
    <>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: G.blue }}
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={G.blue} colors={[G.blue]} />}
      >
        <Page style={{ paddingBottom: 40 + OVERSCROLL }}>
          <HeaderBand compact />
          <View style={{ paddingHorizontal: 20, marginTop: -24, gap: 28 }}>
            {/* Overview */}
            <Reveal>
              <GCard>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                  <GAvatar name={mockBusiness.name} size={52} color={G.blue} />
                  <View style={{ flex: 1 }}>
                    <GText variant="title" numberOfLines={1}>
                      {mockBusiness.name}
                    </GText>
                    <GText variant="body" color={G.textSecondary} numberOfLines={1}>
                      {connected.length} of {accounts.length} platforms connected
                    </GText>
                  </View>
                  <GChip label={connected.length ? "Live" : "Not set up"} tone={connected.length ? "green" : "grey"} dot />
                </View>

                <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
                  <GMiniStat icon="groups" value={compact(followers)} label="Followers" />
                  <GMiniStat icon="schedule-send" value={String(scheduledCount)} label="Scheduled" />
                  <GMiniStat icon="favorite-border" value={`${avgEngagement.toFixed(1)}%`} label="Engagement" />
                </View>

                {/* Default platforms: where new posts go unless you change them per post */}
                <Button
                  variant="ghost"
                  className="h-auto flex-row items-center justify-start gap-0 rounded-2xl bg-muted px-3.5 py-3 mt-3 active:bg-primaryTint"
                  onPress={openDefaults}
                  accessibilityLabel={`Posting to by default: ${liveDefaults.map(platformLabel).join(", ") || "none"}. Change`}
                >
                  <View style={{ flex: 1 }}>
                    <GText variant="caption">New posts go to</GText>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4, minHeight: 20 }}>
                      {liveDefaults.length ? (
                        <>
                          <PlatformRow platforms={liveDefaults} size={18} />
                          <GText variant="label" numberOfLines={1} style={{ flex: 1 }}>
                            {liveDefaults.map(platformLabel).join(", ")}
                          </GText>
                        </>
                      ) : (
                        <GText variant="label" color={G.textSecondary}>
                          No defaults · pick per post
                        </GText>
                      )}
                    </View>
                  </View>
                  <GText variant="label" color={G.blueText}>
                    Change
                  </GText>
                </Button>

                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
                  <GButton label="New post" icon="edit" compact onPress={() => openComposer()} />
                  <GButton label="Refresh" icon="refresh" variant="text" compact loading={refreshing} onPress={refresh} />
                </View>
              </GCard>
            </Reveal>

            {/* Jump chips */}
            <Reveal delay={40}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingVertical: 6 }}>
                {SECTIONS.map((s) => {
                  const on = activeSection === s.key;
                  return (
                    <Button
                      key={s.key}
                      variant="ghost"
                      className={on ? "h-9 rounded-full px-4 py-0 gap-1.5 bg-primary active:bg-primaryDark" : "h-9 rounded-full px-4 py-0 gap-1.5 bg-surface active:bg-muted"}
                      onPress={() => jumpTo(s.key)}
                      accessibilityState={{ selected: on }}
                    >
                      <MaterialIcons name={s.icon} size={18} color={on ? "#FFFFFF" : G.textSecondary} />
                      <GText variant="label" color={on ? "#FFFFFF" : G.text}>
                        {s.label}
                      </GText>
                    </Button>
                  );
                })}
              </ScrollView>
            </Reveal>

            {/* Accounts */}
            <GSection
              icon="hub"
              title="Accounts"
              subtitle={`${connected.length} connected · ${liveDefaults.length} posting by default`}
              open={open.accounts}
              onToggle={() => toggle("accounts")}
              onLayout={onSectionLayout("accounts")}
              delay={80}
            >
              <View style={{ gap: 10 }}>
                {accounts.map((a) => {
                  const name = platformLabel(a.platform);
                  const isDefault = a.connected && defaults.includes(a.platform);
                  return (
                    <Button
                      key={a.platform}
                      variant="ghost"
                      className="h-auto flex-row items-center justify-start gap-0 rounded-card bg-surface p-3.5 active:bg-surface active:opacity-80"
                      style={shadows.card}
                      onPress={() => (a.connected ? setManaging(a.platform) : connect(a.platform))}
                      accessibilityLabel={a.connected ? `${name}, connected${isDefault ? ", posting by default" : ""}. Options` : `Connect ${name}`}
                    >
                      <View
                        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: G.surface, alignItems: "center", justifyContent: "center", opacity: a.connected ? 1 : 0.5 }}
                      >
                        <PlatformIcon platform={a.platform} size={22} />
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <GText variant="headline" weight="medium" color={a.connected ? G.text : G.textSecondary}>
                          {name}
                        </GText>
                        <GText variant="caption" numberOfLines={1}>
                          {a.connected ? [a.handle, a.followers !== undefined ? `${compact(a.followers)} followers` : null].filter(Boolean).join(" · ") : "Not connected"}
                        </GText>
                      </View>
                      {a.connected ? (
                        <>
                          {isDefault ? <GChip label="Default" tone="blue" icon="check" /> : null}
                          <MaterialIcons name="more-vert" size={20} color={G.textSecondary} style={{ marginLeft: 4 }} />
                        </>
                      ) : (
                        <GChip label="Connect" tone="grey" icon="add" />
                      )}
                    </Button>
                  );
                })}
              </View>
            </GSection>

            {/* Calendar */}
            <GSection
              icon="calendar-month"
              title="Content calendar"
              subtitle={`${scheduledCount} scheduled this week`}
              action={<GButton label="Schedule" icon="add" variant="text" compact onPress={() => openComposer()} />}
              open={open.calendar}
              onToggle={() => toggle("calendar")}
              onLayout={onSectionLayout("calendar")}
              delay={120}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 14 }}>
                {days.map((d) => {
                  const count = posts.filter((p) => p.status === "scheduled" && p.dayOffset === d.offset).length;
                  const selected = d.offset === selectedDay;
                  return (
                    <Button
                      key={d.offset}
                      variant="ghost"
                      className={selected ? "w-[13%] h-[68px] flex-col gap-0.5 px-0 rounded-2xl bg-primary active:bg-primaryDark" : "w-[13%] h-[68px] flex-col gap-0.5 px-0 rounded-2xl bg-surface active:bg-muted"}
                      style={selected ? undefined : shadows.card}
                      onPress={() => setSelectedDay(d.offset)}
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${d.label} ${d.date}, ${count} scheduled`}
                    >
                      <GText variant="caption" color={selected ? "#FFFFFF" : G.textSecondary} style={{ fontSize: 11 }}>
                        {d.label}
                      </GText>
                      <GText variant="headline" color={selected ? "#FFFFFF" : G.text}>
                        {d.date}
                      </GText>
                      <View style={{ flexDirection: "row", gap: 2, height: 5 }}>
                        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
                          <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: selected ? "#FFFFFF" : G.blue }} />
                        ))}
                      </View>
                    </Button>
                  );
                })}
              </View>
              {dayPosts.length === 0 ? (
                <View style={{ alignItems: "center", paddingVertical: 16, gap: 8 }}>
                  <GIconBox icon="event-available" size={44} />
                  <GText variant="body" color={G.textSecondary}>
                    Nothing scheduled for this day.
                  </GText>
                  <GButton label="Schedule a post" variant="tonal" compact onPress={() => openComposer()} />
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  {dayPosts.map((p) => (
                    <Reveal key={p.id}>
                      <PostCard post={p} onPress={() => deletePost(p)} />
                    </Reveal>
                  ))}
                </View>
              )}
            </GSection>

            {/* Posts */}
            <GSection
              icon="dynamic-feed"
              title="Posts"
              subtitle={`${posted.length} posted · ${compact(totalReach)} total reach`}
              open={open.posts}
              onToggle={() => toggle("posts")}
              onLayout={onSectionLayout("posts")}
              delay={160}
            >
              <View style={{ flexDirection: "row", gap: 8 }}>
                <GFilterChip label="Scheduled" selected={tab === "scheduled"} onPress={() => setTab("scheduled")} />
                <GFilterChip label="Posted" selected={tab === "posted"} onPress={() => setTab("posted")} />
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
                <GFilterChip label="All platforms" selected={platformFilter === "all"} onPress={() => setPlatformFilter("all")} />
                {connected.map((a) => (
                  <Button
                    key={a.platform}
                    variant="ghost"
                    className={platformFilter === a.platform ? "h-9 rounded-full px-3.5 py-0 gap-1.5 bg-primaryTint active:bg-primaryTint" : "h-9 rounded-full px-3.5 py-0 gap-1.5 bg-surface active:bg-muted"}
                    onPress={() => setPlatformFilter(a.platform)}
                    accessibilityState={{ selected: platformFilter === a.platform }}
                  >
                    <PlatformIcon platform={a.platform} size={15} />
                    <GText variant="label" color={platformFilter === a.platform ? G.blueText : G.textSecondary}>
                      {platformLabel(a.platform)}
                    </GText>
                  </Button>
                ))}
              </ScrollView>

              <View style={{ gap: 10, marginTop: 14 }}>
                {listed.length === 0 ? (
                  <View style={{ alignItems: "center", paddingVertical: 20, gap: 6 }}>
                    <MaterialIcons name={tab === "scheduled" ? "event-busy" : "insights"} size={32} color={G.textSecondary} />
                    <GText variant="body" color={G.textSecondary} style={{ textAlign: "center" }}>
                      {tab === "scheduled" ? "Nothing scheduled" : "Nothing posted"}
                      {platformFilter === "all" ? " yet." : ` to ${platformLabel(platformFilter)} yet.`}
                    </GText>
                  </View>
                ) : (
                  listed.map((p) => (
                    <Reveal key={p.id}>
                      <PostCard post={p} onPress={() => deletePost(p)} />
                    </Reveal>
                  ))
                )}
              </View>
            </GSection>

            {/* AI captions */}
            <GSection
              icon="auto-awesome"
              title="AI captions & hashtags"
              subtitle="Describe the post, get a ready-to-use caption"
              open={open.captions}
              onToggle={() => toggle("captions")}
              onLayout={onSectionLayout("captions")}
              delay={200}
            >
              <Field label="What's the post about?" hint="e.g. the new winter roll" value={topic} onChangeText={setTopic} returnKeyType="done" />
              <View style={{ flexDirection: "row", marginTop: 12 }}>
                <GButton label={caption ? "Generate again" : "Generate caption"} icon="auto-awesome" variant="tonal" onPress={() => setCaption(fakeCaption(topic))} />
              </View>
              {caption ? (
                <Reveal style={{ marginTop: 12 }}>
                  <GCard style={{ backgroundColor: G.blueTint }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 }}>
                      <MaterialIcons name="auto-awesome" size={16} color={G.blueText} />
                      <GText variant="label" color={G.blueText}>
                        Suggested caption
                      </GText>
                    </View>
                    <Text className="text-sm leading-5">{caption}</Text>
                    <View style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 12 }}>
                      <GButton label="Use in a post" icon="edit" compact onPress={() => openComposer({ caption })} />
                    </View>
                  </GCard>
                </Reveal>
              ) : null}
            </GSection>

            <Reveal delay={240}>
              <GNotice text="What's possible on each platform depends on its API. Only your business can post here, not influencers." />
            </Reveal>
          </View>
        </Page>
      </ScrollView>

      <SocialComposerSheet
        visible={composer.open}
        accounts={accounts}
        defaultPlatforms={defaults}
        initialPlatforms={composer.platforms}
        initialCaption={composer.caption}
        onConnect={connect}
        onClose={() => setComposer({ open: false })}
        onSubmit={submit}
      />

      {/* Default platforms */}
      <BottomSheet
        visible={defaultsOpen}
        onClose={() => setDefaultsOpen(false)}
        title="Default platforms"
        subtitle="New posts start with these ticked. You can still change them on each post."
        footer={
          <>
            <Button variant="ghost" onPress={() => setDefaultsOpen(false)}>
              <Text>Cancel</Text>
            </Button>
            <Button
              className="px-6"
              onPress={() => {
                setDefaults(draftDefaults);
                setDefaultsOpen(false);
                toast.success("Default platforms saved", draftDefaults.map(platformLabel).join(", ") || "None — you'll pick per post");
              }}
            >
              <Text>Save</Text>
            </Button>
          </>
        }
      >
        <View className="pb-2">
          {accounts.map((a, i) => (
            <PlatformCheckRow
              key={a.platform}
              account={a}
              checked={draftDefaults.includes(a.platform)}
              onToggle={() => setDraftDefaults((list) => (list.includes(a.platform) ? list.filter((p) => p !== a.platform) : [...list, a.platform]))}
              onConnect={() => {
                setDefaultsOpen(false);
                setTimeout(() => connect(a.platform), 250);
              }}
              last={i === accounts.length - 1}
            />
          ))}
        </View>
      </BottomSheet>

      {/* One account's menu */}
      <PickerSheet
        visible={!!managing}
        onClose={() => setManaging(null)}
        title={managing ? platformLabel(managing) : ""}
        subtitle={managed?.handle}
        options={[
          { key: "post", label: `New post on ${managing ? platformLabel(managing) : ""}`, description: "Opens the composer with only this platform ticked.", icon: "create-outline" as const },
          managing && defaults.includes(managing)
            ? { key: "default", label: "Remove from defaults", description: "New posts won't tick it automatically.", icon: "remove-circle-outline" as const }
            : { key: "default", label: "Post here by default", description: "New posts tick it automatically.", icon: "checkmark-circle-outline" as const },
          { key: "disconnect", label: "Disconnect", description: "Stop Sparkr posting to this account.", icon: "unlink-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = managing;
          setManaging(null);
          if (!p) return;
          if (k === "disconnect") setTimeout(() => disconnect(p), 250);
          else if (k === "default") toggleDefault(p);
          else setTimeout(() => openComposer({ platforms: [p] }), 250);
        }}
      />

      {/* Header overflow */}
      <PickerSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Social media"
        options={[
          { key: "defaults", label: "Default platforms", description: liveDefaults.map(platformLabel).join(", ") || "None", icon: "checkbox-outline" },
          { key: "refresh", label: "Refresh", icon: "refresh-outline" },
        ]}
        onSelect={(k) => {
          setMenuOpen(false);
          if (k === "defaults") setTimeout(openDefaults, 250);
          else {
            scrollRef.current?.scrollTo({ y: 0, animated: true });
            refresh();
          }
        }}
      />
    </>
  );
}

/** A scheduled or posted item: platforms, time, caption, and reach / engagement once posted. */
function PostCard({ post, onPress }: { post: ScheduledSocialPost; onPress: () => void }) {
  const isPosted = post.status === "posted";
  return (
    <Button
      variant="ghost"
      className="h-auto flex-col items-stretch justify-start gap-0 rounded-card bg-surface p-3.5 active:bg-surface active:opacity-80"
      style={shadows.card}
      onPress={onPress}
      accessibilityLabel={`${isPosted ? "Posted" : "Scheduled"} ${post.when} to ${post.platforms.map(platformLabel).join(", ")}`}
    >
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <PlatformRow platforms={post.platforms} size={16} />
        <View style={{ flex: 1 }} />
        <MaterialIcons name={isPosted ? "check-circle" : "schedule"} size={14} color={isPosted ? G.greenText : G.textSecondary} />
        <GText variant="caption" style={{ marginLeft: 4 }}>
          {post.when}
        </GText>
        <MaterialIcons name="more-vert" size={18} color={G.textSecondary} style={{ marginLeft: 4 }} />
      </View>
      <GText variant="body" style={{ marginTop: 8 }} numberOfLines={3}>
        {post.caption}
      </GText>
      {isPosted ? (
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          <GChip label={post.reach ? `${compact(post.reach)} reach` : "Reach soon"} icon="visibility" tone="blue" />
          <GChip label={post.engagementPct ? `${post.engagementPct}% engagement` : "Engagement soon"} icon="favorite" tone="green" />
        </View>
      ) : null}
    </Button>
  );
}
