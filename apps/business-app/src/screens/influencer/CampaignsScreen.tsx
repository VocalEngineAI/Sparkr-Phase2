import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Calendar } from "react-native-calendars";
import { Icon } from "../../components/business/icons";
import { colors } from "@sparkr/ui";
import type { CreatorCampaign, CreatorStage } from "@sparkr/shared";
import { Button, Card, Chips, EmptyState, IconTile, ListCard, ListRow, Screen, Section, Text, type IconName, type Tone } from "../../components/business/kit";
import { Input } from "../../components/ui/input";
import { BottomSheet } from "../../components/business/BottomSheet";
import { CampaignCard, CATEGORY, dayLabel, STAGES, todayIso } from "../../components/influencer/common";
import { formatMinutes } from "../../components/business/DateTimeSheets";
import { useInfluencer } from "../../context/InfluencerContext";
import type { CampaignsScreenProps, MyCampaignsView } from "../../navigation/influencerTypes";

// My Campaigns (Feature 22): the pipeline (invited → applied → hired → scheduled → posted →
// completed) filtered by stage — saved campaigns show in every one of those filters too, plus
// their own — and a calendar of booked visits and post deadlines, one tap away. Tapping any
// campaign opens its detail with the next step.

type Entry = { iso: string; kind: "visit" | "due"; c: CreatorCampaign };

const ENTRY: Record<Entry["kind"], { label: string; icon: IconName; tone: Tone }> = {
  visit: { label: "Visit", icon: "location", tone: "primary" },
  due: { label: "Post due", icon: "alarm", tone: "warning" },
};

export default function InfluencerCampaignsScreen({ navigation, route }: CampaignsScreenProps<"CampaignsHub">) {
  const { campaigns, toggleSave } = useInfluencer();
  const [stage, setStage] = useState<"all" | CreatorStage | "saved">(route.params?.view === "saved" ? "saved" : "all");
  const [day, setDay] = useState(todayIso());
  const [calendarOpen, setCalendarOpen] = useState(route.params?.view === "calendar");
  const [query, setQuery] = useState("");

  // Opened again from Home's quick actions while already mounted.
  useEffect(() => {
    const v: MyCampaignsView | undefined = route.params?.view;
    if (v === "saved") setStage("saved");
    else if (v === "calendar") setCalendarOpen(true);
  }, [route.params?.view]);

  const q = query.trim().toLowerCase();
  const matches = (c: CreatorCampaign) => !q || [c.business, c.title, c.category].some((s) => s.toLowerCase().includes(q));

  // Saved campaigns show up in every stage filter they already belong to, plus "All" even
  // before they have a stage (bookmarked in Discover, not applied yet).
  const mine = campaigns.filter((c) => c.stage || c.saved);
  const saved = campaigns.filter((c) => c.saved);
  const order = (c: CreatorCampaign) => (c.stage ? STAGES.findIndex((s) => s.key === c.stage) : STAGES.length);
  const shown = mine
    .filter((c) => (stage === "all" ? true : stage === "saved" ? c.saved : c.stage === stage))
    .filter(matches)
    .sort((a, b) => order(a) - order(b));
  const open = (c: CreatorCampaign) => navigation.navigate("CampaignDetail", { campaignId: c.id });
  const openFromCalendar = (c: CreatorCampaign) => {
    setCalendarOpen(false);
    open(c);
  };

  // Every booked visit marks its day, past or not, so tapping an old date still turns up what
  // happened there. "Coming up" below the calendar only wants the ones still ahead.
  const allVisits: Entry[] = mine
    .filter((c) => c.visit)
    .map((c) => ({ iso: c.visit!.iso, kind: "visit" as const, c }))
    .sort((a, b) => a.iso.localeCompare(b.iso));
  const upcoming = allVisits.filter((e) => e.iso >= todayIso() && e.c.stage !== "completed");
  const dues: Entry[] = mine
    .filter((c) => c.stage === "scheduled" && c.postDueIso)
    .map((c) => ({ iso: c.postDueIso!, kind: "due" as const, c }))
    .sort((a, b) => a.iso.localeCompare(b.iso));
  const allDues: Entry[] = mine
    .filter((c) => c.postDueIso)
    .map((c) => ({ iso: c.postDueIso!, kind: "due" as const, c }));
  const dayEntries = [...allVisits, ...allDues].filter((e) => e.iso === day);
  const marked: Record<string, { marked?: boolean; dotColor?: string; selected?: boolean; selectedColor?: string }> = {};
  for (const e of allVisits) marked[e.iso] = { marked: true, dotColor: colors.primaryDeep };
  marked[day] = { ...marked[day], selected: true, selectedColor: colors.primaryDeep };

  const count = (s: CreatorStage) => mine.filter((c) => c.stage === s).length;

  const stageLabel = stage === "all" ? "campaigns" : stage === "saved" ? "saved campaigns" : STAGES.find((s) => s.key === stage)!.label.toLowerCase();

  return (
    // The page starts under the band: its first block is the filter chips, not a card that
    // should float over the band edge.
    <Screen
      hub
      overlap={false}
      title="My Campaigns"
      subtitle={`${mine.filter((c) => c.stage !== "completed").length} in progress · ${saved.length} saved`}
      headerRight={
        <Button variant="ghost" size="icon" className="rounded-full w-11 h-11 bg-white active:bg-white/90" onPress={() => setCalendarOpen(true)} accessibilityLabel="Calendar">
          <Icon name="calendar-outline" size={20} color={colors.primaryDeep} />
        </Button>
      }
    >
      <Card className="flex-row items-center gap-3 p-3">
        <View className="flex-1">
          <Input value={query} onChangeText={setQuery} placeholder="Search campaigns" className="pl-11 bg-muted border-transparent rounded-full" autoCorrect={false} returnKeyType="search" />
          <View className="absolute left-4 top-0 bottom-0 justify-center" pointerEvents="none">
            <Icon name="search" size={18} color={colors.textMuted} />
          </View>
        </View>
      </Card>

      <Chips
        options={[
          ["all", "All", mine.length] as const,
          [STAGES[0].key, STAGES[0].label, count(STAGES[0].key)] as const,
          ["saved", "Saved", saved.length] as const,
          ...STAGES.slice(1)
            .filter((s) => s.key !== "scheduled")
            .map((s) => [s.key, s.label, count(s.key)] as const),
        ]}
        value={stage}
        onChange={setStage}
      />
      {shown.length ? (
        <View className="gap-3">
          {shown.map((c) => (
            <CampaignCard key={c.id} c={c} showStage={!!c.stage} onPress={() => open(c)} onToggleSave={() => toggleSave(c.id)} />
          ))}
        </View>
      ) : stage === "saved" ? (
        <EmptyState icon="bookmark-outline" title="Nothing saved" detail="Tap the bookmark on any campaign to keep it here for later."
          action={
            <Button onPress={() => navigation.navigate("Discover", { screen: "DiscoverHub" })}>
              <Text>Find campaigns</Text>
            </Button>
          }
        />
      ) : q ? (
        <EmptyState icon="search-outline" title="No campaigns match" detail="Try a different search." />
      ) : (
        <EmptyState icon="megaphone-outline" title={stage === "all" ? "No campaigns yet" : `Nothing ${stageLabel}`} detail="Find campaigns to apply to in Discover."
          action={
            <Button onPress={() => navigation.navigate("Discover", { screen: "DiscoverHub" })}>
              <Text>Find campaigns</Text>
            </Button>
          }
        />
      )}

      <BottomSheet visible={calendarOpen} onClose={() => setCalendarOpen(false)} title="Calendar">
        <Card className="p-2">
          <Calendar
            current={day}
            markedDates={marked}
            enableSwipeMonths
            // Every month gets six week rows, so the card keeps one height while swiping.
            showSixWeeks
            onDayPress={(d) => setDay(d.dateString)}
            renderArrow={(direction) => <Icon name={direction === "left" ? "chevron-back" : "chevron-forward"} size={20} color={colors.primaryDeep} />}
            theme={{
              calendarBackground: colors.surface,
              monthTextColor: colors.text,
              textMonthFontFamily: "DMSans_700Bold",
              textMonthFontSize: 17,
              textSectionTitleColor: colors.textMuted,
              textDayHeaderFontFamily: "DMSans_500Medium",
              dayTextColor: colors.text,
              textDayFontFamily: "DMSans_500Medium",
              todayTextColor: colors.primaryDeep,
              selectedDayBackgroundColor: colors.primaryDeep,
              selectedDayTextColor: colors.onPrimary,
              textDisabledColor: colors.border,
              arrowColor: colors.primaryDeep,
            }}
          />
          <View className="flex-row justify-center items-center gap-1.5 pb-2 pt-1">
            <View className="w-2 h-2 rounded-full bg-primaryDeep" />
            <Text className="text-[11px] text-textMuted">Visit booked</Text>
          </View>
        </Card>

        <Section title={dayLabel(day)}>
          {dayEntries.length ? <EntryList entries={dayEntries} onOpen={openFromCalendar} /> : <Text className="text-sm text-textMuted">Nothing on this day.</Text>}
        </Section>

        <Section title="Coming up" count={upcoming.length}>
          {upcoming.length ? <EntryList entries={upcoming} onOpen={openFromCalendar} withDate /> : <Text className="text-sm text-textMuted">No visits booked.</Text>}
        </Section>

        <Section title="Due for post" count={dues.length}>
          {dues.length ? <EntryList entries={dues} onOpen={openFromCalendar} withDate /> : <Text className="text-sm text-textMuted">No posts due.</Text>}
        </Section>
      </BottomSheet>
    </Screen>
  );
}

function EntryList({ entries, onOpen, withDate }: { entries: Entry[]; onOpen: (c: CreatorCampaign) => void; withDate?: boolean }) {
  return (
    <ListCard>
      {entries.map((e, i) => {
        const k = ENTRY[e.kind];
        const when = e.kind === "visit" ? formatMinutes(e.c.visit!.minutes) : k.label;
        return (
          <ListRow
            key={`${e.kind}-${e.c.id}`}
            tile={<IconTile icon={e.kind === "visit" ? CATEGORY[e.c.category].icon : k.icon} tone={k.tone} size={42} />}
            title={`${e.kind === "visit" ? "Visit " : ""}${e.c.business}`}
            subtitle={`${withDate ? `${dayLabel(e.iso)} · ` : ""}${e.kind === "visit" ? `${when} · ` : `${k.label} · `}${e.c.title}`}
            onPress={() => onOpen(e.c)}
            last={i === entries.length - 1}
          />
        );
      })}
    </ListCard>
  );
}
