import React, { useState } from "react";
import { Alert, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockSocialAccounts, mockSocialPosts, type SocialAccount, type ScheduledSocialPost, type SocialPlatform } from "@sparkr/shared";
import {
  Actions,
  Badge,
  Button,
  Card,
  compact,
  InfoBanner,
  ListCard,
  ListRow,
  PlatformIcon,
  PlatformRow,
  platformLabel,
  Screen,
  Section,
  Segmented,
  Text,
  useHeaderButton,
} from "../../../components/business/kit";
import Field from "../../../components/business/Field";
import { SocialComposerSheet } from "../../../components/business/marketing/SocialComposerSheet";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { cn } from "../../../lib/utils";
import type { MarketingScreenProps } from "../../../navigation/businessTypes";

// Social media management: connected platforms, content calendar & scheduling (write once,
// post to Facebook + Instagram together), AI captions & hashtags, performance tracking.
// Business posting only — influencers can't post through this. Accounts and posts are
// screen state on sample data; connecting a platform stands in for its OAuth flow.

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
  const [selectedDay, setSelectedDay] = useState(0);
  const [tab, setTab] = useState<"scheduled" | "posted">("scheduled");
  const [topic, setTopic] = useState("");
  const [caption, setCaption] = useState("");
  const [composer, setComposer] = useState<{ open: boolean; caption?: string }>({ open: false });
  const [managing, setManaging] = useState<SocialPlatform | null>(null); // connected account with its menu open
  const toast = useToast();

  useHeaderButton(navigation, { label: "Post", icon: "create-outline", onPress: () => setComposer({ open: true }) });

  const days = dayStrip();
  const listed = posts.filter((p) => p.status === tab);
  const dayPosts = posts.filter((p) => p.status === "scheduled" && p.dayOffset === selectedDay);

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
    setManaging(null);
    Alert.alert(`Disconnect ${name}?`, "Scheduled posts to it won't go out until you reconnect.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Disconnect",
        style: "destructive",
        onPress: () => {
          setAccounts((list) => list.map((a) => (a.platform === platform ? { ...a, connected: false, handle: undefined, followers: undefined } : a)));
          toast.show(`${name} disconnected`, "neutral");
        },
      },
    ]);
  };

  const submit = (post: ScheduledSocialPost) => {
    setPosts((list) => [post, ...list]);
    setComposer({ open: false });
    const where = post.platforms.map(platformLabel).join(", ");
    if (post.status === "posted") {
      setTab("posted");
      toast.success(`Posted to ${where}`, "Performance shows here as it comes in.");
    } else {
      setTab("scheduled");
      setSelectedDay(post.dayOffset);
      toast.success(`Scheduled for ${post.when}`, where);
    }
  };

  return (
    <Screen>
      <Section title="Accounts">
        {/* One card, one tile per platform. Connected tiles carry a green check and open the
            manage menu; the rest are faded with a plus and start the connect flow. */}
        <Card className="px-2 py-4">
          <View className="flex-row">
            {accounts.map((a) => {
              const name = platformLabel(a.platform);
              return (
                <Button
                  key={a.platform}
                  variant="ghost"
                  className="flex-1 h-auto flex-col gap-2 px-0 py-1 rounded-xl active:bg-muted"
                  onPress={() => (a.connected ? setManaging(a.platform) : connect(a.platform))}
                  accessibilityLabel={a.connected ? `${name}, connected. Options` : `Connect ${name}`}
                >
                  <View className={cn("w-12 h-12 rounded-full items-center justify-center", a.connected ? "bg-muted" : "border border-dashed border-border")} style={a.connected ? undefined : { opacity: 0.55 }}>
                    <PlatformIcon platform={a.platform} size={22} />
                    <View
                      className={cn("absolute -right-0.5 -bottom-0.5 w-[18px] h-[18px] rounded-full items-center justify-center border-2 border-surface", a.connected ? "bg-green" : "bg-textMuted")}
                    >
                      <Ionicons name={a.connected ? "checkmark" : "add"} size={11} color={colors.white} />
                    </View>
                  </View>
                  <Text className={cn("text-[11px] font-semibold", !a.connected && "text-textMuted")} numberOfLines={1}>
                    {name}
                  </Text>
                </Button>
              );
            })}
          </View>
        </Card>
      </Section>

      <Section title="Content calendar">
        <View className="flex-row justify-between mb-3">
          {days.map((d) => {
            const has = posts.some((p) => p.status === "scheduled" && p.dayOffset === d.offset);
            const selected = d.offset === selectedDay;
            return (
              <Button
                key={d.offset}
                variant={selected ? "default" : "secondary"}
                className="w-[13%] h-16 flex-col gap-0.5 px-0 rounded-xl"
                onPress={() => setSelectedDay(d.offset)}
                accessibilityState={{ selected }}
              >
                <Text className="text-[10px]">{d.label}</Text>
                <Text className="text-base font-bold">{d.date}</Text>
                <View
                  className={cn("w-1.5 h-1.5 rounded-full", has ? (selected ? "bg-white" : "bg-primary") : "bg-transparent")}
                />
              </Button>
            );
          })}
        </View>
        {dayPosts.length === 0 ? (
          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-textMuted">Nothing scheduled for this day.</Text>
            <Button variant="ghost" size="sm" className="h-8 px-2" onPress={() => setComposer({ open: true })}>
              <Ionicons name="add" size={16} color={colors.primary} />
              <Text className="text-primary">Schedule</Text>
            </Button>
          </View>
        ) : (
          <ListCard>
            {dayPosts.map((p, i) => (
              <ListRow
                key={p.id}
                title={p.when}
                subtitle={p.caption}
                right={<PlatformRow platforms={p.platforms} />}
                chevron={false}
                last={i === dayPosts.length - 1}
              />
            ))}
          </ListCard>
        )}
      </Section>

      <Section title="AI captions & hashtags">
        <View>
          <Field label="What's the post about?" hint="e.g. the new winter roll" value={topic} onChangeText={setTopic} returnKeyType="done" />
          <Button className="mt-3" onPress={() => setCaption(fakeCaption(topic))}>
            <Ionicons name="sparkles" size={16} color={colors.onPrimary} />
            <Text>Generate caption</Text>
          </Button>
          {caption ? (
            <View className="bg-primaryTint rounded-2xl p-3.5 mt-3">
              <Text className="text-sm leading-5">{caption}</Text>
              <Actions>
                <Button variant="ghost" size="sm" onPress={() => setCaption(fakeCaption(topic))}>
                  <Text>Try again</Text>
                </Button>
                <Button size="sm" onPress={() => setComposer({ open: true, caption })}>
                  <Text>Use caption</Text>
                </Button>
              </Actions>
            </View>
          ) : null}
        </View>
      </Section>

      <Section title="Posts">
        <Segmented
          options={[
            ["scheduled", "Scheduled"],
            ["posted", "Performance"],
          ]}
          value={tab}
          onChange={setTab}
          className="mb-3"
        />
        <View className="gap-3">
          {listed.length === 0 ? (
            <Text className="text-sm text-textMuted">{tab === "scheduled" ? "Nothing scheduled yet." : "Nothing posted yet."}</Text>
          ) : (
            listed.map((p) => (
              <Card key={p.id}>
                <View className="flex-row items-center justify-between">
                  <PlatformRow platforms={p.platforms as SocialPlatform[]} size={16} />
                  <Text className="text-xs text-textMuted">{p.when}</Text>
                </View>
                <Text className="text-sm mt-2">{p.caption}</Text>
                {p.status === "posted" ? (
                  <View className="flex-row gap-2 mt-3">
                    <Badge label={p.reach ? `${compact(p.reach)} reach` : "Reach soon"} icon="eye-outline" />
                    <Badge label={p.engagementPct ? `${p.engagementPct}% engagement` : "Engagement soon"} icon="heart-outline" tone="success" />
                  </View>
                ) : null}
              </Card>
            ))
          )}
        </View>
      </Section>

      <InfoBanner text="What's possible on each platform depends on its API. Only your business can post here, not influencers." />

      <SocialComposerSheet
        visible={composer.open}
        accounts={accounts}
        initialCaption={composer.caption}
        onClose={() => setComposer({ open: false })}
        onSubmit={submit}
      />

      <PickerSheet
        visible={!!managing}
        onClose={() => setManaging(null)}
        title={managing ? platformLabel(managing) : ""}
        subtitle={accounts.find((a) => a.platform === managing)?.handle}
        options={[
          { key: "post", label: "New post", description: "Write once, post or schedule here.", icon: "create-outline" as const },
          { key: "disconnect", label: "Disconnect", description: "Stop Sparkr posting to this account.", icon: "unlink-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          if (k === "disconnect" && managing) disconnect(managing);
          else {
            setManaging(null);
            setTimeout(() => setComposer({ open: true }), 250);
          }
        }}
      />
    </Screen>
  );
}
