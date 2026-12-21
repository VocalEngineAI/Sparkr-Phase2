import React, { useMemo, useState } from "react";
import { Alert, Platform, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockImports, mockImportSampleCsv, type CustomerImport } from "@sparkr/shared";
import { Avatar, Button, EmptyState, Card, LinkButton, ListCard, ListRow, Note, PresetChoice, Screen, Section, SwitchRow, Text, type IconName, type Tone } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { CoinPill } from "@sparkr/ui/components/Coin";
import Field from "@sparkr/ui/components/Field";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { useToast } from "@sparkr/ui/components/Toast";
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
  type RowEdits,
} from "../../../lib/csvImport";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { downloadCsv } from "../../../lib/exportFile";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";
import type { HelpItem } from "@sparkr/ui/components/Help";
import { Icon } from "@sparkr/ui/components/icons";

// Feature 11: CSV from any rewards tool → match its columns → check every row → optional free
// welcome message (SMS or email, one channel per customer, first send free up to the cap).
// Imported customers are matched by email or phone; anyone already a member is skipped so their
// coins aren't touched. Every imported customer gets the same membership card. No manual entry.
//
// Laid out as four steps with a flat tracker at the top (File · Columns · Review · Welcome):
// an upload block until a file is chosen, then each step below the last as it becomes
// possible, so the page reads top to bottom like a checklist.

const FREE_WELCOME_CAP = 500;
const SMS_FOOTER = " Reply STOP to opt out.";
const PREVIEW_ROWS = 8;

type LoadedFile = { name: string; headers: string[]; rows: string[][] };
type PastImport = CustomerImport & { justNow?: boolean };

// Plain glyphs; only a row that can't be imported is coloured (coral).
const SKIP_STYLE: Record<Exclude<CheckedRow["status"], "ready">, { icon: IconName; tone?: Tone }> = {
  member: { icon: "person-circle-outline" },
  duplicate: { icon: "copy-outline" },
  error: { icon: "alert-circle-outline", tone: "warning" },
};

export default function ImportCustomersScreen({ navigation }: CustomersScreenProps<"ImportCustomers">) {
  const toast = useToast();
  const { customers, addCustomers } = useCustomers();
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [map, setMap] = useState<ColumnMap | null>(null);
  const [editing, setEditing] = useState<ImportField | null>(null);
  const [view, setView] = useState<"ready" | "skipped">("ready");
  const [edits, setEdits] = useState<RowEdits>({});
  const [fixing, setFixing] = useState<CheckedRow | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [welcome, setWelcome] = useState(false);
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

  const getTemplate = () => downloadCsv("sparkr_customers_template.csv", TEMPLATE_CSV, "Sparkr customer template").catch(() => {});

  const columnsOk = !!map && hasNameColumn(map) && (map.phone !== null || map.email !== null);
  const checked = useMemo(() => (file && map && columnsOk ? checkRows(file.rows, map, customers, edits) : []), [file, map, columnsOk, customers, edits]);
  const ready = checked.filter((r) => r.status === "ready");
  const skipped = checked.filter((r) => r.status !== "ready");
  const count = (s: CheckedRow["status"]) => checked.filter((r) => r.status === s).length;

  const smsReach = ready.filter((r) => r.phone).length;
  const emailReach = ready.filter((r) => r.email).length;
  const reach = channel === "sms" ? smsReach : emailReach;
  const smsText = message.trim() + SMS_FOOTER;
  const canImport = ready.length > 0 && (!welcome || (consent && reach > 0 && message.trim().length > 0));

  const importNow = () => {
    const sent = welcome ? reach : 0;
    // They land in Customer Data right away, each with the standard card. SMS consent is
    // recorded only when the welcome went by text with consent confirmed.
    addCustomers(
      ready.map((r) => ({
        name: r.name,
        phone: r.phone ?? "",
        email: r.email ?? "",
        birthday: r.birthday ?? "—",
        coins: r.coins,
        lastVisit: "—",
        visits: 0,
        joined: "Today",
        smsOptIn: welcome && consent && channel === "sms" && !!r.phone,
        source: "import" as const,
        spend12m: 0,
      }))
    );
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

  const step = !file ? 0 : !columnsOk ? 1 : ready.length === 0 ? 2 : 3;
  const matchedCount = fields.filter((f) => map?.[f] !== null && map?.[f] !== undefined).length;

  return (
    <Screen>
      <StepTracker step={step} />

      {!file ? (
        <>
          {/* Upload: the one empty state, with the file picker as its action. */}
          <View>
            <EmptyState
              icon="cloud-upload-outline"
              title="Bring your customers to Sparkr"
              detail="A CSV from your rewards app, POS or spreadsheet."
              action={
                <Button size="lg" className="px-6" onPress={chooseFile} disabled={loading}>
                  <Icon name={loading ? "hourglass-outline" : "document-attach-outline"} size={18} color={colors.onPrimary} />
                  <Text>{loading ? "Reading file…" : "Choose CSV file"}</Text>
                </Button>
              }
            />
            <View className="flex-row gap-2">
              <Button variant="secondary" size="sm" className="flex-1" onPress={() => load(mockImportSampleCsv.fileName, mockImportSampleCsv.text)}>
                <Icon name="flask-outline" size={15} color={colors.primaryDeep} />
                <Text>Try a sample</Text>
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onPress={getTemplate}>
                <Icon name="download-outline" size={15} color={colors.text} />
                <Text>Get template</Text>
              </Button>
            </View>
          </View>

          <Section title="What comes across" help={CARRY_HELP}>
            <View className="flex-row justify-between">
              {CARRIED.map((c) => (
                <View key={c.label} className="items-center w-[19%]">
                  <Icon name={c.icon} size={24} color={colors.text} />
                  <Text className="text-[11px] text-textMuted mt-1.5 text-center" numberOfLines={1}>
                    {c.label}
                  </Text>
                </View>
              ))}
            </View>
          </Section>
        </>
      ) : (
        <>
          {/* The chosen file */}
          <Card>
            <View className="flex-row items-center">
              <Icon name="document-text-outline" size={26} color={colors.text} />
              <View className="flex-1 mx-3">
                <Text className="font-bold" numberOfLines={1}>
                  {file.name}
                </Text>
                <View className="flex-row items-center gap-1 mt-0.5">
                  <Icon name="checkmark-circle" size={13} color={colors.green} />
                  <Text className="text-xs text-textMuted">
                    {file.rows.length} {file.rows.length === 1 ? "row" : "rows"} · {file.headers.length} columns
                  </Text>
                </View>
              </View>
              <LinkButton label="Change" onPress={chooseFile} />
            </View>
          </Card>

          <Section
            title="Match columns"
            subtitle={`${matchedCount} of ${fields.length} found`}
          >
            {fields.map((f) => {
              const col = map?.[f] ?? null;
              return (
                <View key={f} className="flex-row items-end gap-3">
                  <View className="pb-3">
                    <Icon name={col !== null ? "checkmark-circle" : "ellipse-outline"} size={22} color={col !== null ? colors.green : colors.textMuted} />
                  </View>
                  <SelectField
                    className="flex-1"
                    label={FIELD_LABEL[f]}
                    value={col !== null ? file.headers[col] || `Column ${col + 1}` : "Not in file"}
                    onPress={() => setEditing(f)}
                  />
                </View>
              );
            })}
            {!columnsOk ? (
              <Note className="text-coral">{map && !hasNameColumn(map) ? "Choose the column with customers' names to continue." : "Choose a phone or email column to continue."}</Note>
            ) : null}
          </Section>

          {columnsOk ? (
            <Section title="Review customers">
              <View className="mb-4">
                <SlidingTabs
                  options={[
                    ["ready", `Ready (${ready.length})`],
                    ["skipped", `Skipped (${skipped.length})`],
                  ]}
                  value={view}
                  onChange={(v) => {
                    setView(v);
                    setShowAll(false);
                  }}
                />
              </View>
              {list.length === 0 ? (
                <EmptyState
                  icon={view === "ready" ? "cloud-upload-outline" : "checkmark-done-outline"}
                  title={view === "ready" ? "Nothing ready yet" : "Nothing skipped"}
                  detail={view === "ready" ? "Fix the skipped rows, or check the column matching above." : "Every row is good to go."}
                />
              ) : (
                <ListCard>
                  {shown.map((r, i) =>
                    // Tap any row to correct it; a fixed skipped row moves to Ready by itself.
                    r.status === "ready" ? (
                      <ListRow
                        key={r.line}
                        tile={<Avatar name={r.name} size={38} />}
                        title={r.name}
                        subtitle={[r.phone ?? r.email, r.birthday, edits[r.line] ? "edited" : r.issues[0]].filter(Boolean).join(" · ")}
                        right={r.coins ? <CoinPill coins={r.coins} /> : undefined}
                        onPress={() => setFixing(r)}
                        last={i === shown.length - 1}
                      />
                    ) : (
                      <ListRow
                        key={r.line}
                        icon={SKIP_STYLE[r.status].icon}
                        iconTone={SKIP_STYLE[r.status].tone}
                        title={r.name}
                        subtitle={`Line ${r.line} · ${r.issues[0]}`}
                        onPress={() => setFixing(r)}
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
            <Section title="Welcome message">
              <ListCard>
                <SwitchRow
                  title="Send a welcome message"
                  value={welcome}
                  // Switching it on asks for consent first (texting without it can break US law).
                  onValueChange={(v) => {
                    if (!v) {
                      setWelcome(false);
                      setConsent(false);
                      return;
                    }
                    Alert.alert(
                      "Did they agree to hear from you?",
                      `Only message customers who opted in to hear from ${mockBusiness.name}. Texting without consent can break US law (TCPA). They'll be marked as opted in.`,
                      [
                        { text: "Not sure", style: "cancel" },
                        {
                          text: "Yes, they agreed",
                          onPress: () => {
                            setWelcome(true);
                            setConsent(true);
                          },
                        },
                      ]
                    );
                  }}
                  last
                />
              </ListCard>

              {welcome ? (
                <>
                  <PresetChoice
                    options={[
                      ["sms", `Text · ${smsReach}`],
                      ["email", `Email · ${emailReach}`],
                    ]}
                    value={channel}
                    onChange={setChannel}
                    className="mt-4 mb-4"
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

                  {/* What it looks like on their phone */}
                  {message.trim() ? (
                    <View className="mt-4 rounded-2xl bg-muted p-4">
                      <Text className="text-[11px] font-semibold text-textMuted mb-2">PREVIEW</Text>
                      <View className={cn("self-start max-w-[88%] rounded-2xl rounded-bl-md px-3.5 py-2.5", channel === "sms" ? "bg-surface" : "bg-surface w-full max-w-full")}>
                        {channel === "email" ? <Text className="text-xs font-bold mb-1">Welcome to {mockBusiness.name} on Sparkr</Text> : null}
                        <Text className="text-sm leading-5">{channel === "sms" ? smsText : message.trim()}</Text>
                      </View>
                    </View>
                  ) : null}

                  {reach > FREE_WELCOME_CAP ? (
                    <View className="mt-3">
                      <Text className="text-xs text-textMuted leading-4">
                        The first {FREE_WELCOME_CAP} are free. The other {reach - FREE_WELCOME_CAP} use message credits.
                      </Text>
                      <LinkButton
                        label="Buy a message bundle"
                        onPress={() => navigation.getParent()?.navigate("Marketing", { screen: "Messaging", initial: false })}
                      />
                    </View>
                  ) : null}

                </>
              ) : null}

              <Button className="mt-5" size="lg" onPress={importNow} disabled={!canImport}>
                <Icon name="people" size={18} color={colors.onPrimary} />
                <Text>
                  Import {ready.length} {ready.length === 1 ? "customer" : "customers"}
                </Text>
              </Button>
            </Section>
          ) : null}
        </>
      )}

      <Section title="Past imports">
        <ListCard>
          {imports.map((imp, i) => {
            const channelName = imp.welcomeChannel === "sms" ? "texts" : "emails";
            return (
              <ListRow
                key={imp.id}
                icon={imp.justNow ? "checkmark-done-outline" : "document-text-outline"}
                iconTone={imp.justNow ? "success" : undefined}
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

      <RowEditSheet
        row={fixing}
        edits={fixing ? edits[fixing.line] : undefined}
        onClose={() => setFixing(null)}
        onSave={(values) => {
          if (!fixing) return;
          setEdits((all) => ({ ...all, [fixing.line]: values }));
          setFixing(null);
        }}
      />

      <PickerSheet
        visible={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Column for ${FIELD_LABEL[editing].toLowerCase()}` : ""}
        options={[
          ...(file?.headers ?? []).map((h, i) => ({ key: String(i), label: h || `Column ${i + 1}` })),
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

/** The fields a file can carry, shown under the upload block. */
const CARRIED: { label: string; icon: IconName }[] = [
  { label: "Name", icon: "person-outline" },
  { label: "Phone", icon: "call-outline" },
  { label: "Email", icon: "mail-outline" },
  { label: "Birthday", icon: "gift-outline" },
  { label: "Coins", icon: "cash-outline" },
];

const STEPS: { label: string; icon: IconName }[] = [
  { label: "File", icon: "document-attach-outline" },
  { label: "Columns", icon: "git-compare-outline" },
  { label: "Review", icon: "people-outline" },
  { label: "Welcome", icon: "chatbubble-outline" },
];

const CARRY_HELP: HelpItem[] = [
  { title: "Comes across", text: "Name, phone, email, birthday and coin balance, matched from your file's columns." },
  { title: "Stays behind", text: "Past visits and redemptions aren't imported." },
  { title: "Already a member", text: "Anyone already in Sparkr is skipped, so their coins don't change." },
];

/** The four steps as a flat row of plain glyphs: done ones ticked, the current one in ink and bold, the rest muted. */
function StepTracker({ step }: { step: number }) {
  return (
    <View className="flex-row items-start">
      {STEPS.map(({ label, icon }, i) => {
        const done = i < step;
        const current = i === step;
        return (
          <React.Fragment key={label}>
            <View className="items-center w-[60px]">
              <Icon name={done ? "checkmark-circle" : icon} size={24} color={done ? colors.green : current ? colors.text : colors.textMuted} />
              <Text className={cn("text-[11px] mt-1.5", current ? "font-bold text-text" : "text-textMuted")}>{label}</Text>
            </View>
            {i < STEPS.length - 1 ? <View className={cn("flex-1 h-px mt-3 rounded-full", i < step ? "bg-green" : "bg-border")} /> : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

/**
 * Correct one row before it's imported: name, phone, email, birthday and coins, prefilled with
 * what the file says (or what was typed last time). Saving re-checks the row, so a fixed
 * "can't import" row moves to Ready and a bad phone number is caught again.
 */
function RowEditSheet({
  row,
  edits,
  onClose,
  onSave,
}: {
  row: CheckedRow | null;
  edits?: Partial<Record<ImportField, string>>;
  onClose: () => void;
  onSave: (values: Partial<Record<ImportField, string>>) => void;
}) {
  const [values, setValues] = useState<Partial<Record<ImportField, string>>>({});
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!row) return;
    setValues({
      name: edits?.name ?? (row.name === "No name" ? "" : row.name),
      phone: edits?.phone ?? row.phone ?? "",
      email: edits?.email ?? row.email ?? "",
      birthday: edits?.birthday ?? row.birthday ?? "",
      coins: edits?.coins ?? String(row.coins),
    });
    setError(null);
  }, [row, edits]);

  const set = (f: ImportField) => (v: string) => {
    setValues((x) => ({ ...x, [f]: v }));
    setError(null);
  };

  const save = () => {
    if (!values.name?.trim()) return setError("A name is needed");
    if (!values.phone?.trim() && !values.email?.trim()) return setError("A phone or an email is needed to match and contact them");
    onSave(values);
  };

  return (
    <BottomSheet
      visible={!!row}
      onClose={onClose}
      title={row ? `Line ${row.line}` : ""}
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-5" onPress={save}>
            <Text>Save</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        {/* The issue that kept the row out, as the inline error it is. */}
        {row && row.status !== "ready" && !error ? <Text className="text-xs text-coral">{row.issues[0]}</Text> : null}
        <Field label="Name" value={values.name ?? ""} onChangeText={set("name")} autoCapitalize="words" />
        <Field label="Phone" hint="(212) 555-0100" value={values.phone ?? ""} onChangeText={set("phone")} keyboardType="phone-pad" />
        <Field label="Email" hint="name@example.com" value={values.email ?? ""} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <Field label="Birthday" hint="e.g. Mar 14" value={values.birthday ?? ""} onChangeText={set("birthday")} />
        <Field label="Coin balance" hint="0" value={values.coins ?? ""} onChangeText={set("coins")} keyboardType="number-pad" />
        {error ? <Text className="text-xs text-coral">{error}</Text> : null}
      </View>
    </BottomSheet>
  );
}
