import React, { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import type { ScheduledSocialPost } from "@sparkr/shared";
import { pickMedia } from "../../../lib/media";
import { MEDIA_LIBRARY, socialPostMedia, type LibraryMedia } from "../../../lib/sampleMedia";
import { G, GButton, GChip, GText, Reveal } from "../google";
import { Button, compact, PlatformRow, platformLabel, Segmented } from "../kit";
import { MediaThumb } from "./MediaThumb";
import {
  byTime,
  DAY,
  DAY_LONG,
  dateAt,
  dayLabel,
  MONTH,
  MONTH_LONG,
  minutesOf,
  offsetOf,
  openBestTimes,
  startOfToday,
  timeOf,
} from "./plannerDates";

// The social content planner, after Later's visual planner:
//  · a media library tray: tap a photo or clip, then tap a day, and the composer opens with
//    that media, that day and the day's best open time already filled in;
//  · Week and Month views that show each day's posts as thumbnails, not dots;
//  · a day agenda where open "best time" slots sit between the posts, one tap to fill;
//  · a Grid view previewing the Instagram feed with planned posts dropped into place;
//  · Move mode (started from a post's menu): tap a new day to reschedule.

export type ComposePrefill = { media?: LibraryMedia; offset?: number; time?: string };
type View3 = "week" | "month" | "grid";

export function ContentPlanner({
  posts,
  moving,
  focus,
  onCancelMove,
  onMove,
  onCompose,
  onPostPress,
}: {
  posts: ScheduledSocialPost[];
  /** A post being rescheduled: the next day tapped is its new day. */
  moving: ScheduledSocialPost | null;
  /** Jump to this day (bump `n` to jump again), e.g. after scheduling. */
  focus?: { offset: number; n: number };
  onCancelMove: () => void;
  onMove: (post: ScheduledSocialPost, offset: number) => void;
  onCompose: (prefill: ComposePrefill) => void;
  onPostPress: (post: ScheduledSocialPost) => void;
}) {
  const [view, setView] = useState<View3>("week");
  const [selected, setSelected] = useState(0);
  const [placing, setPlacing] = useState<LibraryMedia | null>(null);
  const [uploads, setUploads] = useState<LibraryMedia[]>([]);

  useEffect(() => {
    if (!focus) return;
    setSelected(focus.offset);
    if (view === "grid") setView("week");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.n]);

  // Placing media and moving a post are exclusive.
  useEffect(() => {
    if (moving) {
      setPlacing(null);
      if (view === "grid") setView("week");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moving]);

  const library = [...uploads, ...MEDIA_LIBRARY];
  const picking = !!placing || !!moving;
  const postsOn = (offset: number) => posts.filter((p) => p.dayOffset === offset).sort(byTime);

  const tapDay = (offset: number) => {
    setSelected(offset);
    if (moving) {
      if (offset >= 0) onMove(moving, offset);
      return;
    }
    if (placing && offset >= 0) {
      onCompose({ media: placing, offset, time: openBestTimes(offset, posts)[0] });
      setPlacing(null);
    }
  };

  const upload = async () => {
    const picked = await pickMedia({ video: true });
    if (!picked) return;
    const item: LibraryMedia = { id: `lib_up_${Date.now()}`, kind: picked.kind, label: "Upload", uri: picked.uri };
    setUploads((list) => [item, ...list]);
    setPlacing(item);
  };

  // Arrows move the selection a week or a month; the views follow the selected day.
  const shift = (delta: number) => {
    if (view === "week") return setSelected((s) => s + delta * 7);
    const d = dateAt(selected);
    const target = new Date(d.getFullYear(), d.getMonth() + delta, 1);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(d.getDate(), last));
    setSelected(offsetOf(target));
  };

  const selDate = dateAt(selected);
  const scheduledMedia = new Set(posts.filter((p) => p.status === "scheduled").map((p) => p.mediaId));

  return (
    <View>
      {/* Media library */}
      <View style={{ flexDirection: "row", alignItems: "flex-end", marginBottom: 8 }}>
        <View style={{ flex: 1 }}>
          <GText variant="label">Media library</GText>
          <GText variant="caption">Tap a photo or clip, then tap a day to schedule it</GText>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 10, paddingVertical: 4 }}>
        <Button
          variant="ghost"
          className="h-[96px] w-[76px] flex-col gap-1 rounded-2xl p-0 bg-primaryTint active:bg-primaryTint active:opacity-80"
          style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: G.blue }}
          onPress={upload}
          accessibilityLabel="Upload a photo or video"
        >
          <MaterialIcons name="add-photo-alternate" size={24} color={G.blueText} />
          <GText variant="caption" weight="medium" color={G.blueText}>
            Upload
          </GText>
        </Button>
        {library.map((m) => {
          const on = placing?.id === m.id;
          const used = scheduledMedia.has(m.id);
          return (
            <Button
              key={m.id}
              variant="ghost"
              className="h-[96px] w-[76px] p-0 rounded-2xl active:bg-transparent active:opacity-80"
              style={[{ overflow: "hidden", borderWidth: on ? 3 : 0, borderColor: G.blue }, on ? undefined : shadows.card]}
              onPress={() => {
                if (moving) onCancelMove();
                setPlacing(on ? null : m);
              }}
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${m.kind === "video" ? "Clip" : "Photo"}${m.label ? `: ${m.label}` : ""}${used ? ", already scheduled" : ""}. Tap, then tap a day`}
            >
              <MediaThumb media={m} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
              {on ? (
                <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(93,120,227,0.25)", alignItems: "center", justifyContent: "center" }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: G.blue, alignItems: "center", justifyContent: "center" }}>
                    <MaterialIcons name="check" size={18} color={colors.white} />
                  </View>
                </View>
              ) : null}
              {used && !on ? (
                <View style={{ position: "absolute", left: 4, bottom: 4, flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(31,42,72,0.6)", borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 }}>
                  <MaterialIcons name="event" size={10} color={colors.white} />
                  <GText variant="caption" color={colors.white} style={{ fontSize: 10 }}>
                    Planned
                  </GText>
                </View>
              ) : null}
            </Button>
          );
        })}
      </ScrollView>

      {/* Placing / moving banner */}
      {picking ? (
        <Reveal style={{ marginTop: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: G.blueTint, borderRadius: 18, padding: 10 }}>
            <MediaThumb media={placing ?? (moving ? socialPostMedia(moving) : undefined)} still style={{ width: 40, height: 40, borderRadius: 10 }} />
            <View style={{ flex: 1 }}>
              <GText variant="label" color={G.blueText}>
                {moving ? "Tap a new day for this post" : "Now tap a day"}
              </GText>
              <GText variant="caption">{moving ? `Keeps its ${timeOf(moving)} time` : "We'll suggest that day's best time to post"}</GText>
            </View>
            <GButton label="Cancel" variant="text" compact onPress={() => (moving ? onCancelMove() : setPlacing(null))} />
          </View>
        </Reveal>
      ) : null}

      {/* View switch */}
      <View style={{ marginTop: 16 }}>
        <Segmented
          options={[
            ["week", "Week"],
            ["month", "Month"],
            ["grid", "Grid"],
          ]}
          value={view}
          onChange={setView}
        />
      </View>

      {view === "grid" ? (
        <FeedPreview posts={posts} onPostPress={onPostPress} />
      ) : (
        <>
          {/* Period navigation */}
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14, marginBottom: 10 }}>
            <Button variant="ghost" size="icon" className="w-10 h-10" onPress={() => shift(-1)} accessibilityLabel={view === "week" ? "Previous week" : "Previous month"}>
              <MaterialIcons name="chevron-left" size={26} color={G.text} />
            </Button>
            <View style={{ flex: 1, alignItems: "center" }}>
              <GText variant="headline">{view === "week" ? weekTitle(selected) : `${MONTH_LONG[selDate.getMonth()]} ${selDate.getFullYear()}`}</GText>
            </View>
            <Button variant="ghost" size="icon" className="w-10 h-10" onPress={() => shift(1)} accessibilityLabel={view === "week" ? "Next week" : "Next month"}>
              <MaterialIcons name="chevron-right" size={26} color={G.text} />
            </Button>
          </View>

          {view === "week" ? (
            <WeekStrip selected={selected} picking={picking} postsOn={postsOn} onTap={tapDay} />
          ) : (
            <MonthGrid selected={selected} picking={picking} postsOn={postsOn} onTap={tapDay} />
          )}

          {/* Day agenda */}
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 18, marginBottom: 10 }}>
            <View style={{ flex: 1 }}>
              <GText variant="label">{dayLabel(selected) === "Today" || dayLabel(selected) === "Tomorrow" ? `${dayLabel(selected)}, ${MONTH[selDate.getMonth()]} ${selDate.getDate()}` : `${DAY_LONG[selDate.getDay()]}, ${MONTH[selDate.getMonth()]} ${selDate.getDate()}`}</GText>
            </View>
            {selected !== 0 ? <GButton label="Today" icon="today" variant="text" compact onPress={() => setSelected(0)} /> : null}
          </View>
          <DayAgenda offset={selected} posts={posts} placing={placing} moving={!!moving} onCompose={onCompose} onPostPress={onPostPress} onPlaced={() => setPlacing(null)} />
        </>
      )}
    </View>
  );
}

function weekTitle(selected: number) {
  const start = dateAt(selected - dateAt(selected).getDay());
  const end = dateAt(selected - dateAt(selected).getDay() + 6);
  return start.getMonth() === end.getMonth()
    ? `${MONTH[start.getMonth()]} ${start.getDate()} – ${end.getDate()}`
    : `${MONTH[start.getMonth()]} ${start.getDate()} – ${MONTH[end.getMonth()]} ${end.getDate()}`;
}

type DayProps = {
  selected: number;
  picking: boolean;
  postsOn: (offset: number) => ScheduledSocialPost[];
  onTap: (offset: number) => void;
};

/** Sun–Sat around the selected day; each day shows its first post as a thumbnail. */
function WeekStrip({ selected, picking, postsOn, onTap }: DayProps) {
  const start = selected - dateAt(selected).getDay();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {Array.from({ length: 7 }, (_, i) => {
        const offset = start + i;
        const date = dateAt(offset);
        const items = postsOn(offset);
        const on = offset === selected;
        const isToday = offset === 0;
        const blocked = picking && offset < 0;
        return (
          <Button
            key={offset}
            variant="ghost"
            disabled={blocked}
            className={on ? "w-[13.2%] h-[100px] flex-col justify-start gap-1 px-0 pt-2 rounded-2xl bg-primary active:bg-primaryDark" : "w-[13.2%] h-[100px] flex-col justify-start gap-1 px-0 pt-2 rounded-2xl bg-surface active:bg-muted"}
            style={[
              on ? undefined : shadows.card,
              picking && !blocked && !on ? { borderWidth: 1.5, borderStyle: "dashed", borderColor: G.blue } : isToday && !on ? { borderWidth: 1.5, borderColor: G.blue } : undefined,
            ]}
            onPress={() => onTap(offset)}
            accessibilityState={{ selected: on, disabled: blocked }}
            accessibilityLabel={`${dayLabel(offset)}, ${items.length} post${items.length === 1 ? "" : "s"}`}
          >
            <GText variant="caption" color={on ? colors.white : isToday ? G.blueText : G.textSecondary} style={{ fontSize: 11 }}>
              {DAY[date.getDay()]}
            </GText>
            <GText variant="headline" color={on ? colors.white : offset < 0 ? G.textSecondary : G.text}>
              {date.getDate()}
            </GText>
            <DayThumb items={items} size={28} light={on} />
          </Button>
        );
      })}
    </View>
  );
}

/** The month around the selected day, Sunday first; days outside it are faded. */
function MonthGrid({ selected, picking, postsOn, onTap }: DayProps) {
  const sel = dateAt(selected);
  const first = new Date(sel.getFullYear(), sel.getMonth(), 1);
  const days = new Date(sel.getFullYear(), sel.getMonth() + 1, 0).getDate();
  const startOffset = offsetOf(first) - first.getDay();
  const cells = Math.ceil((first.getDay() + days) / 7) * 7;
  const todayMonth = startOfToday();

  return (
    <View>
      <View style={{ flexDirection: "row", marginBottom: 4 }}>
        {DAY.map((d) => (
          <GText key={d} variant="caption" style={{ width: `${100 / 7}%`, textAlign: "center", fontSize: 11 }}>
            {d.charAt(0)}
          </GText>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {Array.from({ length: cells }, (_, i) => {
          const offset = startOffset + i;
          const date = dateAt(offset);
          const inMonth = date.getMonth() === sel.getMonth();
          const items = postsOn(offset);
          const on = offset === selected;
          const isToday = offset === 0 && date.getMonth() === todayMonth.getMonth();
          const blocked = picking && offset < 0;
          return (
            <View key={offset} style={{ width: `${100 / 7}%`, padding: 2 }}>
              <Button
                variant="ghost"
                disabled={blocked}
                className={on ? "h-[62px] flex-col justify-start gap-0.5 px-0 pt-1.5 rounded-xl bg-primaryTint active:bg-primaryTint" : "h-[62px] flex-col justify-start gap-0.5 px-0 pt-1.5 rounded-xl active:bg-muted"}
                style={[{ opacity: inMonth ? 1 : 0.35 }, picking && !blocked && inMonth ? { borderWidth: 1, borderStyle: "dashed", borderColor: G.blue } : undefined]}
                onPress={() => onTap(offset)}
                accessibilityState={{ selected: on, disabled: blocked }}
                accessibilityLabel={`${dayLabel(offset)}, ${items.length} post${items.length === 1 ? "" : "s"}`}
              >
                <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: isToday ? G.blue : "transparent" }}>
                  <GText variant="caption" weight="medium" color={isToday ? colors.white : on ? G.blueText : offset < 0 ? G.textSecondary : G.text}>
                    {date.getDate()}
                  </GText>
                </View>
                <DayThumb items={items} size={24} />
              </Button>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** First post's media as a tiny tile, a "+N" when there are more; empty spacer otherwise. */
function DayThumb({ items, size, light }: { items: ScheduledSocialPost[]; size: number; light?: boolean }) {
  if (!items.length) return <View style={{ height: size }} />;
  const first = items[0];
  return (
    <View style={{ width: size, height: size }}>
      <MediaThumb media={socialPostMedia(first)} still iconSize={12} style={{ width: size, height: size, borderRadius: 7, borderWidth: light ? 1.5 : 0, borderColor: colors.white }} />
      {first.status === "posted" ? (
        <View style={{ position: "absolute", left: -3, bottom: -3, width: 12, height: 12, borderRadius: 6, backgroundColor: G.green, borderWidth: 1.5, borderColor: colors.white }} />
      ) : null}
      {items.length > 1 ? (
        <View style={{ position: "absolute", right: -6, top: -5, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, backgroundColor: G.text, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: colors.white }}>
          <GText variant="caption" color={colors.white} style={{ fontSize: 9, lineHeight: 11 }}>
            +{items.length - 1}
          </GText>
        </View>
      ) : null}
    </View>
  );
}

/** Posts on the day in time order, with the day's open best-time slots slotted in between. */
function DayAgenda({
  offset,
  posts,
  placing,
  moving,
  onCompose,
  onPostPress,
  onPlaced,
}: {
  offset: number;
  posts: ScheduledSocialPost[];
  placing: LibraryMedia | null;
  moving: boolean;
  onCompose: (prefill: ComposePrefill) => void;
  onPostPress: (p: ScheduledSocialPost) => void;
  onPlaced: () => void;
}) {
  const dayPosts = posts.filter((p) => p.dayOffset === offset).sort(byTime);
  const slots = moving ? [] : openBestTimes(offset, posts);
  const rows: ({ kind: "post"; post: ScheduledSocialPost; at: number } | { kind: "slot"; time: string; at: number })[] = [
    ...dayPosts.map((post) => ({ kind: "post" as const, post, at: minutesOf(timeOf(post)) })),
    ...slots.map((time) => ({ kind: "slot" as const, time, at: minutesOf(time) })),
  ].sort((a, b) => a.at - b.at);

  if (!rows.length) {
    return (
      <View style={{ alignItems: "center", paddingVertical: 14, gap: 6 }}>
        <MaterialIcons name={offset < 0 ? "history" : "event-available"} size={30} color={G.textSecondary} />
        <GText variant="body" color={G.textSecondary}>
          {offset < 0 ? "Nothing went out this day." : "Nothing planned for this day yet."}
        </GText>
        {offset >= 0 && !moving ? (
          <GButton
            label="Plan a post"
            icon="add"
            variant="tonal"
            compact
            onPress={() => {
              onCompose({ media: placing ?? undefined, offset });
              onPlaced();
            }}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {rows.map((r) =>
        r.kind === "post" ? (
          <Reveal key={r.post.id}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TimeRail time={timeOf(r.post)} note={r.post.status === "posted" ? "Posted" : "Planned"} tone={r.post.status === "posted" ? G.greenText : G.blueText} />
              <View style={{ flex: 1 }}>
                <SocialPostCard post={r.post} hideWhen onPress={() => onPostPress(r.post)} />
              </View>
            </View>
          </Reveal>
        ) : (
          <View key={`slot-${r.time}`} style={{ flexDirection: "row", gap: 10 }}>
            <TimeRail time={r.time} note="Best time" tone={G.amberText} />
            <Button
              variant="ghost"
              className="flex-1 h-auto flex-row items-center justify-start gap-3 rounded-card px-3.5 py-3 active:bg-primaryTint"
              style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: placing ? G.blue : G.border }}
              onPress={() => {
                onCompose({ media: placing ?? undefined, offset, time: r.time });
                onPlaced();
              }}
              accessibilityLabel={`Best time to post, ${r.time}. Plan a post`}
            >
              {placing ? (
                <MediaThumb media={placing} still style={{ width: 36, height: 36, borderRadius: 9 }} />
              ) : (
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: G.yellowTint, alignItems: "center", justifyContent: "center" }}>
                  <MaterialIcons name="auto-awesome" size={18} color={G.amberText} />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <GText variant="label">{placing ? "Schedule it here" : "Your audience is most active"}</GText>
                <GText variant="caption">{placing ? `${dayLabel(offset)} · ${r.time}` : "Tap to plan a post for this slot"}</GText>
              </View>
              <MaterialIcons name="add-circle" size={24} color={G.blue} />
            </Button>
          </View>
        )
      )}
    </View>
  );
}

function TimeRail({ time, note, tone }: { time: string; note: string; tone: string }) {
  return (
    <View style={{ width: 62, alignItems: "flex-end", paddingTop: 12 }}>
      <GText variant="label" style={{ fontSize: 13 }}>
        {time}
      </GText>
      <GText variant="caption" color={tone} style={{ fontSize: 11 }}>
        {note}
      </GText>
    </View>
  );
}

const GRID_GAP = 2;

/** Later's visual planner: the Instagram feed as it will look, planned posts in place. */
function FeedPreview({ posts, onPostPress }: { posts: ScheduledSocialPost[]; onPostPress: (p: ScheduledSocialPost) => void }) {
  const [width, setWidth] = useState(0);
  const tile = Math.floor((width - GRID_GAP * 2) / 3);
  // Newest first, like a profile: the furthest-out planned post sits top-left.
  const feed = posts.filter((p) => p.platforms.includes("instagram")).sort((a, b) => -byTime(a, b));
  const planned = feed.filter((p) => p.status === "scheduled").length;

  return (
    <View style={{ marginTop: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <MaterialIcons name="grid-on" size={18} color={G.blueText} />
        <GText variant="caption" style={{ flex: 1 }}>
          Your Instagram grid as it will look. {planned ? `${planned} planned post${planned === 1 ? "" : "s"} shown with a clock.` : "Nothing planned yet."}
        </GText>
      </View>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {tile > 0 ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: GRID_GAP, borderRadius: 16, overflow: "hidden" }}>
            {feed.map((p) => {
              const plannedPost = p.status === "scheduled";
              return (
                <Button
                  key={p.id}
                  variant="ghost"
                  className="h-auto p-0 rounded-none active:bg-transparent active:opacity-80"
                  style={{ width: tile, height: tile }}
                  onPress={() => onPostPress(p)}
                  accessibilityLabel={`${plannedPost ? "Planned" : "Posted"} ${p.when}: ${p.caption}`}
                >
                  <MediaThumb media={socialPostMedia(p)} style={{ width: tile, height: tile }} iconSize={24} />
                  {plannedPost ? (
                    <>
                      <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(255,255,255,0.18)" }} />
                      <View style={{ position: "absolute", left: 6, right: 6, bottom: 6, flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "rgba(31,42,72,0.6)", borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3, alignSelf: "flex-start" }}>
                        <MaterialIcons name="schedule" size={11} color={colors.white} />
                        <GText variant="caption" color={colors.white} numberOfLines={1} style={{ fontSize: 10, flexShrink: 1 }}>
                          {p.when.replace(" · ", " ")}
                        </GText>
                      </View>
                    </>
                  ) : null}
                </Button>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** A scheduled or posted item: media, platforms, time, caption, and reach / engagement once posted. */
export function SocialPostCard({ post, onPress, hideWhen }: { post: ScheduledSocialPost; onPress: () => void; hideWhen?: boolean }) {
  const isPosted = post.status === "posted";
  const media = socialPostMedia(post);
  return (
    <Button
      variant="ghost"
      className="h-auto flex-row items-start justify-start gap-3 rounded-card bg-surface p-3 active:bg-surface active:opacity-80"
      style={shadows.card}
      onPress={onPress}
      accessibilityLabel={`${isPosted ? "Posted" : "Scheduled"} ${post.when} to ${post.platforms.map(platformLabel).join(", ")}`}
    >
      {media ? <MediaThumb media={media} style={{ width: 64, height: 80, borderRadius: 12 }} /> : null}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <PlatformRow platforms={post.platforms} size={15} />
          <View style={{ flex: 1 }} />
          {hideWhen ? null : (
            <>
              <MaterialIcons name={isPosted ? "check-circle" : "schedule"} size={14} color={isPosted ? G.greenText : G.textSecondary} />
              <GText variant="caption" style={{ marginLeft: 4 }}>
                {post.when}
              </GText>
            </>
          )}
          <MaterialIcons name="more-vert" size={18} color={G.textSecondary} style={{ marginLeft: 4 }} />
        </View>
        <GText variant="body" style={{ marginTop: 6 }} numberOfLines={3}>
          {post.caption}
        </GText>
        {isPosted ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
            <GChip label={post.reach ? `${compact(post.reach)} reach` : "Reach soon"} icon="visibility" tone="blue" />
            <GChip label={post.engagementPct ? `${post.engagementPct}% eng.` : "Eng. soon"} icon="favorite" tone="green" />
          </View>
        ) : null}
      </View>
    </Button>
  );
}
