import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, RefreshControl, ScrollView, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import { mockBusiness, mockSocialAccounts, mockSocialPosts, type ScheduledSocialPost, type SocialAccount, type SocialPlatform } from "@sparkr/shared";
import { bandGradient, Button, HeaderBand, OVERSCROLL, Page, platformIconName, platformLabel, Segmented, Text } from "../../../components/business/kit";
import { G, GButton, GIconButton, GNotice, GText, Reveal } from "../../../components/business/google";
import { BottomSheet } from "../../../components/business/BottomSheet";
import { ContentPlanner, SocialPostCard, type ComposePrefill } from "../../../components/business/marketing/ContentPlanner";
import { MediaDock, MediaGrid } from "../../../components/business/marketing/MediaLibrary";
import { byTime, dayLabel, timeOf } from "../../../components/business/marketing/plannerDates";
import { PlatformCheckRow, ProfileAvatar, SocialComposerSheet } from "../../../components/business/marketing/SocialComposerSheet";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { pickMedia } from "../../../lib/media";
import { MEDIA_LIBRARY, type LibraryMedia } from "../../../lib/sampleMedia";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Social media management, laid out like Later's app:
//  · a profile switcher across the top (All, then each connected profile; tap the selected
//    one again for its options), which filters everything below;
//  · three tabs — Calendar (the visual planner, with the media library docked at the bottom:
//    pick media, tap a day), Media (the full library grid) and Posts (the queue, by day);
//  · a floating "Create post" button opening the post editor (profiles as avatars, media,
//    caption with the AI writer, post now or schedule at a best time).
// Business posting only — influencers can't post through this. Accounts, posts and the
// library are screen state on sample data; connecting a profile stands in for its OAuth.

type Tab = "calendar" | "media" | "posts";
type Profile = SocialPlatform | "all";
type Composer = { open: boolean; caption?: string; platforms?: SocialPlatform[]; media?: LibraryMedia; schedule?: { offset: number; time?: string } };
type MediaFilter = "all" | "photo" | "video" | "unused";

export default function SocialScreen({ navigation }: MarketingScreenProps<"Social">) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [accounts, setAccounts] = useState<SocialAccount[]>(mockSocialAccounts);
  const [posts, setPosts] = useState<ScheduledSocialPost[]>(mockSocialPosts);
  const [uploads, setUploads] = useState<LibraryMedia[]>([]);
  const [defaults, setDefaults] = useState<SocialPlatform[]>(["instagram", "facebook"]);

  const [tab, setTab] = useState<Tab>("calendar");
  const [profile, setProfile] = useState<Profile>("all");
  const [queue, setQueue] = useState<"scheduled" | "posted">("scheduled");
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>("all");

  const [placing, setPlacing] = useState<LibraryMedia | null>(null);
  const [moving, setMoving] = useState<ScheduledSocialPost | null>(null);
  const [focus, setFocus] = useState<{ offset: number; n: number } | undefined>(undefined);
  const [dockHeight, setDockHeight] = useState(0);

  const [composer, setComposer] = useState<Composer>({ open: false });
  const [actionFor, setActionFor] = useState<ScheduledSocialPost | null>(null);
  const [mediaFor, setMediaFor] = useState<LibraryMedia | null>(null);
  const [managing, setManaging] = useState<SocialPlatform | null>(null);
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [draftDefaults, setDraftDefaults] = useState<SocialPlatform[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Derived
  const connected = accounts.filter((a) => a.connected);
  const liveDefaults = defaults.filter((p) => connected.some((a) => a.platform === p));
  const library = useMemo(() => [...uploads, ...MEDIA_LIBRARY], [uploads]);
  const shown = useMemo(() => (profile === "all" ? posts : posts.filter((p) => p.platforms.includes(profile))), [posts, profile]);
  const usedIds = useMemo(() => new Set(posts.filter((p) => p.status === "scheduled" && p.mediaId).map((p) => p.mediaId!)), [posts]);
  const managed = accounts.find((a) => a.platform === managing);
  const filteredLibrary = library.filter((m) =>
    mediaFilter === "all" ? true : mediaFilter === "unused" ? !usedIds.has(m.id) : m.kind === mediaFilter
  );

  // Queue grouped by day: soonest first for scheduled, newest first for published.
  const groups = useMemo(() => {
    const list = shown.filter((p) => p.status === queue).sort(byTime);
    if (queue === "posted") list.reverse();
    const out: { offset: number; items: ScheduledSocialPost[] }[] = [];
    for (const p of list) {
      const last = out[out.length - 1];
      if (last && last.offset === p.dayOffset) last.items.push(p);
      else out.push({ offset: p.dayOffset, items: [p] });
    }
    return out;
  }, [shown, queue]);

  // Actions
  const refresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 900);
  }, []);

  const openComposer = (c: Omit<Composer, "open"> = {}) => setComposer({ open: true, ...c });
  const compose = ({ media, offset, time }: ComposePrefill) => openComposer({ media, schedule: offset !== undefined ? { offset, time } : undefined });

  const upload = async () => {
    const picked = await pickMedia({ video: true });
    if (!picked) return;
    const item: LibraryMedia = { id: `lib_up_${Date.now()}`, kind: picked.kind, label: picked.kind === "video" ? "Your video" : "Your photo", uri: picked.uri };
    setUploads((list) => [item, ...list]);
    if (tab === "calendar") {
      setPlacing(item);
      toast.info("Added to your library", "Now tap a day to schedule it.");
    } else toast.success("Added to your library");
  };

  /** Reschedule: same time, new day. */
  const move = (p: ScheduledSocialPost, offset: number) => {
    const label = `${dayLabel(offset)} · ${timeOf(p)}`;
    setPosts((list) => list.map((x) => (x.id === p.id ? { ...x, dayOffset: offset, when: label } : x)));
    setMoving(null);
    toast.success("Post moved", label);
  };

  const postNow = (p: ScheduledSocialPost) => {
    setPosts((list) => list.map((x) => (x.id === p.id ? { ...x, status: "posted", when: "Just now", dayOffset: 0, reach: 0, engagementPct: 0 } : x)));
    toast.success(`Posted to ${p.platforms.map(platformLabel).join(", ")}`, "Performance shows here as it comes in.");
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

  const submit = (post: ScheduledSocialPost) => {
    setPosts((list) => [post, ...list]);
    setComposer({ open: false });
    const where = post.platforms.map(platformLabel).join(", ");
    if (post.status === "posted") {
      setQueue("posted");
      toast.success(`Posted to ${where}`, "Performance shows here as it comes in.");
    } else {
      setQueue("scheduled");
      setFocus({ offset: post.dayOffset, n: Date.now() });
      toast.success(`Scheduled for ${post.when}`, where);
    }
  };

  const connect = (platform: SocialPlatform) => {
    const name = platformLabel(platform);
    Alert.alert(`Connect ${name}?`, `You'll sign in to ${name} and allow Sparkr to publish posts for ${mockBusiness.name}. Sparkr never sees your password.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Continue",
        onPress: () => {
          setAccounts((list) => list.map((a) => (a.platform === platform ? { ...a, connected: true, handle: "@tangsushie" } : a)));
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
          if (profile === platform) setProfile("all");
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

  const tapProfile = (p: Profile) => {
    if (p !== "all" && p === profile) setManaging(p); // tap the selected profile again: its options
    else setProfile(p);
  };

  const showTab = (t: Tab) => {
    setTab(t);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => <GIconButton icon="more-vert" label="More options" color="#FFFFFF" onPress={() => setMenuOpen(true)} />,
    });
  }, [navigation]);

  const onCalendar = tab === "calendar";
  const bottomSpace = (onCalendar ? dockHeight : insets.bottom) + 96;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: bandGradient()[0] }}
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.white} colors={[G.blueText]} />}
      >
        <Page style={{ paddingBottom: bottomSpace + OVERSCROLL }}>
          {/* Band: profile switcher + tabs */}
          <HeaderBand>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 14, paddingTop: 4 }}>
              <ProfileChip label="All" selected={profile === "all"} onPress={() => tapProfile("all")}>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    borderWidth: 2.5,
                    borderColor: profile === "all" ? colors.white : "transparent",
                    padding: 2,
                  }}
                >
                  <View style={{ flex: 1, borderRadius: 26, backgroundColor: "rgba(255,255,255,0.22)", alignItems: "center", justifyContent: "center" }}>
                    <MaterialIcons name="apps" size={22} color={colors.white} />
                  </View>
                </View>
              </ProfileChip>
              {connected.map((a) => (
                <ProfileChip key={a.platform} label={platformLabel(a.platform)} selected={profile === a.platform} onPress={() => tapProfile(a.platform)}>
                  <ProfileAvatar platform={a.platform} size={52} selected={profile === a.platform} onBand />
                </ProfileChip>
              ))}
              <ProfileChip label="Add" selected={false} onPress={() => setProfilesOpen(true)}>
                <View style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderStyle: "dashed", borderColor: "rgba(255,255,255,0.7)", alignItems: "center", justifyContent: "center" }}>
                  <MaterialIcons name="add" size={24} color={colors.white} />
                </View>
              </ProfileChip>
            </ScrollView>

            <Segmented
              onBand
              className="mt-4"
              options={[
                ["calendar", "Calendar"],
                ["media", "Media"],
                ["posts", "Posts"],
              ]}
              value={tab}
              onChange={showTab}
            />
          </HeaderBand>

          <View style={{ paddingHorizontal: 20, paddingTop: 18 }}>
            {tab === "calendar" ? (
              <ContentPlanner
                posts={shown}
                placing={placing}
                onPlacingChange={setPlacing}
                moving={moving}
                focus={focus}
                onCancelMove={() => setMoving(null)}
                onMove={move}
                onCompose={compose}
                onPostPress={setActionFor}
              />
            ) : tab === "media" ? (
              <View style={{ gap: 14 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <View style={{ flex: 1 }}>
                    <GText variant="section">Media library</GText>
                    <GText variant="caption">Everything you can post. Tap an item to schedule or post it.</GText>
                  </View>
                </View>
                <Segmented
                  options={[
                    ["all", "All"],
                    ["photo", "Photos"],
                    ["video", "Videos"],
                    ["unused", "Unused"],
                  ]}
                  value={mediaFilter}
                  onChange={setMediaFilter}
                />
                {filteredLibrary.length || mediaFilter === "all" ? (
                  <MediaGrid library={filteredLibrary} usedIds={usedIds} onPress={setMediaFor} onUpload={upload} />
                ) : (
                  <View style={{ alignItems: "center", paddingVertical: 24, gap: 6 }}>
                    <MaterialIcons name="photo-library" size={32} color={G.textSecondary} />
                    <GText variant="body" color={G.textSecondary}>
                      Nothing here yet.
                    </GText>
                  </View>
                )}
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                <Segmented
                  options={[
                    ["scheduled", "Scheduled"],
                    ["posted", "Published"],
                  ]}
                  value={queue}
                  onChange={setQueue}
                />
                {groups.length === 0 ? (
                  <View style={{ alignItems: "center", paddingVertical: 28, gap: 8 }}>
                    <MaterialIcons name={queue === "scheduled" ? "event-busy" : "insights"} size={34} color={G.textSecondary} />
                    <GText variant="body" color={G.textSecondary} style={{ textAlign: "center" }}>
                      {queue === "scheduled" ? "Nothing scheduled" : "Nothing published"}
                      {profile === "all" ? " yet." : ` to ${platformLabel(profile)} yet.`}
                    </GText>
                    {queue === "scheduled" ? <GButton label="Create post" icon="add" variant="tonal" compact onPress={() => openComposer()} /> : null}
                  </View>
                ) : (
                  groups.map((g) => (
                    <View key={g.offset} style={{ gap: 10 }}>
                      <GText variant="label" color={G.textSecondary} style={{ marginTop: 4 }}>
                        {dayLabel(g.offset)}
                      </GText>
                      {g.items.map((p) => (
                        <Reveal key={p.id}>
                          <SocialPostCard post={p} onPress={() => setActionFor(p)} />
                        </Reveal>
                      ))}
                    </View>
                  ))
                )}
                <GNotice text="What's possible on each platform depends on its API. Only your business can post here, not influencers." />
              </View>
            )}
          </View>
        </Page>
      </ScrollView>

      {/* Docked media library (Calendar tab) */}
      {onCalendar ? (
        <View onLayout={(e) => setDockHeight(e.nativeEvent.layout.height)} style={{ position: "absolute", left: 0, right: 0, bottom: 0 }} pointerEvents="box-none">
          <MediaDock library={library} placing={placing} usedIds={usedIds} onPick={setPlacing} onUpload={upload} />
        </View>
      ) : null}

      {/* Create post */}
      <View style={{ position: "absolute", right: 20, bottom: (onCalendar ? dockHeight : insets.bottom) + 16 }} pointerEvents="box-none">
        <Button className="h-14 px-6 gap-2" style={shadows.card} onPress={() => openComposer()} accessibilityLabel="Create post">
          <MaterialIcons name="add" size={22} color={colors.onPrimary} />
          <Text>Create post</Text>
        </Button>
      </View>

      <SocialComposerSheet
        visible={composer.open}
        accounts={accounts}
        defaultPlatforms={defaults}
        initialPlatforms={composer.platforms ?? (profile !== "all" ? [profile] : undefined)}
        initialCaption={composer.caption}
        initialMedia={composer.media}
        initialSchedule={composer.schedule}
        library={library}
        onConnect={connect}
        onClose={() => setComposer({ open: false })}
        onSubmit={submit}
      />

      {/* One post's menu */}
      <PickerSheet
        visible={!!actionFor}
        onClose={() => setActionFor(null)}
        title={actionFor?.status === "scheduled" ? `Planned · ${actionFor.when}` : `Published · ${actionFor?.when ?? ""}`}
        subtitle={actionFor?.caption}
        options={
          actionFor?.status === "scheduled"
            ? [
                { key: "now", label: "Post now", description: "Publish to every profile it's set for.", icon: "paper-plane-outline" as const },
                { key: "move", label: "Move to another day", description: "Tap a new day on the calendar. Keeps the time.", icon: "calendar-outline" as const },
                { key: "delete", label: "Cancel post", description: "It won't go out.", icon: "trash-outline" as const, destructive: true },
              ]
            : [{ key: "delete", label: "Remove from Sparkr", description: "It stays live on each platform.", icon: "trash-outline" as const, destructive: true }]
        }
        onSelect={(k) => {
          const p = actionFor;
          setActionFor(null);
          if (!p) return;
          if (k === "now") postNow(p);
          else if (k === "move") {
            setPlacing(null);
            setMoving(p);
            showTab("calendar");
          } else setTimeout(() => deletePost(p), 250);
        }}
      />

      {/* One library item's menu */}
      <PickerSheet
        visible={!!mediaFor}
        onClose={() => setMediaFor(null)}
        title={mediaFor?.label || "Media"}
        subtitle={mediaFor && usedIds.has(mediaFor.id) ? "Already in a planned post" : mediaFor?.kind === "video" ? "Video" : "Photo"}
        options={[
          { key: "schedule", label: "Schedule on the calendar", description: "Then tap a day. We'll suggest the best time.", icon: "calendar-outline" as const },
          { key: "post", label: "Create a post with it", description: "Opens the post editor with this media.", icon: "create-outline" as const },
          ...(mediaFor?.id.startsWith("lib_up_") ? [{ key: "remove", label: "Remove from library", icon: "trash-outline" as const, destructive: true }] : []),
        ]}
        onSelect={(k) => {
          const m = mediaFor;
          setMediaFor(null);
          if (!m) return;
          if (k === "schedule") {
            setMoving(null);
            setPlacing(m);
            showTab("calendar");
          } else if (k === "post") setTimeout(() => openComposer({ media: m }), 250);
          else {
            setUploads((list) => list.filter((x) => x.id !== m.id));
            toast.show("Removed from library", "neutral");
          }
        }}
      />

      {/* Profiles: connect or manage each one */}
      <PickerSheet
        visible={profilesOpen}
        onClose={() => setProfilesOpen(false)}
        title="Social profiles"
        subtitle="Connect a profile to post and schedule to it."
        options={accounts.map((a) => ({
          key: a.platform,
          label: platformLabel(a.platform),
          description: a.connected ? `${a.handle ?? "Connected"}${defaults.includes(a.platform) ? " · posts by default" : ""}` : "Not connected · tap to connect",
          icon: platformIconName(a.platform),
          tone: a.connected ? ("primary" as const) : ("neutral" as const),
        }))}
        onSelect={(k) => {
          setProfilesOpen(false);
          const a = accounts.find((x) => x.platform === k);
          if (!a) return;
          setTimeout(() => (a.connected ? setManaging(a.platform) : connect(a.platform)), 250);
        }}
      />

      {/* One profile's menu */}
      <PickerSheet
        visible={!!managing}
        onClose={() => setManaging(null)}
        title={managing ? platformLabel(managing) : ""}
        subtitle={managed?.handle}
        options={[
          { key: "post", label: `New post on ${managing ? platformLabel(managing) : ""}`, description: "Opens the editor with only this profile picked.", icon: "create-outline" as const },
          managing && defaults.includes(managing)
            ? { key: "default", label: "Remove from defaults", description: "New posts won't pick it automatically.", icon: "remove-circle-outline" as const }
            : { key: "default", label: "Post here by default", description: "New posts pick it automatically.", icon: "checkmark-circle-outline" as const },
          { key: "disconnect", label: "Disconnect", description: "Stop Sparkr posting to this profile.", icon: "unlink-outline" as const, destructive: true },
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

      {/* Default profiles */}
      <BottomSheet
        visible={defaultsOpen}
        onClose={() => setDefaultsOpen(false)}
        title="Default profiles"
        subtitle="New posts start with these picked. You can still change them on each post."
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
                toast.success("Default profiles saved", draftDefaults.map(platformLabel).join(", ") || "None — you'll pick per post");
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

      {/* Header overflow */}
      <PickerSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Social media"
        options={[
          { key: "profiles", label: "Social profiles", description: `${connected.length} connected`, icon: "people-outline" },
          { key: "defaults", label: "Default profiles", description: liveDefaults.map(platformLabel).join(", ") || "None", icon: "checkbox-outline" },
          { key: "refresh", label: "Refresh", icon: "refresh-outline" },
        ]}
        onSelect={(k) => {
          setMenuOpen(false);
          if (k === "profiles") setTimeout(() => setProfilesOpen(true), 250);
          else if (k === "defaults") setTimeout(openDefaults, 250);
          else {
            scrollRef.current?.scrollTo({ y: 0, animated: true });
            refresh();
          }
        }}
      />
    </View>
  );
}

/** One avatar in the band's profile switcher, with its name underneath. */
function ProfileChip({ label, selected, onPress, children }: { label: string; selected: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Button
      variant="ghost"
      className="h-auto w-[60px] flex-col gap-1.5 px-0 py-0 rounded-2xl active:bg-transparent active:opacity-80"
      onPress={onPress}
      accessibilityState={{ selected }}
      accessibilityLabel={label === "Add" ? "Add or manage profiles" : `${label}${selected ? ", selected" : ""}`}
    >
      {children}
      <GText variant="caption" numberOfLines={1} color={selected ? colors.white : "rgba(255,255,255,0.75)"} weight={selected ? "medium" : undefined} style={{ fontSize: 11 }}>
        {label}
      </GText>
    </Button>
  );
}
