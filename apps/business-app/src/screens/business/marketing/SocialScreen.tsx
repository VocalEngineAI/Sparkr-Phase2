import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, RefreshControl, ScrollView, View, type ScrollViewInstance } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { mockBusiness, mockSocialAccounts, mockSocialPosts, type ScheduledSocialPost, type SocialAccount, type SocialPlatform } from "@sparkr/shared";
import { Button, EmptyState, GUTTER, HeaderPillButton, platformIconName, platformLabel, Screen, Text } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { G, GIconButton, GText, Reveal } from "../../../components/business/google";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { ContentPlanner, SocialPostCard, type ComposePrefill } from "../../../components/business/marketing/ContentPlanner";
import { byTime, dayLabel, timeOf } from "../../../components/business/marketing/plannerDates";
import { PlatformCheckRow, ProfileAvatar, SocialComposerSheet } from "../../../components/business/marketing/SocialComposerSheet";
import { PickerSheet } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";
import type { LibraryMedia } from "../../../lib/sampleMedia";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Social media management, laid out like Later's app on the flat page:
//  · a profile switcher pinned at the top (All, then each connected profile; tap the selected
//    one again for its options), which filters everything below;
//  · two pinned tabs — Calendar (the visual planner) and Posts (the queue, by day);
//  · "New" in the header (top right, as on every feature screen) opening the post editor
//    (profiles as avatars, media, caption with the AI writer, post now or schedule).
// Business posting only — influencers can't post through this. Accounts and posts
// are screen state on sample data; connecting a profile stands in for its OAuth.

type Tab = "calendar" | "posts";
type Profile = SocialPlatform | "all";
type Composer = { open: boolean; caption?: string; platforms?: SocialPlatform[]; media?: LibraryMedia; schedule?: { offset: number; time?: string } };

const AVATAR = 52;

export default function SocialScreen({ navigation }: MarketingScreenProps<"Social">) {
  const toast = useToast();
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [accounts, setAccounts] = useState<SocialAccount[]>(mockSocialAccounts);
  const [posts, setPosts] = useState<ScheduledSocialPost[]>(mockSocialPosts);
  const [defaults, setDefaults] = useState<SocialPlatform[]>(["instagram", "facebook"]);

  const [tab, setTab] = useState<Tab>("calendar");
  const [profile, setProfile] = useState<Profile>("all");
  const [queue, setQueue] = useState<"scheduled" | "posted">("scheduled");

  const [moving, setMoving] = useState<ScheduledSocialPost | null>(null);
  const [focus, setFocus] = useState<{ offset: number; n: number } | undefined>(undefined);

  const [composer, setComposer] = useState<Composer>({ open: false });
  const [actionFor, setActionFor] = useState<ScheduledSocialPost | null>(null);
  const [managing, setManaging] = useState<SocialPlatform | null>(null);
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [defaultsOpen, setDefaultsOpen] = useState(false);
  const [draftDefaults, setDraftDefaults] = useState<SocialPlatform[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Derived
  const connected = accounts.filter((a) => a.connected);
  const liveDefaults = defaults.filter((p) => connected.some((a) => a.platform === p));
  const shown = useMemo(() => (profile === "all" ? posts : posts.filter((p) => p.platforms.includes(profile))), [posts, profile]);
  const managed = accounts.find((a) => a.platform === managing);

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
    setTimeout(() => {
      setRefreshing(false);
      toast.info("Up to date", "Your queue and performance are current.");
    }, 900);
  }, [toast]);

  const openComposer = (c: Omit<Composer, "open"> = {}) => setComposer({ open: true, ...c });
  const compose = ({ media, offset, time }: ComposePrefill) => openComposer({ media, schedule: offset !== undefined ? { offset, time } : undefined });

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
          toast.info(p.status === "scheduled" ? "Post cancelled" : "Post removed");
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
          toast.info(`${name} disconnected`);
        },
      },
    ]);
  };

  const toggleDefault = (platform: SocialPlatform) => {
    const on = defaults.includes(platform);
    setDefaults((list) => (on ? list.filter((p) => p !== platform) : [...list, platform]));
    toast.info(on ? `${platformLabel(platform)} removed from defaults` : `${platformLabel(platform)} added to defaults`);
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

  // "New" sits top right like every other feature screen, with the overflow menu beside it.
  const openComposerRef = useRef(openComposer);
  openComposerRef.current = openComposer;
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View className="flex-row items-center gap-1">
          <HeaderPillButton label="New" icon="add" onPress={() => openComposerRef.current()} />
          <GIconButton icon="more-vert" label="More options" onPress={() => setMenuOpen(true)} />
        </View>
      ),
    });
  }, [navigation]);

  // The pinned top: the profile switcher, then the Calendar / Posts tabs running edge to edge.
  const header = (
    <View>
      <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 14, paddingTop: 4 }}>
        <ProfileChip label="All" selected={profile === "all"} onPress={() => tapProfile("all")}>
          <View style={{ width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 2.5, borderColor: profile === "all" ? G.blueText : "transparent", padding: 2 }}>
            <View style={{ flex: 1, borderRadius: AVATAR / 2, backgroundColor: G.surface, alignItems: "center", justifyContent: "center" }}>
              <MaterialIcons name="apps" size={22} color={G.text} />
            </View>
          </View>
        </ProfileChip>
        {connected.map((a) => (
          <ProfileChip key={a.platform} label={platformLabel(a.platform)} selected={profile === a.platform} onPress={() => tapProfile(a.platform)}>
            <ProfileAvatar platform={a.platform} size={AVATAR} selected={profile === a.platform} />
          </ProfileChip>
        ))}
        <ProfileChip label="Add" selected={false} onPress={() => setProfilesOpen(true)}>
          <View style={{ width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, borderWidth: 1.5, borderStyle: "dashed", borderColor: G.textSecondary, alignItems: "center", justifyContent: "center" }}>
            <MaterialIcons name="add" size={24} color={G.blueText} />
          </View>
        </ProfileChip>
      </ScrollView>

      <View style={{ marginTop: 12 }}>
        <SlidingTabs
          bleed
          options={[
            ["calendar", "Calendar"],
            ["posts", "Posts"],
          ]}
          value={tab}
          onChange={showTab}
        />
      </View>
    </View>
  );

  return (
    <>
      <Screen
        ref={scrollRef}
        sticky
        bandContent={header}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={G.blueText} colors={[G.blueText]} />}
      >
        {tab === "calendar" ? (
          <ContentPlanner
            posts={shown}
            placing={null}
            onPlacingChange={() => {}}
            moving={moving}
            focus={focus}
            onCancelMove={() => setMoving(null)}
            onMove={move}
            onCompose={compose}
            onPostPress={setActionFor}
          />
        ) : (
          <View style={{ gap: 14 }}>
            <SlidingTabs
              options={[
                ["scheduled", "Scheduled"],
                ["posted", "Published"],
              ]}
              value={queue}
              onChange={setQueue}
            />
            {groups.length === 0 ? (
              <EmptyState
                icon={queue === "scheduled" ? "calendar-outline" : "stats-chart-outline"}
                title={queue === "scheduled" ? "Nothing scheduled" : "Nothing published yet"}
                detail={profile === "all" ? (queue === "scheduled" ? "Plan a post and it waits here until it goes out." : "Published posts and their performance show here.") : `Nothing ${queue === "scheduled" ? "planned for" : "published to"} ${platformLabel(profile)} yet.`}
                action={
                  queue === "scheduled" ? (
                    <Button className="px-5" onPress={() => openComposer()}>
                      <Text>New post</Text>
                    </Button>
                  ) : undefined
                }
              />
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
          </View>
        )}
      </Screen>

      <SocialComposerSheet
        visible={composer.open}
        accounts={accounts}
        defaultPlatforms={defaults}
        initialPlatforms={composer.platforms ?? (profile !== "all" ? [profile] : undefined)}
        initialCaption={composer.caption}
        initialMedia={composer.media}
        initialSchedule={composer.schedule}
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
                { key: "now", label: "Post now", icon: "paper-plane-outline" as const },
                { key: "move", label: "Move to another day", icon: "calendar-outline" as const },
                { key: "delete", label: "Cancel post", icon: "trash-outline" as const, destructive: true },
              ]
            : [{ key: "delete", label: "Remove from Sparkr", icon: "trash-outline" as const, destructive: true }]
        }
        onSelect={(k) => {
          const p = actionFor;
          setActionFor(null);
          if (!p) return;
          if (k === "now") postNow(p);
          else if (k === "move") {
            setMoving(p);
            showTab("calendar");
          } else setTimeout(() => deletePost(p), 250);
        }}
      />

      {/* Profiles: connect or manage each one */}
      <PickerSheet
        visible={profilesOpen}
        onClose={() => setProfilesOpen(false)}
        title="Social profiles"
        options={accounts.map((a) => ({
          key: a.platform,
          label: a.connected ? `${platformLabel(a.platform)} · ${a.handle ?? "connected"}${defaults.includes(a.platform) ? " · default" : ""}` : `${platformLabel(a.platform)} · not connected`,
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
          { key: "post", label: "New post", icon: "create-outline" as const },
          managing && defaults.includes(managing)
            ? { key: "default", label: "Remove from defaults", icon: "remove-circle-outline" as const }
            : { key: "default", label: "Post here by default", icon: "checkmark-circle-outline" as const },
          { key: "disconnect", label: "Disconnect", icon: "unlink-outline" as const, destructive: true },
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
          { key: "profiles", label: `Social profiles · ${connected.length} connected`, icon: "people-outline" },
          { key: "defaults", label: `Default profiles · ${liveDefaults.map(platformLabel).join(", ") || "none"}`, icon: "checkbox-outline" },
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
    </>
  );
}

/** One avatar in the pinned profile switcher, with its name underneath. */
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
      <GText variant="caption" numberOfLines={1} color={selected ? G.text : G.textSecondary} weight={selected ? "medium" : undefined} style={{ fontSize: 11 }}>
        {label}
      </GText>
    </Button>
  );
}
