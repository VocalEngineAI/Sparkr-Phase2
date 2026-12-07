import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii } from "@sparkr/ui";
import { mockFaqs, mockGuideArticles, type GuideArticle } from "@sparkr/shared";
import { Button, ListCard, ListRow, notYet, OptionCard, Screen, Section, Text } from "../../../components/business/kit";
import { DisputeSheet, GuideArticleSheet, ReportProblemSheet } from "../../../components/business/more/HelpSheets";

// Business user guide (slide 27), FAQs, disputes (slide 43: either side can raise one if
// terms weren't met), a problem report, and contact. The articles live in @sparkr/shared;
// the sheets in components/business/more/HelpSheets.

const GUIDE_ICONS = ["megaphone-outline", "ribbon-outline", "cash-outline", "calendar-outline", "ticket-outline"] as const;

export default function HelpScreen() {
  const [open, setOpen] = useState<string | null>(null);
  const [article, setArticle] = useState<GuideArticle | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [problemOpen, setProblemOpen] = useState(false);

  return (
    <Screen jumpLinks={[{ key: "guide", label: "Guide", icon: "book-outline" }, { key: "faqs", label: "FAQs", icon: "help-circle-outline" }, { key: "problem", label: "Report a problem", icon: "bug-outline" }, { key: "contact", label: "Contact", icon: "chatbubbles-outline" }]}>
      <Section id="guide" title="Business user guide">
        <ListCard>
          {mockGuideArticles.map((a, i) => (
            <ListRow
              key={a.id}
              icon={GUIDE_ICONS[i % GUIDE_ICONS.length]}
              title={a.title}
              titleLines={2}
              onPress={() => setArticle(a)}
              last={i === mockGuideArticles.length - 1}
            />
          ))}
        </ListCard>
      </Section>

      <Section id="faqs" title="FAQs">
        <View className="gap-3">
          {mockFaqs.map((f) => {
            const expanded = open === f.id;
            return (
              // Tile radius, not the full card radius: the big corners ate into the question text.
              <OptionCard
                key={f.id}
                column
                selected={expanded}
                style={{ borderRadius: radii.tile }}
                onPress={() => setOpen(expanded ? null : f.id)}
                accessibilityState={{ expanded }}
              >
                <View className="flex-row items-center">
                  <Text className="text-[15px] font-semibold flex-1 mr-3">{f.question}</Text>
                  <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color={colors.textMuted} />
                </View>
                {expanded ? <Text className="text-sm text-textMuted leading-5 mt-2">{f.answer}</Text> : null}
              </OptionCard>
            );
          })}
        </View>
      </Section>

      <Section id="problem" title="Something went wrong?">
        <ListCard>
          <ListRow
            icon="alert-circle-outline"
            title="Raise a dispute"
            subtitle="If an influencer didn't meet the campaign terms"
            onPress={() => setDisputeOpen(true)}
          />
          <ListRow icon="bug-outline" title="Report a problem" subtitle="Something broken or not behaving" onPress={() => setProblemOpen(true)} last />
        </ListCard>
      </Section>

      <Section id="contact" title="Contact Sparkr">
        <View className="flex-row gap-3">
          {/* Support address isn't decided yet, so this stays a placeholder. */}
          <Button variant="outline" className="flex-1" onPress={() => notYet("Email support")}>
            <Ionicons name="mail-outline" size={16} color={colors.text} />
            <Text>Email</Text>
          </Button>
          <Button className="flex-1" onPress={() => notYet("Live chat")}>
            <Ionicons name="chatbubbles-outline" size={16} color={colors.onPrimary} />
            <Text>Chat</Text>
          </Button>
        </View>
      </Section>

      <GuideArticleSheet article={article} onClose={() => setArticle(null)} />
      <DisputeSheet visible={disputeOpen} onClose={() => setDisputeOpen(false)} />
      <ReportProblemSheet visible={problemOpen} onClose={() => setProblemOpen(false)} />
    </Screen>
  );
}
