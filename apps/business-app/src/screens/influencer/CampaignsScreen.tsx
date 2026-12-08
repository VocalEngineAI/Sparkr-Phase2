import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Calendar } from "react-native-calendars";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { CreatorCampaign, CreatorStage } from "@sparkr/shared";
import { Card, Chips, EmptyState, IconTile, ListCard, ListRow, Screen, Section, Segmented, Text, type IconName, type Tone } from "../../components/business/kit";
import { CampaignCard, CATEGORY, dayLabel, STAGES, todayIso } from "../../components/influencer/common";
import { formatMinutes } from "../../components/business/DateTimeSheets";
import { useInfluencer } from "../../context/InfluencerContext";
import type { CampaignsScreenProps, MyCampaignsView } from "../../navigation/influencerTypes";

// My Campaigns (Feature 22): the pipeline (invited → applied → hired → scheduled → posted →
// completed) filtered by stage, a calendar of booked visits and post deadlines, and campaigns
// saved for later. Tapping any campaign opens its detail with the next step.

type Entry = { iso: string; kind: "visit" | "due" | "ends"; c: CreatorCampaign };

const ENTRY: Record<Entry["kind"], { label: string; icon: IconName; tone: Tone; color: string }> = {
  visit: { label: "Visit", icon: "location", tone: "primary", color: colors.primaryDeep },
  due: { label: "Post due", icon: "alarm", tone: "warning", color: colors.coral },
  ends: { label: "Saved campaign ends", icon: "bookmark", tone: "accent", color: colors.peach },
};

export default function InfluencerCampaignsScreen({ navigation, route }: CampaignsScreenProps<"CampaignsHub">) {
  const { campaigns, toggleSave } = useInfluencer();
  const [view, setView] = useState<MyCampaignsView>(route.params?.view ?? "pipeline");
  const [stage, setStage] = useState<"all" | CreatorStage>("all");
  const [day, setDay] = useState(todayIso());

  // Opened again from Home's quick actions while already mounted.
  useEffect(() => {
    if (route.params?.view) setView(route.params.view);
  }, [route.params?.view]);

  const mine = campaigns.filter((c) => c.stage);
  const order = (c: CreatorCampaign) => STAGES.findIndex((s) => s.key === c.stage);
  const shown = mine.filter((c) => stage === "all" || c.stage === stage).sort((a, b) => order(a) - order(b));
  const saved = campaigns.filter((c) => c.saved);
  const open = (c: CreatorCampaign) => navigation.navigate("CampaignDetail", { campaignId: c.id });

  // Calendar entries: booked visits, post deadlines and when saved campaigns close.
  const entries: Entry[] = [
    ...mine.filter((c) => c.visit && c.stage !== "completed").map((c) => ({ iso: c.visit!.iso, kind: "visit" as const, c })),
    ...mine.filter((c) => c.postDueIso && (c.stage === "scheduled" || c.stage === "hired")).map((c) => ({ iso: c.postDueIso!, kind: "due" as const, c })),
    ...saved.filter((c) => !c.stage).map((c) => ({ iso: c.endsIso, kind: "ends" as const, c })),
  ].sort((a, b) => a.iso.localeCompare(b.iso));
  const marked: Record<string, { dots: { key: string; color: string }[]; selected?: boolean; selectedColor?: string }> = {};
  for (const e of entries) {
    marked[e.iso] ??= { dots: [] };
    if (!marked[e.iso].dots.some((d) => d.key === e.kind)) marked[e.iso].dots.push({ key: e.kind, color: ENTRY[e.kind].color });
  }
  marked[day] = { ...(marked[day] ?? { dots: [] }), selected: true, selectedColor: colors.primaryDeep };
  const onDay = entries.filter((e) => e.iso === day);
  const upcoming = entries.filter((e) => e.iso >= todayIso());

  const count = (s: CreatorStage) => mine.filter((c) => c.stage === s).length;

  return (
    <Screen
      hub
      title="My Campaigns"
      subtitle={`${mine.filter((c) => c.stage !== "completed").length} in progress · ${saved.length} saved`}
      bandContent={
        <Segmented
          onBand
          className="mt-4"
          options={[
            ["pipeline", "Pipeline"],
            ["calendar", "Calendar"],
            ["saved", `Saved (${saved.length})`],
          ]}
          value={view}
          onChange={setView}
        />
      }
    >
      {view === "pipeline" ? (
        <>
          <Chips
            options={[["all", `All ${mine.length}`] as const, ...STAGES.map((s) => [s.key, `${s.label} ${count(s.key)}`] as const)]}
            value={stage}
            onChange={setStage}
          />
          {shown.length ? (
            <View className="gap-3">
              {shown.map((c) => (
                <CampaignCard key={c.id} c={c} showStage onPress={() => open(c)} />
              ))}
            </View>
          ) : (
            <EmptyState icon="megaphone-outline" title={stage === "all" ? "No campaigns yet" : `Nothing ${STAGES.find((s) => s.key === stage)!.label.toLowerCase()}`} detail="Find campaigns to apply to in Discover." />
          )}
        </>
      ) : view === "calendar" ? (
        <>
          <Card className="p-2">
            <Calendar
              current={day}
              markingType="multi-dot"
              markedDates={marked}
              enableSwipeMonths
              onDayPress={(d) => setDay(d.dateString)}
              renderArrow={(direction) => <Ionicons name={direction === "left" ? "chevron-back" : "chevron-forward"} size={20} color={colors.primaryDeep} />}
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
            <View className="flex-row justify-center gap-4 pb-2 pt-1">
              {(Object.keys(ENTRY) as Entry["kind"][]).map((k) => (
                <View key={k} className="flex-row items-center gap-1.5">
                  <View className="w-2 h-2 rounded-full" style={{ backgroundColor: ENTRY[k].color }} />
                  <Text className="text-[11px] text-textMuted">{k === "ends" ? "Saved ends" : ENTRY[k].label}</Text>
                </View>
              ))}
            </View>
          </Card>

          <Section title={dayLabel(day)}>
            {onDay.length ? <EntryList entries={onDay} onOpen={open} /> : <Text className="text-sm text-textMuted">Nothing on this day.</Text>}
          </Section>

          <Section title="Coming up" count={upcoming.length}>
            {upcoming.length ? <EntryList entries={upcoming} onOpen={open} withDate /> : <Text className="text-sm text-textMuted">No visits or deadlines ahead.</Text>}
          </Section>
        </>
      ) : saved.length ? (
        <View className="gap-3">
          {saved.map((c) => (
            <CampaignCard key={c.id} c={c} showStage={!!c.stage} onPress={() => open(c)} onToggleSave={() => toggleSave(c.id)} />
          ))}
        </View>
      ) : (
        <EmptyState icon="bookmark-outline" title="Nothing saved" detail="Tap the bookmark on any campaign to keep it here for later." />
      )}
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
