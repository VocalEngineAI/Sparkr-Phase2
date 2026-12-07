import React, { useMemo, useState } from "react";
import { Platform, Share, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockCustomers, mockImports, mockImportSampleCsv, type CustomerImport } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CheckCircle,
  IconCircle,
  InfoBanner,
  LinkButton,
  ListCard,
  ListRow,
  money,
  OptionCard,
  Screen,
  Section,
  Segmented,
  StatGrid,
  SwitchRow,
  Text,
  tileTone,
  type IconName,
  type Tone,
} from "../../../components/business/kit";
import { CoinPill } from "../../../components/business/Coin";
import Field from "../../../components/business/Field";
import { PickerSheet, SelectField } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import {
  checkRows,
  detectColumns,
  FIELD_LABEL,
  hasNameColumn,
  parseCsv,
  smsParts,
  TEMPLATE_CSV,
  type CheckedRow,
  type ColumnMap,
  type ImportField,
} from "../../../lib/csvImport";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Feature 11: CSV from any rewards tool → match its columns → check every row → optional free
// welcome message (SMS or email, one channel per customer, first send free up to the cap).
// Imported customers are matched by email or phone; anyone already a member is skipped so their
// coins aren't touched. Every imported customer gets the same membership card. No manual entry.

const FREE_WELCOME_CAP = 500;
const SMS_FOOTER = " Reply STOP to opt out.";
const PREVIEW_ROWS = 8;

type LoadedFile = { name: string; headers: string[]; rows: string[][] };
type PastImport = CustomerImport & { justNow?: boolean };

const SKIP_STYLE: Record<Exclude<CheckedRow["status"], "ready">, { icon: IconName; tone: Tone }> = {
  member: { icon: "person-circle-outline", tone: "primary" },
  duplicate: { icon: "copy-outline", tone: "neutral" },
  error: { icon: "alert-circle-outline", tone: "warning" },
};

export default function ImportCustomersScreen({ navigation }: CustomersScreenProps<"ImportCustomers">) {
  const toast = useToast();
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [map, setMap] = useState<ColumnMap | null>(null);
  const [editing, setEditing] = useState<ImportField | null>(null);
  const [view, setView] = useState<"ready" | "skipped">("ready");
  const [showAll, setShowAll] = useState(false);
  const [welcome, setWelcome] = useState(true);
  const [channel, setChannel] = useState<"sms" | "email">("sms");
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState(
    `${mockBusiness.name} is now on Sparkr! Download the app to see your membership card and coins, and get member offers.`
  );
  const [imports, setImports] = useState<PastImport[]>(mockImports);

  const load = (name: string, text: string) => {
    const rows = parseCsv(text);
    if (rows.length < 2) {
      toast.error("No customers in that file", "It needs a header row and at least one customer.");
      return;
    }
    setFile({ name, headers: rows[0], rows: rows.slice(1) });
    setMap(detectColumns(rows[0]));
    setView("ready");
    setShowAll(false);
    setConsent(false);
  };

  const chooseFile = async () => {
    setLoading(true);
    try {
      // Any type: Android file managers often label CSVs as plain text or octet-stream.
      const res = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
      if (res.canceled) return;
      const asset = res.assets[0];
      if (!/\.(csv|tsv|txt)$/i.test(asset.name)) {
        toast.error("Choose a .csv file", "In Excel or Google Sheets, save or download the sheet as CSV first.");
        return;
      }
      // Web hands back a blob: URL; native a file in the cache directory.
      const text = Platform.OS === "web" ? await fetch(asset.uri).then((r) => r.text()) : await new File(asset.uri).text();
      load(asset.name, text);
    } catch {
      toast.error("Couldn't read that file", "Try exporting it again as CSV.");
    } finally {
      setLoading(false);
    }
  };

  const shareTemplate = async () => {
    if (Platform.OS === "web") {
      // Web: download it as a file.
      const doc = (globalThis as { document?: any }).document;
      const url = URL.createObjectURL(new Blob([TEMPLATE_CSV], { type: "text/csv" }));
      const a = doc?.createElement("a");
      if (a) {
        a.href = url;
        a.download = "sparkr_customers_template.csv";
        a.click();
      }
      URL.revokeObjectURL(url);
      return;
    }
    await Share.share({ title: "Sparkr customer template", message: TEMPLATE_CSV }).catch(() => {});
  };

  const columnsOk = !!map && hasNameColumn(map) && (map.phone !== null || map.email !== null);
  const checked = useMemo(() => (file && map && columnsOk ? checkRows(file.rows, map, mockCustomers) : []), [file, map, columnsOk]);
  const ready = checked.filter((r) => r.status === "ready");
  const skipped = checked.filter((r) => r.status !== "ready");
  const count = (s: CheckedRow["status"]) => checked.filter((r) => r.status === s).length;
  const coinsIn = ready.reduce((n, r) => n + r.coins, 0);

  const smsReach = ready.filter((r) => r.phone).length;
  const emailReach = ready.filter((r) => r.email).length;
  const reach = channel === "sms" ? smsReach : emailReach;
  const smsText = message.trim() + SMS_FOOTER;
  const canImport = ready.length > 0 && (!welcome || (consent && reach > 0 && message.trim().length > 0));

  const importNow = () => {
    const sent = welcome ? reach : 0;
    setImports((list) => [
      { id: `imp_${Date.now()}`, fileName: file!.name, date: "Today", rows: ready.length, matched: 0, welcomeChannel: channel, welcomeSent: sent, justNow: true },
      ...list,
    ]);
    toast.success(
      `${ready.length} ${ready.length === 1 ? "customer" : "customers"} imported`,
      sent ? `Each has a membership card. ${sent} welcome ${channel === "sms" ? "texts are" : "emails are"} sending now.` : "Each has a membership card."
    );
    setFile(null);
    setMap(null);
  };

  // Columns to match: full name, or first + last when the file splits it.
  const splitName = !!map && map.name === null && (map.firstName !== null || map.lastName !== null);
  const fields: ImportField[] = [...(splitName ? (["firstName", "lastName"] as const) : (["name"] as const)), "phone", "email", "birthday", "coins"];
  const setColumn = (f: ImportField, col: number | null) =>
    setMap((m) => {
      if (!m) return m;
      const next = { ...m };
      // One column feeds one field.
      if (col !== null) (Object.keys(next) as ImportField[]).forEach((k) => next[k] === col && (next[k] = null));
      next[f] = col;
      return next;
    });

  const list = view === "ready" ? ready : skipped;
  const shown = showAll ? list : list.slice(0, PREVIEW_ROWS);

  return (
<<<<<<< HEAD
    <Screen jumpLinks={[{ key: "upload", label: "Upload", icon: "cloud-upload-outline" }, { key: "preview", label: "Preview", icon: "eye-outline" }, { key: "welcome", label: "Welcome message", icon: "chatbubble-outline" }, { key: "past", label: "Past imports", icon: "time-outline" }]}>
      <Section id="upload" title="1. Upload CSV">
        <View>
          <Text className="text-sm leading-5">Export a CSV from your current rewards app with these columns:</Text>
=======
    <Screen>
      {!file ? (
        <Section title="1. Choose your file">
          <Text className="text-sm leading-5">
            Export your customers as a CSV from your current rewards app, POS or spreadsheet. Column names don't need to match; you'll
            check them next.
          </Text>
>>>>>>> b5ed81bcc303e9312950be883d2085922d8b7268
          <View className="flex-row flex-wrap gap-2 mt-3">
            {["Name", "Phone", "Email", "Birthday", "Coin balance"].map((c) => (
              <Badge key={c} label={c} />
            ))}
          </View>
          <Button className="mt-4" size="lg" onPress={chooseFile} disabled={loading}>
            <Ionicons name="document-attach-outline" size={18} color={colors.onPrimary} />
            <Text>{loading ? "Reading file…" : "Choose CSV file"}</Text>
          </Button>
          <View className="flex-row justify-between mt-1">
            <LinkButton label="Try a sample file" onPress={() => load(mockImportSampleCsv.fileName, mockImportSampleCsv.text)} />
            <LinkButton label={Platform.OS === "web" ? "Download template" : "Get a template"} onPress={shareTemplate} />
          </View>
        </Section>
      ) : (
        <>
<<<<<<< HEAD
          <Section id="preview" title="2. Preview" subtitle={file}>
            <ListCard>
              {mockImportPreview.map((r, i) => (
                <ListRow
                  key={r.email}
                  title={r.name}
                  subtitle={`${r.email} · ${r.phone} · ${r.coins} coins`}
                  chevron={false}
                  last={i === mockImportPreview.length - 1}
=======
          <Card>
            <View className="flex-row items-center">
              <IconCircle icon="document-text" tone="primary" size={44} />
              <View className="flex-1 mx-3">
                <Text className="font-bold" numberOfLines={1}>
                  {file.name}
                </Text>
                <Text className="text-xs text-textMuted mt-0.5">
                  {file.rows.length} {file.rows.length === 1 ? "row" : "rows"} · {file.headers.length} columns
                </Text>
              </View>
              <LinkButton label="Change" onPress={chooseFile} />
            </View>
          </Card>

          <Section title="2. Match columns" subtitle="We matched what we could. Tap a field to change its column.">
            {fields.map((f) => {
              const col = map?.[f] ?? null;
              const sample = col !== null ? file.rows.find((r) => r[col])?.[col] : undefined;
              return (
                <SelectField
                  key={f}
                  label={FIELD_LABEL[f]}
                  value={col !== null ? `${file.headers[col]}${sample ? `  ·  e.g. ${sample}` : ""}` : "Not in file"}
                  onPress={() => setEditing(f)}
>>>>>>> b5ed81bcc303e9312950be883d2085922d8b7268
                />
              );
            })}
            {!columnsOk ? (
              <View className="mt-4">
                <InfoBanner
                  tone="warning"
                  text={
                    map && !hasNameColumn(map)
                      ? "Choose the column with customers' names to continue."
                      : "Choose a phone or email column to continue. Customers are matched and contacted by one of them."
                  }
                />
              </View>
            ) : null}
          </Section>

<<<<<<< HEAD
          <Section id="welcome" title="3. Welcome message">
            <Segmented
              options={[
                ["sms", "SMS"],
                ["email", "Email"],
              ]}
              value={channel}
              onChange={setChannel}
              className="mb-3"
            />
            <Field
              label="Welcome message"
              hint="What customers read when they get their card"
              value={message}
              onChangeText={setMessage}
              multiline
            />
            <Text className="text-xs text-textMuted mt-2">
              The first send is free for up to {FREE_WELCOME_CAP} customers. Each customer gets one channel only.
            </Text>
            <Button className="mt-4" size="lg" onPress={importNow}>
              <Text>Import & send welcome</Text>
            </Button>
          </Section>
=======
          {columnsOk ? (
            <Section title="3. Check customers">
              <StatGrid
                items={[
                  { label: "Ready to import", value: String(ready.length), tone: "success" },
                  { label: "Already members", value: String(count("member")), hint: "Skipped, coins unchanged" },
                  { label: "Repeated rows", value: String(count("duplicate")), hint: "Same phone or email" },
                  { label: "Can't import", value: String(count("error")), tone: count("error") ? "warning" : undefined },
                ]}
              />
              {coinsIn > 0 ? (
                <Text className="text-xs text-textMuted mt-3 leading-4">
                  {coinsIn.toLocaleString("en-US")} coins (worth {money(coinsIn)}) come across with them and can be spent at {mockBusiness.name}{" "}
                  straight away.
                </Text>
              ) : null}

              <Segmented
                options={[
                  ["ready", `Ready (${ready.length})`],
                  ["skipped", `Skipped (${skipped.length})`],
                ]}
                value={view}
                onChange={(v) => {
                  setView(v);
                  setShowAll(false);
                }}
                className="mt-4 mb-1"
              />
              {list.length === 0 ? (
                <Text className="text-sm text-textMuted py-4">{view === "ready" ? "No rows can be imported yet." : "Nothing skipped."}</Text>
              ) : (
                <ListCard>
                  {shown.map((r, i) =>
                    r.status === "ready" ? (
                      <ListRow
                        key={r.line}
                        tile={<Avatar name={r.name} size={38} tone={tileTone(i)} />}
                        title={r.name}
                        subtitle={[r.phone ?? r.email, r.birthday, r.issues[0]].filter(Boolean).join(" · ")}
                        right={<CoinPill coins={r.coins} />}
                        chevron={false}
                        last={i === shown.length - 1}
                      />
                    ) : (
                      <ListRow
                        key={r.line}
                        icon={SKIP_STYLE[r.status].icon}
                        iconTone={SKIP_STYLE[r.status].tone}
                        title={r.name}
                        subtitle={`Line ${r.line} · ${r.issues[0]}`}
                        chevron={false}
                        last={i === shown.length - 1}
                      />
                    )
                  )}
                </ListCard>
              )}
              {list.length > PREVIEW_ROWS ? (
                <LinkButton label={showAll ? "Show fewer" : `Show all ${list.length}`} onPress={() => setShowAll((v) => !v)} />
              ) : null}
            </Section>
          ) : null}

          {columnsOk && ready.length > 0 ? (
            <Section title="4. Welcome message">
              <ListCard>
                <SwitchRow
                  icon="chatbubble-ellipses-outline"
                  title="Send a welcome message"
                  description="Tells them they're a member and how to see their card. One message each, by text or email."
                  value={welcome}
                  onValueChange={setWelcome}
                  last
                />
              </ListCard>

              {welcome ? (
                <>
                  <Segmented
                    options={[
                      ["sms", `Text · ${smsReach}`],
                      ["email", `Email · ${emailReach}`],
                    ]}
                    value={channel}
                    onChange={(c) => {
                      setChannel(c);
                      setConsent(false);
                    }}
                    className="mt-4 mb-1"
                  />
                  <Field
                    label="Message"
                    hint="What customers read with their card"
                    value={message}
                    onChangeText={setMessage}
                    multiline
                    helper={
                      channel === "sms"
                        ? `${smsText.length} characters · ${smsParts(smsText)} ${smsParts(smsText) === 1 ? "text" : "texts"} each · "Reply STOP to opt out." is added at the end`
                        : "An unsubscribe link is added at the bottom."
                    }
                  />

                  {reach < ready.length ? (
                    <Text className="text-xs text-textMuted mt-3 leading-4">
                      {ready.length - reach} {ready.length - reach === 1 ? "customer has" : "customers have"} no{" "}
                      {channel === "sms" ? "phone number" : "email"}, so they won't get a welcome. Their card is still created.
                    </Text>
                  ) : null}
                  <View className="mt-2">
                    {reach <= FREE_WELCOME_CAP ? (
                      <Text className="text-xs text-textMuted leading-4">
                        Free: your first welcome send covers up to {FREE_WELCOME_CAP} customers.
                      </Text>
                    ) : (
                      <>
                        <Text className="text-xs text-textMuted leading-4">
                          The first {FREE_WELCOME_CAP} are free. The other {reach - FREE_WELCOME_CAP} use message credits.
                        </Text>
                        <LinkButton
                          label="Buy a message bundle"
                          onPress={() => navigation.getParent()?.navigate("Marketing", { screen: "Messaging", initial: false })}
                        />
                      </>
                    )}
                  </View>

                  <OptionCard selected={consent} onPress={() => setConsent((v) => !v)} className="mt-4">
                    <View className="flex-1">
                      <Text className="font-semibold">These customers agreed to hear from {mockBusiness.name}</Text>
                      <Text className="text-xs text-textMuted mt-1 leading-4">
                        {channel === "sms"
                          ? "Only text people who opted in to your messages. Texting without consent can break US law (TCPA). They'll be marked as SMS opted in."
                          : "Only email people who agreed to hear from you."}
                      </Text>
                    </View>
                    <CheckCircle on={consent} />
                  </OptionCard>
                </>
              ) : null}

              <Button className="mt-5" size="lg" onPress={importNow} disabled={!canImport}>
                <Text>
                  Import {ready.length} {ready.length === 1 ? "customer" : "customers"}
                </Text>
              </Button>
              {welcome && !consent ? (
                <Text className="text-xs text-textMuted text-center mt-2">Confirm consent above, or switch the welcome message off.</Text>
              ) : null}
            </Section>
          ) : null}
>>>>>>> b5ed81bcc303e9312950be883d2085922d8b7268
        </>
      )}

      <Section id="past" title="Past imports">
        <ListCard>
          {imports.map((imp, i) => {
            const channelName = imp.welcomeChannel === "sms" ? "texts" : "emails";
            return (
              <ListRow
                key={imp.id}
                icon="document-text-outline"
                title={imp.fileName}
                subtitle={
                  imp.justNow
                    ? `Just now · ${imp.rows} customers · ${imp.welcomeSent ? `${imp.welcomeSent} welcome ${channelName} sending` : "no welcome message"}`
                    : `${imp.date} · ${imp.rows} customers · ${imp.matched} already on Sparkr · ${imp.welcomeSent} welcome ${channelName}`
                }
                chevron={false}
                last={i === imports.length - 1}
              />
            );
          })}
        </ListCard>
      </Section>

      <InfoBanner text="Everyone you import gets the same membership card. Names, contact details, birthdays and coin balances come across; past visits and redemptions don't." />

      <PickerSheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Column for ${FIELD_LABEL[editing].toLowerCase()}` : ""}
        options={[
          ...(file?.headers ?? []).map((h, i) => {
            const sample = file?.rows.find((r) => r[i])?.[i];
            return { key: String(i), label: h || `Column ${i + 1}`, description: sample ? `e.g. ${sample}` : "Empty column" };
          }),
          { key: "none", label: "Not in file" },
        ]}
        value={editing && map ? (map[editing] === null ? "none" : String(map[editing])) : null}
        onSelect={(k) => {
          if (editing) setColumn(editing, k === "none" ? null : Number(k));
          setEditing(null);
        }}
      />
    </Screen>
  );
}
