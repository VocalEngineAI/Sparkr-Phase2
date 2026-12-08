import React, { useState } from "react";
import { Alert, View } from "react-native";
import type { InfluencerPlatform } from "@sparkr/shared";
import { Badge, InfoBanner, ListCard, ListRow, PlatformIcon, platformLabel, Screen, Section, Text, type Tone } from "../../components/business/kit";
import { PickerSheet } from "../../components/business/Picker";
import { useToast } from "../../components/business/Toast";
import { AccountSheet } from "../../components/influencer/AccountSheet";
import { compactFollowers } from "../../components/influencer/common";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Linked accounts (Feature 20): at least one of Instagram, TikTok, YouTube or RedNote, with
// self-reported follower counts. Sparkr verifies each platform; campaigns only show for
// verified ones. Businesses verify follower counts themselves.

const STATUS: Record<"verified" | "pending" | "not_linked", { label: string; tone: Tone }> = {
  verified: { label: "Verified", tone: "success" },
  pending: { label: "In review", tone: "accent" },
  not_linked: { label: "Not linked", tone: "neutral" },
};

export default function LinkedAccountsScreen(_: InfluencerMoreScreenProps<"LinkedAccounts">) {
  const toast = useToast();
  const { profile, updateAccount } = useInfluencer();
  const [editing, setEditing] = useState<InfluencerPlatform | null>(null);
  const linkedCount = profile.accounts.filter((a) => a.status !== "not_linked").length;
  const account = profile.accounts.find((a) => a.platform === editing);

  const [menuFor, setMenuFor] = useState<InfluencerPlatform | null>(null);
  const menuAccount = profile.accounts.find((a) => a.platform === menuFor);

  const manage = (p: InfluencerPlatform) => {
    const a = profile.accounts.find((x) => x.platform === p)!;
    if (a.status === "not_linked") setEditing(p);
    else setMenuFor(p);
  };

  const unlink = (p: InfluencerPlatform) => {
    if (linkedCount <= 1) {
      toast.error("Keep at least one account", "Link another platform before removing this one.");
      return;
    }
    Alert.alert(`Unlink ${platformLabel(p)}?`, "Campaigns on it stop showing for you until you link it again.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Unlink",
        style: "destructive",
        onPress: () => {
          updateAccount(p, { status: "not_linked", handle: undefined, followers: undefined });
          toast.show(`${platformLabel(p)} unlinked`, "neutral");
        },
      },
    ]);
  };

  return (
    <Screen>
      <InfoBanner icon="shield-checkmark-outline" text="Campaigns only show for platforms Sparkr has verified for you. Follower counts are yours to report; businesses check them before hiring." />

      <Section title="Platforms" subtitle={`${linkedCount} of 4 linked`}>
        <ListCard>
          {profile.accounts.map((a, i) => {
            const s = STATUS[a.status];
            return (
              <ListRow
                key={a.platform}
                tile={
                  <View className="w-[42px] h-[42px] rounded-2xl bg-muted items-center justify-center">
                    <PlatformIcon platform={a.platform} size={21} />
                  </View>
                }
                title={platformLabel(a.platform)}
                subtitle={a.status === "not_linked" ? "Tap to link" : `${a.handle} · ${compactFollowers(a.followers ?? 0)} followers`}
                right={<Badge label={s.label} tone={s.tone} />}
                onPress={() => manage(a.platform)}
                last={i === profile.accounts.length - 1}
              />
            );
          })}
        </ListCard>
      </Section>

      <Text className="text-xs text-textMuted leading-4">
        Follower counts aren't fetched from the platforms. Keep them current so businesses see the right reach.
      </Text>

      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor ? platformLabel(menuFor) : ""}
        subtitle={menuAccount ? `${menuAccount.handle} · ${compactFollowers(menuAccount.followers ?? 0)} followers` : undefined}
        options={[
          { key: "edit", label: "Edit handle or followers", description: "Update what businesses see.", icon: "create-outline" as const },
          { key: "unlink", label: "Unlink", description: "Stop seeing campaigns on this platform.", icon: "unlink-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = menuFor;
          setMenuFor(null);
          if (!p) return;
          setTimeout(() => (k === "edit" ? setEditing(p) : unlink(p)), 250);
        }}
      />

      <AccountSheet
        platform={editing}
        account={account}
        visible={!!editing}
        onClose={() => setEditing(null)}
        onSave={(handle, followers) => {
          const wasLinked = account && account.status !== "not_linked";
          if (editing) updateAccount(editing, { handle, followers, status: wasLinked ? account!.status : "pending" });
          toast.success(wasLinked ? "Account updated" : `${editing ? platformLabel(editing) : ""} linked`, wasLinked ? undefined : "Sparkr will verify it, usually within a day.");
          setEditing(null);
        }}
      />
    </Screen>
  );
}
