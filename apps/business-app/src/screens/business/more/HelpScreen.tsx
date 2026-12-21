import React, { useState } from "react";
import { View } from "react-native";
import { colors, radii } from "@sparkr/ui";
import { mockFaqs, mockGuideArticles, type GuideArticle } from "@sparkr/shared";
import { Icon, ListRow, notYet, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { DisputeSheet, GuideArticleSheet, ReportProblemSheet } from "../../../components/business/more/HelpSheets";

// Business user guide (slide 27), FAQs, disputes (slide 43: either side can raise one if
// terms weren't met), a problem report, and contact. The articles live in @sparkr/shared;
// the sheets in components/business/more/HelpSheets. Laid out like the customer app's Help:
// plain rows, FAQ cards that expand in place, and the ways to reach Sparkr as rows.

export default function HelpScreen() {
  const [open, setOpen] = useState<string | null>(null);
  const [article, setArticle] = useState<GuideArticle | null>(null);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [problemOpen, setProblemOpen] = useState(false);

  return (
    <Screen
      jumpLinks={[
        { key: "guide", label: "Guide" },
        { key: "faqs", label: "FAQs" },
        { key: "problem", label: "Report a problem" },
        { key: "contact", label: "Contact" },
      ]}
    >
      {/* Article titles carry themselves; no glyph per row. */}
      <Section id="guide" title="Business user guide">
        {mockGuideArticles.map((a, i) => (
          <ListRow key={a.id} title={a.title} titleLines={2} onPress={() => setArticle(a)} last={i === mockGuideArticles.length - 1} />
        ))}
      </Section>

      <Section id="faqs" title="FAQs">
        <View className="gap-3">
          {mockFaqs.map((f) => {
            const expanded = open === f.id;
            return (
              // Tile radius, not the full card radius: the big corners ate into the question text.
              <OptionCard key={f.id} column selected={expanded} style={{ borderRadius: radii.tile }} onPress={() => setOpen(expanded ? null : f.id)} accessibilityState={{ expanded }}>
                <View className="flex-row items-center">
                  <Text className="text-[15px] font-semibold flex-1 mr-3">{f.question}</Text>
                  <Icon name={expanded ? "chevron-up" : "chevron-down"} size={18} color={colors.textMuted} />
                </View>
                {expanded ? <Text className="text-sm text-text font-normal leading-5 mt-2">{f.answer}</Text> : null}
              </OptionCard>
            );
          })}
        </View>
      </Section>

      <Section id="problem" title="Something went wrong?">
        <ListRow icon="alert-circle-outline" title="Raise a dispute" onPress={() => setDisputeOpen(true)} />
        <ListRow icon="bug-outline" title="Report a problem" onPress={() => setProblemOpen(true)} last />
      </Section>

      {/* Support channels aren't decided yet, so both stay placeholders. */}
      <Section id="contact" title="Contact Sparkr">
        <ListRow icon="mail-outline" title="Email support" onPress={() => notYet("Email support")} />
        <ListRow icon="chatbubbles-outline" title="Live chat" onPress={() => notYet("Live chat")} last />
      </Section>

      <GuideArticleSheet article={article} onClose={() => setArticle(null)} />
      <DisputeSheet visible={disputeOpen} onClose={() => setDisputeOpen(false)} />
      <ReportProblemSheet visible={problemOpen} onClose={() => setProblemOpen(false)} />
    </Screen>
  );
}
