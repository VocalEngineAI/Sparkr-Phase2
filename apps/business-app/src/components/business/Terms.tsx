import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { Screen, Section, Text, type IconName } from "./kit";
import { cn } from "../../lib/utils";

// The Terms & Conditions page shared by the business and influencer sides: the one place for
// how Sparkr's fees, payments and reviews work, so feature screens carry no policy banners.
// One `Section` per feature with a jump link each; static text, so the terms sit flat on the
// page with a hairline between them.

export type TermsSection = { id: string; title: string; icon: IconName; terms: string[] };

export function TermsPage({ sections }: { sections: TermsSection[] }) {
  return (
    <Screen jumpLinks={sections.map((t) => ({ key: t.id, label: t.title, icon: t.icon }))}>
      {sections.map((t) => (
        <Section key={t.id} id={t.id} title={t.title}>
          <View>
            {t.terms.map((term, i) => (
              <View key={term} className={cn("flex-row items-start gap-3 py-3", i < t.terms.length - 1 && "border-b border-border")}>
                <Ionicons name="checkmark-circle" size={18} color={colors.primaryDeep} style={{ marginTop: 1 }} />
                <Text className="text-sm flex-1 leading-5">{term}</Text>
              </View>
            ))}
          </View>
        </Section>
      ))}
    </Screen>
  );
}
