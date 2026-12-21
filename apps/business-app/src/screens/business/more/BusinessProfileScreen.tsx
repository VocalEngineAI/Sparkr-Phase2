import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, shadows } from "@sparkr/ui";
import { mockBranches, mockBusiness, mockOpeningHours, mockSocialAccounts, type OpeningHours, type SpecialDay } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  Chips,
  EmptyState,
  GUTTER,
  Icon,
  LinkButton,
  ListRow,
  Note,
  notYet,
  PlatformIcon,
  platformLabel,
  ProgressBar,
  Screen,
  Section,
  SwitchRow,
  Text,
  Toggle,
  useHeaderButton,
} from "@sparkr/ui/components/kit";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import Field from "@sparkr/ui/components/Field";
import { ABS, Photo } from "@sparkr/ui/components/Photo";
import { PhotoStrip } from "@sparkr/ui/components/PhotoPicker";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { ProfileTabs, type ProfileTab } from "@sparkr/ui/components/ProfileTabs";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import { minutesOf } from "../../../components/business/marketing/plannerDates";
import { useToast } from "@sparkr/ui/components/Toast";
import { pickPhoto } from "../../../lib/media";
import { cn } from "@sparkr/ui/lib/utils";
import type { MoreScreenProps } from "../../../navigation/businessTypes";
import type { HelpItem } from "@sparkr/ui/components/Help";

// Customer-facing business profile (slide 38), opened the way a customer sees it in the Sparkr
// app: the cover photo edge to edge under a transparent header, the near-white sheet riding up
// over its bottom edge, the round logo straddling that edge with the name, category and rating
// beside it. Tapping the cover or the logo picks a new one. Under that the strength meter lists
// what is still missing, then tabs for the rest: Photos (gallery and menu pages), About, Contact
// (with the social accounts), Hours (per location, with special days) and Locations. Photos are
// picked from the device; everything else is screen state until the backend lands. Save only
// lights up once something changed, and checks contact details first.

// Business types customers browse by. Anything else is typed in through "Something else".
const CATEGORIES = [
  "Restaurant",
  "Café & bakery",
  "Bar & lounge",
  "Food truck",
  "Nail salon",
  "Hair salon",
  "Barber",
  "Spa",
  "Massage",
  "Beauty & skincare",
  "Fitness studio",
] as const;
const CUSTOM_CATEGORY = "__custom";

const AMENITIES = [
  ["reservations", "Takes reservations", "calendar-outline"],
  ["walkins", "Walk-ins welcome", "walk-outline"],
  ["outdoor", "Outdoor seating", "sunny-outline"],
  ["delivery", "Delivery", "bicycle-outline"],
  ["takeout", "Takeout", "bag-handle-outline"],
  ["groups", "Good for groups", "people-outline"],
  ["wifi", "Free Wi-Fi", "wifi-outline"],
  ["accessible", "Wheelchair accessible", "accessibility-outline"],
] as const;

const DESCRIPTION_MAX = 300;

// A restaurant uploads its menu, a salon or spa its list of services — one neutral word covers
// all of them.
const MENU_LABEL = "Menu & services";
const MENU_PAGE_MAX = 12;
const TODAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()];

/** The cover photo's height under the status bar, the round logo's size, and how far the sheet rides up over the photo. */
const COVER = 230;
const LOGO = 104;
const SHEET_RISE = 28;

type Tab = "photos" | "about" | "contact" | "hours" | "locations";
const TABS: ProfileTab<Tab>[] = [
  { key: "photos", label: "Photos" },
  { key: "about", label: "About" },
  { key: "contact", label: "Contact" },
  { key: "hours", label: "Hours" },
  { key: "locations", label: "Locations" },
];

/** Each branch carries its own address and hours; the main one is what the profile leads with. */
type Location = { id: string; name: string; address: string; isMain: boolean; hours: OpeningHours[]; special: SpecialDay[] };
type SpecialDraft = Omit<SpecialDay, "id"> & { id?: string };

const initialLocations: Location[] = mockBranches.map((b) => ({
  id: b.id,
  name: b.name,
  address: b.address,
  isMain: !!b.isMain,
  hours: mockOpeningHours,
  special: b.special ?? [],
}));
const emptySpecial = (): SpecialDraft => ({ date: isoDate(new Date()), label: "", closed: true, open: "5:00 PM", close: "10:00 PM" });
type Info = { name: string; category: string; phone: string; email: string; website: string; description: string };

const initialInfo: Info = {
  name: mockBusiness.name,
  category: mockBusiness.cuisine ?? "",
  phone: mockBusiness.phone,
  email: mockBusiness.email,
  website: mockBusiness.website,
  description: mockBusiness.description,
};

/**
 * The header stays transparent over the cover (white back arrow on the photo); once the cover
 * has scrolled up under it, it becomes the app's ordinary white header with the dark title and
 * arrow, like every other stack screen. The same behaviour as the customer app's CoverTop.
 */
function useCoverHeader(navigation: MoreScreenProps<"BusinessProfile">["navigation"], title: string) {
  const insets = useSafeAreaInsets();
  const coverHeight = insets.top + COVER;
  const [solid, setSolid] = useState(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const past = e.nativeEvent.contentOffset.y > coverHeight - insets.top - 56 - SHEET_RISE;
    if (past !== solid) setSolid(past);
  };
  useLayoutEffect(
    () =>
      navigation.setOptions({
        title: solid ? title : "",
        headerTransparent: true,
        headerStyle: { backgroundColor: solid ? colors.background : "transparent" },
        headerTintColor: solid ? colors.text : colors.onPrimary,
      }),
    [navigation, title, solid]
  );
  return { coverHeight, onScroll };
}

export default function BusinessProfileScreen({ navigation }: MoreScreenProps<"BusinessProfile">) {
  const toast = useToast();
  const { coverHeight, onScroll } = useCoverHeader(navigation, "Business Profile");

  useHeaderButton(navigation, {
    label: "Preview",
    icon: "eye-outline",
    onPress: () => notYet("Preview as a customer", "Opens your profile exactly as it shows in the Sparkr customer app."),
  });

  const [tab, setTab] = useState<Tab>("photos");
  const [info, setInfo] = useState<Info>(initialInfo);
  const [amenities, setAmenities] = useState<string[]>(["reservations", "walkins", "takeout", "groups"]);
  // Amenities the business typed itself (not in AMENITIES); untick one and it's gone.
  const [custom, setCustom] = useState<string[]>([]);
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState("");
  const [locations, setLocations] = useState<Location[]>(initialLocations);
  // Which location's hours the Hours tab is editing.
  const [hoursLocId, setHoursLocId] = useState(initialLocations.find((l) => l.isMain)?.id ?? initialLocations[0]?.id ?? "");
  // The pictures as the customer app shows them: hosted samples until the business picks its
  // own, then the local URI straight back in the UI (uploads come with the backend).
  const [cover, setCover] = useState<string | null>(mockBusiness.cover ?? null);
  const [logo, setLogo] = useState<string | null>(mockBusiness.logo ?? null);
  const [gallery, setGallery] = useState<string[]>(mockBusiness.photos ?? []);
  // Optional: photos of each menu / price-list page, shown on the customer profile.
  const [menu, setMenu] = useState<string[]>([]);

  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryCustomOpen, setCategoryCustomOpen] = useState(false);
  const [categoryText, setCategoryText] = useState("");
  // Location sheet: `loc` set = editing that one, unset = adding.
  const [locSheet, setLocSheet] = useState<{ open: boolean; loc?: Location }>({ open: false });
  const [locName, setLocName] = useState("");
  const [locAddress, setLocAddress] = useState("");
  const [locMain, setLocMain] = useState(false);
  // Special-day sheet and the pickers nested inside it.
  const [special, setSpecial] = useState<SpecialDraft | null>(null);
  const [specialDateOpen, setSpecialDateOpen] = useState(false);
  const [specialTimeFor, setSpecialTimeFor] = useState<"open" | "close" | null>(null);
  const [timeFor, setTimeFor] = useState<{ day: string; edge: "open" | "close" } | null>(null);
  const [touched, setTouched] = useState(false);

  const customExists = (() => {
    const t = customText.trim().toLowerCase();
    return !!t && (custom.some((c) => c.toLowerCase() === t) || AMENITIES.some(([, label]) => label.toLowerCase() === t));
  })();

  // Unsaved-change tracking: compare against what was last saved.
  const snapshot = () => JSON.stringify({ info, amenities, custom, locations, cover, logo, gallery, menu });
  const saved = useRef(snapshot());
  const dirty = snapshot() !== saved.current;

  const set = (k: keyof Info) => (v: string) => setInfo((p) => ({ ...p, [k]: v }));
  const isPresetCategory = (CATEGORIES as readonly string[]).includes(info.category);

  // Validation (shown after the first save attempt, or once a field is filled wrongly)
  const errors = {
    name: !info.name.trim() ? "Your business needs a name." : undefined,
    phone: info.phone && info.phone.replace(/\D/g, "").length < 10 ? "Enter a full phone number." : undefined,
    email: info.email && !/^\S+@\S+\.\S+$/.test(info.email) ? "That email doesn't look right." : undefined,
    website: info.website && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(info.website) ? "Enter a web address, like tangsushie.com." : undefined,
  };
  const valid = !Object.values(errors).some(Boolean);
  const show = (k: keyof typeof errors) => (touched || info[k].length > 3 ? errors[k] : undefined);

  // Profile strength: what customers notice most, in the order worth fixing.
  const checks = useMemo(
    () => [
      { label: "Add a logo", done: !!logo },
      { label: "Add a cover photo", done: !!cover },
      { label: "Add at least 4 photos", done: gallery.length >= 4 },
      { label: "Write a description (60+ characters)", done: info.description.trim().length >= 60 },
      { label: "Pick what you offer", done: amenities.length > 0 },
      { label: `Add your ${MENU_LABEL.toLowerCase()}`, done: menu.length > 0 },
      { label: "Add your website", done: !!info.website.trim() },
      { label: "Set opening hours", done: locations.some((l) => l.hours.some((h) => !h.closed)) },
    ],
    [logo, cover, gallery.length, info.description, info.website, amenities.length, menu.length, locations]
  );
  const done = checks.filter((c) => c.done).length;
  const pct = Math.round((done / checks.length) * 100);
  const todo = checks.filter((c) => !c.done);

  const mainLoc = locations.find((l) => l.isMain) ?? locations[0];
  const hoursLoc = locations.find((l) => l.id === hoursLocId) ?? mainLoc;
  const hours = hoursLoc?.hours ?? [];
  const today = mainLoc?.hours.find((h) => h.day === TODAY);
  const connectedSocials = mockSocialAccounts.filter((a) => a.connected);

  // Actions
  const changeLogo = async () => {
    const uri = await pickPhoto({ square: true });
    if (uri) setLogo(uri);
  };
  const changeCover = async () => {
    const uri = await pickPhoto({ wide: true });
    if (uri) setCover(uri);
  };

  const updateLoc = (id: string, patch: Partial<Location> | ((l: Location) => Partial<Location>)) =>
    setLocations((list) => list.map((l) => (l.id === id ? { ...l, ...(typeof patch === "function" ? patch(l) : patch) } : l)));

  const setDay = (day: string, patch: Partial<OpeningHours>) => {
    if (!hoursLoc) return;
    updateLoc(hoursLoc.id, (l) => ({ hours: l.hours.map((h) => (h.day === day ? { ...h, ...patch } : h)) }));
  };

  const sameHoursEveryDay = () => {
    const first = hours.find((h) => !h.closed);
    if (!first || !hoursLoc) return;
    updateLoc(hoursLoc.id, (l) => ({ hours: l.hours.map((h) => (h.closed ? h : { ...h, open: first.open, close: first.close })) }));
    toast.info(`Every open day now ${first.open} – ${first.close}`);
  };

  // Special days (holiday closures, one-off hours) on the location being edited.
  const saveSpecial = () => {
    if (!special || !hoursLoc) return;
    const entry: SpecialDay = { ...special, id: special.id ?? `sp_${Date.now()}`, label: special.label.trim() };
    updateLoc(hoursLoc.id, (l) => ({
      special: [...l.special.filter((x) => x.id !== entry.id && x.date !== entry.date), entry].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setSpecial(null);
  };
  // Removing a special day is a decision, so it gets the native confirm.
  const removeSpecial = (d: SpecialDay) =>
    Alert.alert(`Remove ${d.label || formatDate(d.date)}?`, "That date goes back to your weekly hours.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => hoursLoc && updateLoc(hoursLoc.id, (l) => ({ special: l.special.filter((x) => x.id !== d.id) })),
      },
    ]);

  // Locations: add, edit, make main, remove.
  const openLocation = (loc?: Location) => {
    setLocName(loc?.name ?? "");
    setLocAddress(loc?.address ?? "");
    setLocMain(loc?.isMain ?? locations.length === 0);
    setLocSheet({ open: true, loc });
  };
  const saveLocation = () => {
    const name = locName.trim();
    const address = locAddress.trim();
    if (!name || !address) return;
    const editing = locSheet.loc;
    setLocations((list) => {
      const demoted = locMain ? list.map((l) => ({ ...l, isMain: false })) : list;
      if (editing) return demoted.map((l) => (l.id === editing.id ? { ...l, name, address, isMain: locMain || l.isMain } : l));
      // A new branch starts with the main location's weekly hours, so there's something to tweak.
      const seed = list.find((l) => l.isMain) ?? list[0];
      return [...demoted, { id: `loc_${Date.now()}`, name, address, isMain: locMain || list.length === 0, hours: seed?.hours ?? mockOpeningHours, special: [] }];
    });
    setLocSheet({ open: false });
    toast.success(editing ? "Location updated" : `${name} added`);
  };
  const removeLocation = (loc: Location) =>
    Alert.alert(`Remove ${loc.name}?`, "Its hours and special days go with it. Campaigns and events already created there keep their records.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          setLocations((list) => list.filter((l) => l.id !== loc.id));
          if (hoursLocId === loc.id) setHoursLocId(mainLoc?.id ?? "");
          setLocSheet({ open: false });
          toast.info(`${loc.name} removed`);
        },
      },
    ]);

  const save = () => {
    setTouched(true);
    if (!valid) {
      // Bring the field with the problem into view before pointing at it.
      setTab(errors.name ? "about" : "contact");
      toast.error("Check the highlighted fields");
      return;
    }
    saved.current = snapshot();
    setTouched(false);
    toast.success("Profile saved", "Customers see the update in the app now.");
  };

  return (
    // No brand band: the page opens on the business's own cover photo, as the customer app's
    // business page does. The scroll view carries the page colour so an iOS pull-down shows it.
    <Screen band={false} onScroll={onScroll} scrollEventThrottle={16} style={{ backgroundColor: colors.background }}>
      <View style={{ marginHorizontal: -GUTTER, marginTop: -16 }}>
        {/* The cover, up under the status bar; tap it to pick another. */}
        <View style={{ height: coverHeight }}>
          <Button
            variant="ghost"
            className="h-auto p-0 rounded-none items-stretch justify-start active:bg-transparent active:opacity-90"
            style={ABS}
            onPress={changeCover}
            accessibilityLabel={cover ? "Change cover photo" : "Add cover photo"}
          >
            <Photo uri={cover ?? undefined} fill icon="restaurant-outline" />
            {/* Top fade so the white back arrow, the header pill and the status bar read on any photo. */}
            <LinearGradient colors={["rgba(22,48,74,0.6)", "rgba(22,48,74,0)"]} pointerEvents="none" style={[ABS, { bottom: undefined, height: coverHeight - COVER + 96 }]} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-4 h-8 px-3 bg-surface active:bg-surface active:opacity-80"
            style={[shadows.card, { bottom: SHEET_RISE + 12 }]}
            onPress={changeCover}
            accessibilityLabel={cover ? "Change cover photo" : "Add cover photo"}
          >
            <Icon name="camera-outline" size={14} color={colors.text} />
            <Text className="text-xs">{cover ? "Change cover" : "Add cover"}</Text>
          </Button>
        </View>

        {/* The sheet riding up over the photo's bottom edge; the logo straddles that edge. */}
        <View className="bg-background px-5 pt-3" style={{ marginTop: -SHEET_RISE, minHeight: SHEET_RISE, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}>
          <View className="flex-row">
            <Button
              variant="ghost"
              className="h-auto p-0 rounded-full active:bg-transparent active:opacity-80"
              style={{ marginTop: -LOGO / 2 - 4 }}
              onPress={changeLogo}
              accessibilityLabel={logo ? "Change logo" : "Add logo"}
            >
              <View className="items-center justify-center bg-surface" style={[shadows.card, { width: LOGO, height: LOGO, borderRadius: LOGO / 2, borderWidth: 4, borderColor: colors.white }]}>
                {logo ? (
                  <Photo uri={logo} icon="storefront-outline" style={{ width: LOGO - 8, height: LOGO - 8, borderRadius: (LOGO - 8) / 2 }} />
                ) : (
                  <Avatar name={info.name || "?"} size={LOGO - 8} solid />
                )}
              </View>
              {/* The small camera pill says the logo is a picker too. */}
              <View className="absolute right-0 bottom-1 w-8 h-8 rounded-full bg-surface items-center justify-center" style={shadows.card}>
                <Icon name="camera-outline" size={15} color={colors.text} />
              </View>
            </Button>
            <View className="flex-1 ml-4">
              <Text className="text-[22px] font-extrabold leading-[27px]" numberOfLines={2}>
                {info.name || "Your business"}
              </Text>
              <View className="flex-row items-center flex-wrap gap-x-1 mt-1">
                <Text className="text-[13px] text-textMuted" numberOfLines={1}>
                  {info.category || "Category"} ·
                </Text>
                <Icon name="star" size={12} color={colors.gold} />
                <Text className="text-[13px] text-textMuted">
                  {mockBusiness.googleRating} ({mockBusiness.googleReviewCount})
                </Text>
              </View>
            </View>
          </View>
          <View className="flex-row items-center gap-1.5 mt-3">
            <View className={cn("w-2 h-2 rounded-full", today?.closed ? "bg-coral" : "bg-green")} />
            <Text className="text-[13px] font-semibold">{today?.closed ? "Closed today" : `Open today ${today?.open} – ${today?.close}`}</Text>
          </View>

          {/* Profile strength: a live state, so it stays on the page. */}
          <View className="mt-5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="font-bold">Profile strength</Text>
              <Text className={cn("font-bold", pct === 100 ? "text-green" : "text-primaryDeep")}>{pct}%</Text>
            </View>
            <ProgressBar pct={pct} tone={pct === 100 ? "success" : "primary"} />
            <Note>{todo.length ? `Next: ${todo.slice(0, 2).map((t) => t.label.toLowerCase()).join(", ")}.` : "Your profile is complete."}</Note>
          </View>
        </View>

        {/* Full-bleed, like the customer page's tabs. */}
        <View className="mt-5">
          <ProfileTabs tabs={TABS} value={tab} onChange={setTab} />
        </View>
      </View>

      {/* Photos: the gallery (first = lead), then the optional menu / price-list pages. */}
      {tab === "photos" ? (
        <Section title="Photos" count={gallery.length}>
          <PhotoStrip photos={gallery} onChange={setGallery} size={104} coverLabel="Lead" />
        </Section>
      ) : null}
      {tab === "photos" ? (
        <Section title={MENU_LABEL}>
          <PhotoStrip photos={menu} onChange={setMenu} size={104} portrait coverLabel={null} max={MENU_PAGE_MAX} addLabel={menu.length ? "Add page" : "Add a page"} />
          {menu.length ? (
            <Note>
              {menu.length}/{MENU_PAGE_MAX} {menu.length === 1 ? "page" : "pages"}
            </Note>
          ) : null}
        </Section>
      ) : null}

      {/* About */}
      {tab === "about" ? (
        <Section title="About">
          <View className="gap-4">
            <Field label="Business name" hint="e.g. Tang Sushie" value={info.name} onChangeText={set("name")} error={show("name")} />
            <SelectField label="Category" value={info.category} placeholder="Category" onPress={() => setCategoryOpen(true)} />
            <Field
              label="Description"
              hint="e.g. Neighbourhood omakase and hand rolls in Chinatown"
              value={info.description}
              onChangeText={(v) => set("description")(v.slice(0, DESCRIPTION_MAX))}
              multiline
              helper={`${info.description.length}/${DESCRIPTION_MAX}`}
            />
          </View>
        </Section>
      ) : null}
      {tab === "about" ? (
        <Section title="What you offer" help={OFFER_HELP}>
          <View className="flex-row flex-wrap gap-2">
            {AMENITIES.map(([key, label, icon]) => {
              const on = amenities.includes(key);
              return (
                <Button
                  key={key}
                  size="sm"
                  variant={on ? "default" : "outline"}
                  className="h-9 px-3"
                  onPress={() => setAmenities((list) => (on ? list.filter((a) => a !== key) : [...list, key]))}
                  accessibilityState={{ selected: on }}
                >
                  <Icon name={on ? "checkmark" : icon} size={14} color={on ? colors.onPrimary : colors.text} />
                  <Text className="text-xs">{label}</Text>
                </Button>
              );
            })}
            {custom.map((label) => (
              <Button
                key={label}
                size="sm"
                className="h-9 px-3"
                onPress={() => {
                  setCustom((list) => list.filter((c) => c !== label));
                  setAmenities((list) => list.filter((a) => a !== label));
                }}
                accessibilityState={{ selected: true }}
                accessibilityLabel={`${label}. Tap to remove`}
              >
                <Icon name="checkmark" size={14} color={colors.onPrimary} />
                <Text className="text-xs">{label}</Text>
              </Button>
            ))}
          </View>
          <Button variant="secondary" size="sm" className="self-start mt-4" onPress={() => setCustomOpen(true)}>
            <Icon name="add" size={16} color={colors.primaryDeep} />
            <Text>Add your own</Text>
          </Button>
        </Section>
      ) : null}

      {/* Contact, with the connected social accounts (managed under Marketing → Social Media). */}
      {tab === "contact" ? (
        <Section title="Contact">
          <View className="gap-4">
            <Field label="Phone" hint="(212) 555-0199" value={info.phone} onChangeText={set("phone")} keyboardType="phone-pad" error={show("phone")} />
            <Field label="Email" hint="hello@yourbusiness.com" value={info.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" error={show("email")} />
            <Field label="Website" hint="yourbusiness.com" value={info.website} onChangeText={set("website")} keyboardType="url" autoCapitalize="none" error={show("website")} />
          </View>
        </Section>
      ) : null}
      {tab === "contact" ? (
        <Section title="Social accounts" action={<LinkButton label="Manage" onPress={() => navigation.getParent()?.navigate("Marketing", { screen: "Social", initial: false })} />}>
          {connectedSocials.length === 0 ? (
            <EmptyState icon="share-social-outline" title="No accounts connected" />
          ) : (
            connectedSocials.map((a, i) => (
              <ListRow key={a.platform} tile={<PlatformIcon platform={a.platform} size={22} />} title={platformLabel(a.platform)} subtitle={a.handle} last={i === connectedSocials.length - 1} />
            ))
          )}
        </Section>
      ) : null}

      {/* Opening hours — per location; pick which one when there is more than one */}
      {tab === "hours" ? (
        <Section title="Opening hours" action={<LinkButton label="Same every day" onPress={sameHoursEveryDay} />}>
          {locations.length > 1 ? (
            <View className="mb-3">
              <Chips options={locations.map((l) => [l.id, l.name.split(" · ").pop() ?? l.name] as const)} value={hoursLoc?.id ?? ""} onChange={setHoursLocId} />
            </View>
          ) : null}
          <View>
            {hours.map((h, i) => (
              <View key={h.day} className={cn("flex-row items-center py-2.5", i < hours.length - 1 && "border-b border-border")}>
                <View className="w-14">
                  <Text className="font-semibold">{h.day.slice(0, 3)}</Text>
                  {h.day === TODAY ? <Text className="text-[10px] font-bold text-primaryDeep">TODAY</Text> : null}
                </View>
                {h.closed ? (
                  <Text className="flex-1 text-sm text-textMuted">Closed</Text>
                ) : (
                  <View className="flex-1 flex-row items-center gap-1.5 pr-3">
                    <Button variant="secondary" size="sm" className="h-8 px-2.5" onPress={() => setTimeFor({ day: h.day, edge: "open" })} accessibilityLabel={`${h.day} opens ${h.open}. Change`}>
                      <Text className="text-xs">{h.open}</Text>
                    </Button>
                    <Text className="text-textMuted">–</Text>
                    <Button variant="secondary" size="sm" className="h-8 px-2.5" onPress={() => setTimeFor({ day: h.day, edge: "close" })} accessibilityLabel={`${h.day} closes ${h.close}. Change`}>
                      <Text className="text-xs">{h.close}</Text>
                    </Button>
                  </View>
                )}
                <Toggle value={!h.closed} onValueChange={(open) => setDay(h.day, { closed: !open, open: h.open ?? "5:00 PM", close: h.close ?? "10:00 PM" })} label={`Open on ${h.day}`} />
              </View>
            ))}
          </View>
        </Section>
      ) : null}
      {tab === "hours" ? (
        <Section title="Special days" action={<LinkButton label="Add" onPress={() => setSpecial(emptySpecial())} />}>
          {hoursLoc && hoursLoc.special.length > 0 ? (
            <View>
              {hoursLoc.special.map((d, i) => (
                <View key={d.id} className={cn("flex-row items-center py-2.5", i < hoursLoc.special.length - 1 && "border-b border-border")}>
                  <View className="flex-1">
                    <Text className="font-semibold">{d.label || formatDate(d.date)}</Text>
                    <Text className="text-xs text-textMuted">
                      {formatDate(d.date)} · {d.closed ? "Closed" : `${d.open} – ${d.close}`}
                    </Text>
                  </View>
                  <Button variant="ghost" size="sm" className="h-8 px-2.5" onPress={() => setSpecial(d)} accessibilityLabel={`Edit ${d.label || formatDate(d.date)}`}>
                    <Text className="text-xs">Edit</Text>
                  </Button>
                  <Button variant="ghost" size="icon" className="w-8 h-8" onPress={() => removeSpecial(d)} accessibilityLabel={`Remove ${d.label || formatDate(d.date)}`}>
                    <Icon name="close" size={18} color={colors.textMuted} />
                  </Button>
                </View>
              ))}
            </View>
          ) : (
            <EmptyState icon="calendar-outline" title="No special hours" detail="Add a holiday closure or a one-off late night." />
          )}
        </Section>
      ) : null}

      {/* Locations — the address lives on each branch, not on the business */}
      {tab === "locations" ? (
        <Section title="Locations" count={locations.length} action={<LinkButton label="Add" onPress={() => openLocation()} />}>
          {locations.map((b, i) => (
            <ListRow
              key={b.id}
              icon="location-outline"
              title={b.name}
              subtitle={b.address}
              right={b.isMain ? <Badge label="Main" tone="accent" /> : undefined}
              onPress={() => openLocation(b)}
              last={i === locations.length - 1}
            />
          ))}
        </Section>
      ) : null}

      <Button size="lg" onPress={save} disabled={!dirty}>
        <Icon name={dirty ? "checkmark" : "checkmark-done"} size={18} color={colors.onPrimary} />
        <Text>{dirty ? "Save changes" : "All changes saved"}</Text>
      </Button>

      {/* Sheets */}
      <BottomSheet
        visible={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Add your own"
        footer={
          <Button
            disabled={!customText.trim() || customExists}
            onPress={() => {
              const label = customText.trim();
              setCustom((list) => [...list, label]);
              setAmenities((list) => [...list, label]);
              setCustomText("");
              setCustomOpen(false);
              toast.success(`${label} added`, "It shows on your profile once you save.");
            }}
          >
            <Text>Add</Text>
          </Button>
        }
      >
        <Field
          label="What you offer"
          hint="e.g. Live music on Fridays"
          value={customText}
          onChangeText={(v) => setCustomText(v.slice(0, 32))}
          error={customExists ? "You already have that one." : null}
          helper={`${customText.length}/32`}
          autoFocus
        />
      </BottomSheet>
      <PickerSheet
        visible={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        title="Category"
        options={[
          ...CATEGORIES.map((c) => ({ key: c as string, label: c })),
          { key: CUSTOM_CATEGORY, label: info.category && !isPresetCategory ? `Something else · ${info.category}` : "Something else", icon: "create-outline" as const },
        ]}
        value={isPresetCategory ? info.category : info.category ? CUSTOM_CATEGORY : null}
        onSelect={(c) => {
          setCategoryOpen(false);
          if (c === CUSTOM_CATEGORY) {
            setCategoryText(isPresetCategory ? "" : info.category);
            setCategoryCustomOpen(true);
          } else set("category")(c);
        }}
      />

      <BottomSheet
        visible={categoryCustomOpen}
        onClose={() => setCategoryCustomOpen(false)}
        title="Something else"
        footer={
          <Button
            disabled={!categoryText.trim()}
            onPress={() => {
              set("category")(categoryText.trim());
              setCategoryCustomOpen(false);
            }}
          >
            <Text>Use this</Text>
          </Button>
        }
      >
        <Field label="Business type" hint="e.g. Tattoo studio" value={categoryText} onChangeText={(v) => setCategoryText(v.slice(0, 32))} helper={`${categoryText.length}/32`} autoFocus />
      </BottomSheet>

      {/* Add / edit a location */}
      <BottomSheet
        visible={locSheet.open}
        onClose={() => setLocSheet({ open: false })}
        title={locSheet.loc ? "Edit location" : "New location"}
        footer={
          // One row: Remove as a quiet text action on the left, Save at its normal size on the right.
          <View className="flex-row items-center justify-between gap-3">
            {locSheet.loc && !locSheet.loc.isMain && locations.length > 1 ? (
              <Button variant="ghost" className="px-3 gap-1.5" onPress={() => removeLocation(locSheet.loc!)} accessibilityLabel="Remove location">
                <Icon name="trash-outline" size={16} color={colors.coral} />
                <Text className="text-coral">Remove</Text>
              </Button>
            ) : (
              <View />
            )}
            <Button onPress={saveLocation} disabled={!locName.trim() || !locAddress.trim()}>
              <Text>{locSheet.loc ? "Save location" : "Add location"}</Text>
            </Button>
          </View>
        }
      >
        <View className="gap-4">
          <Field label="Name" hint="e.g. Tang Sushie · Williamsburg" value={locName} onChangeText={setLocName} />
          <Field label="Address" hint="Street, city" value={locAddress} onChangeText={setLocAddress} />
          {locSheet.loc?.isMain ? (
            <View className="flex-row">
              <Badge label="Main location" tone="accent" />
            </View>
          ) : (
            <SwitchRow title="Make this the main location" value={locMain} onValueChange={setLocMain} last />
          )}
        </View>
      </BottomSheet>

      {/* Add / edit a special day; its date and time pickers stack inside (iOS shows one modal tree) */}
      <BottomSheet
        visible={!!special}
        onClose={() => setSpecial(null)}
        title={special?.id ? "Edit special day" : "Special day"}
        subtitle={hoursLoc && locations.length > 1 ? hoursLoc.name : undefined}
        footer={
          <Button onPress={saveSpecial} disabled={!special || (!special.closed && (!special.open || !special.close))}>
            <Text>Save</Text>
          </Button>
        }
      >
        {special ? (
          <View className="gap-2">
            <SelectField label="Date" value={formatDate(special.date)} onPress={() => setSpecialDateOpen(true)} />
            <Field label="Name" hint="e.g. Christmas Eve" value={special.label} onChangeText={(v) => setSpecial({ ...special, label: v.slice(0, 32) })} />
            <SwitchRow title="Closed all day" value={special.closed} onValueChange={(closed) => setSpecial({ ...special, closed })} last />
            {!special.closed ? (
              <View className="flex-row gap-3">
                <View className="flex-1">
                  <SelectField label="Opens" value={special.open} onPress={() => setSpecialTimeFor("open")} />
                </View>
                <View className="flex-1">
                  <SelectField label="Closes" value={special.close} onPress={() => setSpecialTimeFor("close")} />
                </View>
              </View>
            ) : null}
            <DatePickerSheet
              visible={specialDateOpen}
              onClose={() => setSpecialDateOpen(false)}
              title="Which day?"
              value={special.date}
              minDate={isoDate(new Date())}
              onSelect={(date) => setSpecial({ ...special, date })}
            />
            <TimePickerSheet
              visible={specialTimeFor !== null}
              onClose={() => setSpecialTimeFor(null)}
              title={specialTimeFor === "close" ? "Closes at" : "Opens at"}
              value={Math.max(0, minutesOf((specialTimeFor === "close" ? special.close : special.open) ?? "5:00 PM"))}
              onSelect={(mins) => specialTimeFor && setSpecial({ ...special, [specialTimeFor]: formatMinutes(mins) })}
            />
          </View>
        ) : null}
      </BottomSheet>

      <TimePickerSheet
        visible={!!timeFor}
        onClose={() => setTimeFor(null)}
        title={timeFor ? `${locations.length > 1 && hoursLoc ? `${hoursLoc.name.split(" · ").pop()} · ` : ""}${timeFor.day} · ${timeFor.edge === "open" ? "opens" : "closes"}` : ""}
        value={(() => {
          const h = hours.find((x) => x.day === timeFor?.day);
          const t = timeFor?.edge === "open" ? h?.open : h?.close;
          return t ? Math.max(0, minutesOf(t)) : 17 * 60;
        })()}
        onSelect={(mins) => {
          if (timeFor) setDay(timeFor.day, { [timeFor.edge]: formatMinutes(mins) });
        }}
      />
    </Screen>
  );
}

// What the ⓘ next to "What you offer" explains.
const OFFER_HELP: HelpItem[] = [
  { title: "Shown on your profile", text: "Customers see these as badges on your page in the Sparkr app, under your name and rating, so they know before they visit." },
  { title: "They power the filters", text: "When customers browse Discover and the map they can filter by things like outdoor seating, reservations or wheelchair access. Only businesses that have ticked one show up for it." },
  { title: "Only tick what's true", text: "Pick everything you genuinely offer and nothing you don't — a wrong badge is the fastest way to a bad review." },
];
