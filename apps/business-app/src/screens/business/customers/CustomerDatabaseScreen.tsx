import React, { useMemo, useState } from "react";
import { View } from "react-native";
import type { Customer } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Avatar, Button, EmptyState, money, Screen, StatGrid, Text } from "@sparkr/ui/components/kit";
import { CoinPill } from "@sparkr/ui/components/Coin";
import { Input } from "@sparkr/ui/components/ui/input";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";
import { Icon } from "@sparkr/ui/components/icons";

// Feature 10: every member in one list — joiners appear automatically, no manual entry. The
// search pill leads (the customer Discover pill's shape, typed into here), then the coins the
// members hold as two stat tiles, then the members as flat rows with a hairline between them,
// each with their coin balance; tap one for their page (visits and coin history live there).
// Messaging members is done by segment (Marketing → SMS), not from here.

export default function CustomerDatabaseScreen({ navigation }: CustomersScreenProps<"CustomerDatabase">) {
  const { customers, memberCount, coinsOutstanding } = useCustomers();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => !q || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q));
  }, [customers, query]);

  const topHolder = customers.reduce((best, c) => (c.coins > best.coins ? c : best), customers[0]);
  const searching = !!query.trim();

  return (
    <Screen>
      <View>
        {/* The search pill: the one place the plain ui Input is used. */}
        <Input value={query} onChangeText={setQuery} placeholder="Search name, email or phone" className="rounded-full bg-muted border-0 pl-11" autoCorrect={false} returnKeyType="search" />
        <View className="absolute left-4 top-0 bottom-0 justify-center" pointerEvents="none">
          <Icon name="search" size={18} color={colors.text} />
        </View>
      </View>

      {searching ? null : (
        <StatGrid
          items={[
            { label: "Coins held by members", value: coinsOutstanding.toLocaleString("en-US"), hint: `Worth ${money(coinsOutstanding)}` },
            { label: "Top holder", value: topHolder ? String(topHolder.coins) : "–", hint: topHolder?.name },
          ]}
        />
      )}

      <View>
        <Text className="text-xs text-textMuted mb-1">
          {searching ? `${results.length} of ${memberCount.toLocaleString("en-US")} members` : `${memberCount.toLocaleString("en-US")} members`}
        </Text>
        {results.length === 0 ? (
          <EmptyState icon="search-outline" title="No members found" />
        ) : (
          results.map((c, i) => <MemberRow key={c.id} c={c} last={i === results.length - 1} onPress={() => navigation.navigate("CustomerDetail", { customerId: c.id })} />)
        )}
      </View>
    </Screen>
  );
}

/** One member as a flat tappable row: avatar, name, when they joined, their coins. */
function MemberRow({ c, last, onPress }: { c: Customer; last?: boolean; onPress: () => void }) {
  return (
    <Button
      variant="ghost"
      className={cn("h-auto w-full flex-row items-center justify-start gap-0 px-0 py-3 rounded-none active:bg-muted", !last && "border-b border-border")}
      onPress={onPress}
      accessibilityLabel={`${c.name}, ${c.coins} coins`}
    >
      <Avatar name={c.name} size={42} />
      <View className="flex-1 ml-3">
        <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
          {c.name}
        </Text>
        <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
          Member since {c.joined}
          {c.lastVisit && c.lastVisit !== "—" ? ` · last visit ${c.lastVisit}` : ""}
        </Text>
      </View>
      <CoinPill coins={c.coins} />
      <Icon name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
    </Button>
  );
}
