import React, { useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Badge, Card, Dots, EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { whenLabel } from "../../components/EventCards";
import { MoneyLines } from "../../components/PaySheet";
import { QrBlock } from "../../components/QrBlock";
import { ReceiptPrinter } from "../../components/ReceiptPrinter";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { openDirections } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// One purchase's tickets (docs/07): a single-use QR per ticket, swiped through when there's
// more than one, the event, and the receipt (quantity, price paid, code used). Staff scan the QR
// at the door in the business app, which marks it used.

export default function TicketScreen() {
  const nav = useAppNavigation();
  const { ticketId, fresh } = useParams<"Ticket">();
  const { tickets, eventOf, placeOf } = useCustomer();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  // Right after buying, the receipt prints over the page once; closing it shows the ticket.
  const [printing, setPrinting] = useState(!!fresh);
  const t = tickets.find((x) => x.id === ticketId);
  if (!t) return <EmptyState icon="ticket-outline" title="Ticket not found" />;
  const e = eventOf(t.eventId);
  const used = t.status === "used" || (!!e && daysUntil(e.date) < 0);
  const pageW = width - 40;
  const subtotal = t.paid + (t.discount ?? 0);

  return (
    <>
      <ReceiptPrinter visible={printing} onDone={() => setPrinting(false)} ticket={t} event={e} />
      <Screen
        overlap={false}
        hero={
          <View>
            <ScrollView
              horizontal
              pagingEnabled
              overScrollMode="never"
              alwaysBounceHorizontal={false}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(ev) => setPage(Math.round(ev.nativeEvent.contentOffset.x / pageW))}
              style={{ width: pageW }}
            >
              {t.codes.map((code, i) => (
                <View key={code} style={{ width: pageW }}>
                  <QrBlock
                    value={code}
                    label={t.codes.length > 1 ? `Ticket ${i + 1} of ${t.codes.length}` : "Your ticket"}
                    caption={used ? "Used" : "Show this at the door"}
                    used={used}
                  />
                </View>
              ))}
            </ScrollView>
            {t.codes.length > 1 ? (
              <View className="mt-3">
                <Dots count={t.codes.length} index={page} />
              </View>
            ) : null}
          </View>
        }
      >
        {e ? (
          <Section title="Event">
            <Card>
              <View className="flex-row items-start justify-between">
                <Text className={cn("text-lg font-extrabold flex-1 mr-2", used && "text-textMuted")}>{e.title}</Text>
                <Badge label={used ? "Used" : "Valid"} tone={used ? "neutral" : "success"} />
              </View>
              <Text className="text-[13px] text-textMuted mt-1">{whenLabel(e)}</Text>
              <Text className="text-[13px] text-textMuted">{e.venue}</Text>
            </Card>
            <View className="mt-3">
              <ListRow icon="navigate-outline" title="Directions" subtitle={e.address} onPress={() => void openDirections(placeOf(e.placeId))} />
              <ListRow icon="information-circle-outline" title="Event details" onPress={() => nav.navigate("Event", { eventId: e.id })} last />
            </View>
          </Section>
        ) : null}

        <Section title="Receipt">
          <MoneyLines
            lines={[
              { label: `${t.qty} × ${money(subtotal / t.qty, true)}`, value: subtotal },
              ...(t.discount ? [{ label: `Code ${t.promoCode}`, value: t.discount, discount: true }] : []),
            ]}
            total={t.paid}
            totalLabel="Paid"
          />
          <View className="mt-4">
            {[["Bought", t.bought], ...(t.promoCode && !t.discount ? [["Code", t.promoCode]] : []), ["Order", t.id.toUpperCase()]].map(([k, v], i, a) => (
              <View key={k} className={cn("flex-row justify-between py-2.5", i < a.length - 1 && "border-b border-border")}>
                <Text className="text-sm text-textMuted">{k}</Text>
                <Text className="text-sm font-semibold">{v}</Text>
              </View>
            ))}
          </View>
          <View className="flex-row items-center gap-2 mt-4">
            <Icon name="mail-outline" size={16} color={colors.textMuted} />
            <Text className="text-xs text-textMuted flex-1">A copy was emailed to {t.email}</Text>
          </View>
        </Section>
      </Screen>
    </>
  );
}
