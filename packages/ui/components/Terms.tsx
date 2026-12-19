import React from "react";
import { View } from "react-native";
import { Icon } from "./icons";
import { colors } from "../theme";
import { Screen, Section, Text, type IconName } from "./kit";
import { cn } from "../lib/utils";

// The Terms & Conditions page shared by every app (business, influencer, customer): the one place for
// how Sparkr's fees, payments and reviews work, so feature screens carry no policy banners.
// One `Section` per feature with a jump link each; static text, so the terms sit flat on the
// page with a hairline between them.

export type TermsSection = { id: string; title: string; icon: IconName; terms: string[] };

export function TermsPage({ sections, flat }: { sections: TermsSection[]; flat?: boolean }) {
  return (
    <Screen flat={flat} jumpLinks={sections.map((t) => ({ key: t.id, label: t.title, icon: flat ? undefined : t.icon }))}>
      {sections.map((t) => (
        <Section key={t.id} id={t.id} title={t.title}>
          <View>
            {t.terms.map((term, i) => (
              <View key={term} className={cn("flex-row items-start gap-3 py-3", i < t.terms.length - 1 && "border-b border-border")}>
                <Icon name="checkmark-circle" size={18} color={colors.primaryDeep} style={{ marginTop: 1 }} />
                <Text className="text-sm flex-1 leading-5">{term}</Text>
              </View>
            ))}
          </View>
        </Section>
      ))}
    </Screen>
  );
}
