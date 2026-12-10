import React, { useState } from "react";
import { Alert, Image, ScrollView, Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, type PromoCode } from "@sparkr/shared";
import {
  Actions,
  Avatar,
  Badge,
  Button,
  EmptyState,
  IconCircle,
  InfoBanner,
  LinkButton,
  money,
  OptionCard,
  ProgressBar,
  Screen,
  Section,
  StatGrid,
  SwitchRow,
  Text,
  useHeaderButton,
  type JumpLink,
} from "../../../components/business/kit";
import { PickerSheet } from "../../../components/business/Picker";
import { formatDate } from "../../../components/business/DateTimeSheets";
import { eventPhase, isClosed, moneyOf, SPARKR_TICKET_FEE, timeRange } from "../../../components/business/events/common";
import { dateLabel, HeroPoster } from "../../../components/business/events/EventPoster";
import { NewEventSheet, requirePayouts } from "../../../components/business/events/NewEventSheet";
import { PromoCodeSheet } from "../../../components/business/events/PromoCodeSheet";
import { InfluencerOfferSheet } from "../../../components/business/events/InfluencerOfferSheet";
import { useToast } from "../../../components/business/Toast";
import { downloadReportPdf } from "../../../lib/report";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { useBookings } from "../../../context/BookingsContext";
import MapPreview from "../../../components/business/map/MapPreview";

// One event (slides 48–50): the photo on top, the title and when, pill links to the sections,
// the description and the action for where the event is (publish a draft; scan tickets and
// share the link while it's on sale). Then the sales dashboard (sold, collected, promo code
// use, referrals), the first few guests (View all opens the full list), location, promo
// codes (add, edit, pause, delete) and influencer promotion (open with a commission per
// ticket, approve or decline requests, see each code's referrals). The header's Manage menu
// edits, exports a sales report, unpublishes an unsold event, cancels a published one or
// deletes a draft. A past or cancelled event is a read-only record.

const GUESTS_SHOWN = 5;

export default function EventDetailScreen({ route, navigation }: BookingsScreenProps<"EventDetail">) {
  const { events, updateEvent, removeEvent, tickets, promoCodes, addPromoCode, updatePromoCode, removePromoCode, eventInfluencers, respondToInfluencer } =
    useBookings();
  const toast = useToast();
  const e = events.find((x) => x.id === route.params.eventId);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoEdit, setPromoEdit] = useState<PromoCode | null>(null);
  const [promoMenu, setPromoMenu] = useState<PromoCode | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);

  const closed = e ? isClosed(e) : true;
  useHeaderButton(navigation, e && !closed ? { label: "Manage", icon: "ellipsis-horizontal", onPress: () => setMenuOpen(true) } : null);

  if (!e) return <EmptyState icon="ticket-outline" title="Event not found" />;

  const phase = eventPhase(e);
  const cancelled = phase === "cancelled";
  const draft = phase === "draft";
  const codes = promoCodes.filter((p) => p.eventId === e.id);
  const promoUses = codes.reduce((n, p) => n + p.uses, 0);
  const promoting = eventInfluencers.filter((i) => i.eventId === e.id && i.status === "approved");
  const requests = eventInfluencers.filter((i) => i.eventId === e.id && i.status === "requested");
  const referred = promoting.reduce((n, i) => n + i.ticketsSold, 0);
  const guests = tickets.filter((t) => t.eventId === e.id);
  const commission = promoting.reduce((n, i) => n + i.ticketsSold * i.commissionPerTicket, 0);
  const m = moneyOf(e, commission);
  const left = Math.max(0, e.ticketsTotal - e.ticketsSold);
  const link = `https://sparkr.app/e/${e.id}`;
  const open = !!e.openToInfluencers;
  const keepPerTicket = e.ticketPrice * (1 - SPARKR_TICKET_FEE);

  const publish = () => {
    if (!requirePayouts()) return;
    Alert.alert(
      "Publish event?",
      `${e.ticketsTotal} tickets at ${money(e.ticketPrice)}. Sparkr's 10% fee is ${money(e.ticketPrice * SPARKR_TICKET_FEE, true)} per ticket. The event appears in the customer app right away.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Publish",
          onPress: () => {
            updateEvent(e.id, { status: "published" });
            toast.success("Event published", "Tickets are on sale in the customer app.");
          },
        },
      ],
    );
  };

  const share = () =>
    Share.share({
      message: `${e.title} · ${e.when} at ${e.venue}. Get tickets on Sparkr: ${link}`,
      url: link,
    }).catch(() => {});

  const unpublish = () =>
    Alert.alert("Take off sale?", "The event goes back to a private draft and disappears from the customer app.", [
      { text: "Keep on sale", style: "cancel" },
      {
        text: "Take off sale",
        onPress: () => {
          updateEvent(e.id, { status: "draft" });
          toast.info("Back to draft", "It's no longer in the customer app.");
        },
      },
    ]);

  const cancelEvent = () =>
    Alert.alert(
      "Cancel this event?",
      e.ticketsSold > 0
        ? `${e.ticketsSold} tickets are sold. Ticket holders are told it's cancelled; refunding them is between you and them, Sparkr doesn't handle refunds. This can't be undone.`
        : "It comes off the customer app and is kept as a record. This can't be undone.",
      [
        { text: "Keep event", style: "cancel" },
        {
          text: "Cancel event",
          style: "destructive",
          onPress: () => {
            updateEvent(e.id, { status: "cancelled", openToInfluencers: false });
            toast.info("Event cancelled", e.ticketsSold > 0 ? "Ticket holders have been told." : undefined);
          },
        },
      ],
    );

  const deleteDraft = () =>
    Alert.alert("Delete this draft?", "The draft and its promo codes are removed. This can't be undone.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          removeEvent(e.id);
          toast.info("Draft deleted");
          navigation.goBack();
        },
      },
    ]);

  const exportReport = () =>
    downloadReportPdf({
      business: mockBusiness.name,
      title: `${e.title} · sales report`,
      period: `${dateLabel(e)}, ${timeRange(e)} · ${e.venue}`,
      sections: [
        {
          title: "Tickets",
          rows: [
            ["Tickets sold", `${e.ticketsSold} of ${e.ticketsTotal}`],
            ["Ticket price", money(e.ticketPrice, true)],
            ["Checked in", String(e.checkedIn)],
          ],
        },
        {
          title: "Money",
          rows: [
            ["Ticket sales", money(m.gross, true)],
            ["Sparkr fee (10%)", `– ${money(m.fee, true)}`],
            ["Influencer commission", `– ${money(commission, true)}`],
            ["Paid to you", money(m.net, true)],
          ],
        },
        {
          title: "Promo codes",
          rows: codes.length ? codes.map((p) => [p.code, `${p.uses} of ${p.limit} uses · ${p.discountType === "percent" ? `${p.amount}% off` : `${money(p.amount)} off`}`]) : [["No codes", "–"]],
        },
        {
          title: "Influencers",
          rows: promoting.length ? promoting.map((i) => [i.handle, `${i.ticketsSold} sold · ${money(i.ticketsSold * i.commissionPerTicket)} commission`]) : [["No influencers", "–"]],
        },
      ],
    }).catch(() => toast.error("Couldn't make the report"));

  const closeToInfluencers = () =>
    Alert.alert("Close to new influencers?", "Influencers already promoting keep their codes and commission.", [
      { text: "Keep open", style: "cancel" },
      {
        text: "Close",
        style: "destructive",
        onPress: () => {
          updateEvent(e.id, { openToInfluencers: false });
          toast.info("Closed to new influencers");
        },
      },
    ]);

  const decline = (id: string, handle: string) =>
    Alert.alert(`Decline ${handle}?`, "They're told the event isn't taking more influencers right now.", [
      { text: "Keep request", style: "cancel" },
      {
        text: "Decline",
        style: "destructive",
        onPress: () => {
          respondToInfluencer(id, "decline");
          toast.info(`Declined ${handle}`);
        },
      },
    ]);

  const approve = (id: string, handle: string) => {
    respondToInfluencer(id, "approve");
    toast.success(`${handle} is promoting`, `They get a unique code and ${money(e.influencerCommission ?? 0)} on every ticket it sells.`);
  };

  const promoLabel = (p: PromoCode) => (p.discountType === "percent" ? `${p.amount}% off` : `${money(p.amount)} off`);

  return (
    <Screen
      overlap
      jumpLinks={(
        [
          { key: "about", label: "About", icon: "information-circle-outline" },
          { key: "sales", label: "Sales", icon: "stats-chart-outline" },
          { key: "guests", label: "Guests", icon: "people-outline" },
          { key: "location", label: "Location", icon: "location-outline" },
          { key: "promos", label: "Promo codes", icon: "pricetag-outline" },
          { key: "influencers", label: "Influencers", icon: "megaphone-outline" },
        ] as JumpLink[]
      ).filter((l) => (!draft || ["about", "sales", "location", "promos"].includes(l.key)) && (l.key !== "location" || !!e.address))}
    >
      {/* Photo, title and when: the block the pills sit under. */}
      <View>
        <HeroPoster e={e} />
        <Text className="text-2xl font-extrabold mt-5" style={{ lineHeight: 32 }}>
          {e.title}
        </Text>
        {/* When and where, as two highlighted rows: tinted circle, bold line, muted detail. */}
        <View className="flex-row items-center mt-4">
          <IconCircle icon="calendar-outline" size={36} />
          <View className="flex-1 ml-3">
            <Text className="text-[15px] font-bold">{dateLabel(e)}</Text>
            <Text className="text-xs text-textMuted">{timeRange(e)}</Text>
          </View>
        </View>
        <View className="flex-row items-center mt-3">
          <IconCircle icon="location-outline" size={36} tone="accent" />
          <View className="flex-1 ml-3">
            <Text className="text-[15px] font-bold" numberOfLines={1}>
              {e.venue}
            </Text>
            {e.address ? (
              <Text className="text-xs text-textMuted" numberOfLines={1}>
                {e.address}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      <Section id="about" title="About">
        {e.description ? <Text className="text-sm leading-5">{e.description}</Text> : <Text className="text-sm text-textMuted">No description yet.</Text>}
        {e.photos && e.photos.length > 1 ? (
          <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5 mt-4" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {e.photos.slice(1).map((uri, i) => (
              <Image key={`${uri}-${i}`} source={{ uri }} style={{ width: 150, height: 112, borderRadius: 16, backgroundColor: colors.muted }} />
            ))}
          </ScrollView>
        ) : null}

        <View className="mt-5">
          {draft ? (
            <View className="gap-2">
              <Button size="lg" onPress={publish}>
                <Ionicons name="paper-plane-outline" size={18} color={colors.onPrimary} />
                <Text>Publish and start selling</Text>
              </Button>
              <Text className="text-xs text-textMuted text-center">
                Drafts are private. You keep {money(keepPerTicket, true)} of every ticket after Sparkr's 10%.
              </Text>
            </View>
          ) : cancelled ? (
            <InfoBanner
              tone="warning"
              icon="close-circle-outline"
              text={
                e.ticketsSold > 0
                  ? `Cancelled. ${e.ticketsSold} ticket holders were told; refunds are between you and them. Kept as a record.`
                  : "Cancelled before any tickets sold. Kept as a record."
              }
            />
          ) : closed ? (
            <InfoBanner icon="lock-closed-outline" text="This event has ended. It's kept as a record of sales and check-ins and can't be edited." />
          ) : (
            <View className="flex-row gap-2">
              <Button size="lg" className="flex-1" onPress={() => navigation.navigate("TicketScanner", { eventId: e.id })}>
                <Ionicons name="qr-code-outline" size={18} color={colors.onPrimary} />
                <Text>Scan tickets</Text>
              </Button>
              <Button size="lg" variant="secondary" className="px-5" onPress={share} accessibilityLabel="Share the event link">
                <Ionicons name="share-outline" size={18} color={colors.primaryDeep} />
                <Text>Share</Text>
              </Button>
            </View>
          )}
        </View>
      </Section>

      {draft ? (
        <Section id="sales" title="Tickets">
          <StatGrid
            items={[
              { label: "On sale", value: String(e.ticketsTotal), hint: `at ${money(e.ticketPrice)} each` },
              {
                label: "If it sells out",
                value: money(e.ticketsTotal * keepPerTicket),
                hint: "Yours after Sparkr's 10%",
                tone: "success",
              },
            ]}
          />
        </Section>
      ) : (
        <Section id="sales" title={closed ? "How it went" : "Sales"}>
          <StatGrid
            items={[
              { label: "Tickets sold", value: String(e.ticketsSold), hint: left === 0 ? `of ${e.ticketsTotal} · sold out` : `of ${e.ticketsTotal} · ${left} still to sell` },
              phase === "past"
                ? {
                    label: "Came",
                    value: String(e.checkedIn),
                    hint: e.ticketsSold ? `${Math.round((e.checkedIn / e.ticketsSold) * 100)}% showed up` : undefined,
                  }
                : {
                    label: "Collected",
                    value: money(m.gross),
                    hint: `${money(m.net)} yours after fees`,
                    tone: "success",
                  },
              {
                label: "Promo code uses",
                value: String(promoUses),
                hint: codes.length ? `across ${codes.length} ${codes.length === 1 ? "code" : "codes"}` : "no codes yet",
                tone: "accent",
              },
              { label: "Via influencers", value: String(referred), hint: referred ? `${money(commission)} commission` : "no referrals yet", tone: "primary" },
            ]}
          />
          {closed ? null : (
            <Text className="text-xs text-textMuted mt-3">
              {left === 0 ? "Sold out. Sales stopped automatically." : `Sales stop automatically at ${e.ticketsTotal} tickets and the event shows Sold out.`}
            </Text>
          )}
        </Section>
      )}

      {draft ? null : (
        <Section
          id="guests"
          title="Guest list"
          count={e.ticketsSold}
          action={guests.length ? <LinkButton label="View all" onPress={() => navigation.navigate("EventGuests", { eventId: e.id })} /> : undefined}
        >
          {guests.length === 0 ? (
            <EmptyState icon="people-outline" title="No tickets sold yet" detail="Buyers show up here with their ticket." />
          ) : (
            <View>
              {guests.slice(0, GUESTS_SHOWN).map((t, i, list) => (
                <View key={t.code} className={`flex-row items-center py-3 ${i < list.length - 1 ? "border-b border-border" : ""}`}>
                  <Avatar name={t.holder} size={38} tone={t.status === "used" ? "success" : "primary"} />
                  <View className="flex-1 ml-3">
                    <Text className="text-sm font-semibold">{t.holder}</Text>
                    <Text className="text-xs text-textMuted" numberOfLines={1}>
                      {[t.code, t.promoCode ? `code ${t.promoCode}` : null, t.referredBy ? `via ${t.referredBy}` : null].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                  {t.status === "used" ? <Ionicons name="checkmark-circle" size={24} color={colors.green} accessibilityLabel="Checked in" /> : <Badge label={closed ? "Didn't come" : "Not in yet"} />}
                </View>
              ))}
            </View>
          )}
        </Section>
      )}

      {e.address ? (
        <Section id="location" title="Location">
          <MapPreview address={e.address} />
        </Section>
      ) : null}

      <Section id="promos" title="Promo codes" count={codes.length} action={closed ? undefined : <LinkButton label="Add" onPress={() => setPromoOpen(true)} />}>
        {codes.length === 0 ? (
          <EmptyState
            icon="pricetag-outline"
            title={closed ? "No promo codes were used" : "No promo codes yet"}
            detail={closed ? undefined : "A percentage or amount off, with a use limit and an expiry date."}
            action={
              closed ? undefined : (
                <Button className="px-5" onPress={() => setPromoOpen(true)}>
                  <Text>New promo code</Text>
                </Button>
              )
            }
          />
        ) : (
          <View className="gap-3">
            {codes.map((p) => {
              const spent = p.uses >= p.limit;
              const paused = !p.active;
              return (
                // Tappable (edit, pause, delete), so each code is its own card.
                <OptionCard key={p.id} column onPress={() => setPromoMenu(p)} disabled={closed} accessibilityLabel={`${p.code}, ${promoLabel(p)}, ${p.uses} of ${p.limit} uses`}>
                  <View className="flex-row items-center">
                    <View className={`rounded-lg px-2 py-1 mr-3 ${paused ? "bg-muted" : "bg-goldTint"}`}>
                      <Text className={`text-xs font-extrabold tracking-[1px] ${paused ? "text-textMuted" : ""}`}>{p.code}</Text>
                    </View>
                    <Text className="text-xs text-textMuted flex-1" numberOfLines={1}>
                      {promoLabel(p)} · until {formatDate(p.expires)}
                    </Text>
                    {paused ? <Badge label="Paused" /> : spent ? <Badge label="Used up" tone="warning" /> : null}
                    <Text className={`text-xs font-bold ml-2 ${spent ? "text-coral" : ""}`}>
                      {p.uses}/{p.limit}
                    </Text>
                  </View>
                  <ProgressBar pct={(p.uses / p.limit) * 100} tone={paused ? "neutral" : spent ? "warning" : "accent"} className="mt-2.5" />
                </OptionCard>
              );
            })}
          </View>
        )}
      </Section>

      <Section
        id="influencers"
        title="Influencer promotion"
        action={!closed && !draft && open ? <LinkButton label="Change commission" onPress={() => setOfferOpen(true)} /> : undefined}
      >
        {draft ? (
          <Text className="text-sm text-textMuted">Publish the event first, then open it to influencers and set the commission they earn per ticket.</Text>
        ) : closed ? null : (
          <SwitchRow
            title="Open to influencers"
            value={open}
            // Switching on asks for the commission first; switching off asks before closing.
            onValueChange={(v) => (v ? setOfferOpen(true) : closeToInfluencers())}
            last={!requests.length && !promoting.length}
          />
        )}

        {!draft && !closed && requests.length ? (
          <View className="mt-3 mb-3">
            <Text className="text-sm font-bold mb-1">
              {requests.length} {requests.length === 1 ? "request" : "requests"}
            </Text>
            {requests.map((i, idx) => (
              <View key={i.id} className={`py-3 ${idx < requests.length - 1 ? "border-b border-border" : ""}`}>
                <View className="flex-row items-center">
                  <Avatar name={i.handle.replace("@", "")} size={38} tone="accent" />
                  <View className="flex-1 ml-3">
                    <Text className="text-sm font-semibold">{i.handle}</Text>
                    <Text className="text-xs text-textMuted">
                      {[i.followers ? `${i.followers} followers` : null, i.requestedAt ? `asked ${i.requestedAt}` : null].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                </View>
                <Actions className="mt-2">
                  <Button variant="ghost" size="sm" onPress={() => decline(i.id, i.handle)}>
                    <Text>Decline</Text>
                  </Button>
                  <Button size="sm" onPress={() => approve(i.id, i.handle)}>
                    <Text>Approve</Text>
                  </Button>
                </Actions>
              </View>
            ))}
          </View>
        ) : null}

        {draft ? null : promoting.length === 0 ? (
          <Text className="text-sm text-textMuted">
            {closed ? "No influencers promoted this event." : open ? (requests.length ? "Approve a request to give them a code." : "No influencers have joined yet.") : ""}
          </Text>
        ) : (
          <View>
            {promoting.map((i, idx) => (
              <View key={i.id} className={`flex-row items-center py-3 ${idx < promoting.length - 1 ? "border-b border-border" : ""}`}>
                <Avatar name={i.handle.replace("@", "")} size={38} tone="accent" />
                <View className="flex-1 ml-3">
                  <Text className="text-sm font-semibold">{i.handle}</Text>
                  <Text className="text-xs text-textMuted">
                    Code {i.code} · {money(i.commissionPerTicket)} a ticket
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="text-sm font-bold">{i.ticketsSold} sold</Text>
                  <Text className="text-xs text-textMuted">{money(i.ticketsSold * i.commissionPerTicket)} earned</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </Section>

      {/* Manage menu (header button) */}
      <PickerSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Manage event"
        subtitle={e.title}
        options={[
          { key: "edit", label: "Edit event", icon: "create-outline" as const },
          { key: "report", label: "Export sales report", icon: "document-text-outline" as const },
          ...(phase !== "draft" && e.ticketsSold === 0 ? [{ key: "unpublish", label: "Take off sale", icon: "eye-off-outline" as const }] : []),
          ...(phase !== "draft"
            ? [{ key: "cancel", label: "Cancel event", icon: "close-circle-outline" as const, destructive: true }]
            : [{ key: "delete", label: "Delete draft", icon: "trash-outline" as const, destructive: true }]),
        ]}
        onSelect={(k) => {
          setMenuOpen(false);
          if (k === "edit") setEditOpen(true);
          if (k === "report") exportReport();
          if (k === "unpublish") unpublish();
          if (k === "cancel") cancelEvent();
          if (k === "delete") deleteDraft();
        }}
      />

      {/* One promo code's menu */}
      <PickerSheet
        visible={!!promoMenu}
        onClose={() => setPromoMenu(null)}
        title={promoMenu?.code ?? "Promo code"}
        subtitle={promoMenu ? `${promoLabel(promoMenu)} · ${promoMenu.uses} of ${promoMenu.limit} uses` : undefined}
        options={[
          { key: "edit", label: "Edit", icon: "create-outline" as const },
          promoMenu?.active ? { key: "pause", label: "Pause", icon: "pause-circle-outline" as const } : { key: "resume", label: "Resume", icon: "play-circle-outline" as const },
          { key: "delete", label: "Delete", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = promoMenu;
          setPromoMenu(null);
          if (!p) return;
          if (k === "edit") setPromoEdit(p);
          if (k === "pause" || k === "resume") {
            updatePromoCode(p.id, { active: k === "resume" });
            toast.info(k === "pause" ? `${p.code} paused` : `${p.code} resumed`);
          }
          if (k === "delete")
            Alert.alert(`Delete ${p.code}?`, p.uses > 0 ? `It has been used ${p.uses} times; those tickets keep their discount. The code stops working now.` : "The code stops working.", [
              { text: "Keep", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                  removePromoCode(p.id);
                  toast.info(`${p.code} deleted`);
                },
              },
            ]);
        }}
      />

      <NewEventSheet visible={editOpen} onClose={() => setEditOpen(false)} event={e} />
      <PromoCodeSheet
        visible={promoOpen || !!promoEdit}
        onClose={() => {
          setPromoOpen(false);
          setPromoEdit(null);
        }}
        event={e}
        code={promoEdit ?? undefined}
        taken={codes.filter((c) => c.id !== promoEdit?.id).map((c) => c.code)}
        onSave={(d) => {
          if (promoEdit) {
            updatePromoCode(promoEdit.id, d);
            toast.success("Promo code updated", `${d.code} · ${promoLabel({ ...promoEdit, ...d })} · ${d.limit} uses · until ${formatDate(d.expires)}.`);
          } else {
            addPromoCode({ eventId: e.id, ...d });
            toast.success("Promo code added", `${d.code} · ${d.discountType === "percent" ? `${d.amount}% off` : `${money(d.amount)} off`} · ${d.limit} uses · until ${formatDate(d.expires)}.`);
          }
        }}
      />
      <InfluencerOfferSheet
        visible={offerOpen}
        onClose={() => setOfferOpen(false)}
        event={e}
        onSave={(c) => {
          updateEvent(e.id, { openToInfluencers: true, influencerCommission: c });
          toast.success(open ? "Commission updated" : "Open to influencers", `${money(c)} a ticket on every referred sale.`);
        }}
      />
    </Screen>
  );
}
