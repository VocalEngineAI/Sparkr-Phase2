import React, { useMemo, useRef, useState } from "react";
import { Alert, Image, ScrollView, Switch, View, type ImageSourcePropType } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBranches, mockBusiness, mockOpeningHours, mockSocialAccounts, type OpeningHours } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chips,
  LinkButton,
  ListCard,
  ListRow,
  notYet,
  PlatformIcon,
  platformLabel,
  ProgressBar,
  Screen,
  Section,
  SwitchRow,
  Text,
  useHeaderButton,
  EmptyState,
} from "../../../components/business/kit";
import { BottomSheet } from "../../../components/business/BottomSheet";
import Field from "../../../components/business/Field";
import { PickerSheet, SelectField } from "../../../components/business/Picker";
import { DatePickerSheet, formatDate, formatMinutes, isoDate, TimePickerSheet } from "../../../components/business/DateTimeSheets";
import { minutesOf } from "../../../components/business/marketing/plannerDates";
import { useToast } from "../../../components/business/Toast";
import { pickMedia } from "../../../lib/media";
import { SAMPLE_PHOTOS } from "../../../lib/sampleMedia";
import { cn } from "../../../lib/utils";
import type { MoreScreenProps } from "../../../navigation/businessTypes";

// Customer-facing business profile (slide 38). The top card is the profile as customers see
// it (cover, logo, name, category · rating); below it a strength meter lists what is
// still missing, then the gallery, the optional menu & services pages, the details, contact,
// social accounts, opening hours (per location, with special days) and the locations. Photos
// are picked from the device; everything else is screen state until the backend lands.
// Save only lights up once something changed, and checks contact details first.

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

type Photo = { id: string; source: ImageSourcePropType };

/** A date that overrides the weekly hours: a holiday closure or a one-off late night. */
type SpecialDay = { id: string; date: string; label: string; closed: boolean; open?: string; close?: string };
/** Each branch carries its own address and hours; the main one is what the profile leads with. */
type Location = { id: string; name: string; address: string; isMain: boolean; hours: OpeningHours[]; special: SpecialDay[] };
type SpecialDraft = Omit<SpecialDay, "id"> & { id?: string };

const initialLocations: Location[] = mockBranches.map((b) => ({
  id: b.id,
  name: b.name,
  address: b.address,
  isMain: !!b.isMain,
  hours: mockOpeningHours,
  special: b.isMain
    ? [
        { id: "sp_1", date: "2026-12-24", label: "Christmas Eve", closed: false, open: "5:00 PM", close: "9:00 PM" },
        { id: "sp_2", date: "2026-12-25", label: "Christmas Day", closed: true },
      ]
    : [],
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
const initialGallery: Photo[] = SAMPLE_PHOTOS.slice(0, 3).map((source, i) => ({ id: `ph_${i}`, source }));

export default function BusinessProfileScreen({ navigation }: MoreScreenProps<"BusinessProfile">) {
  const toast = useToast();

  useHeaderButton(navigation, {
    label: "Preview",
    icon: "eye-outline",
    onPress: () => notYet("Preview as a customer", "Opens your profile exactly as it shows in the Sparkr customer app."),
  });

  const [info, setInfo] = useState<Info>(initialInfo);
  const [amenities, setAmenities] = useState<string[]>(["reservations", "walkins", "takeout", "groups"]);
  // Amenities the business typed itself (not in AMENITIES); untick one and it's gone.
  const [custom, setCustom] = useState<string[]>([]);
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState("");
  const [locations, setLocations] = useState<Location[]>(initialLocations);
  // Which location's hours the Opening hours section is editing.
  const [hoursLocId, setHoursLocId] = useState(initialLocations.find((l) => l.isMain)?.id ?? initialLocations[0]?.id ?? "");
  const [cover, setCover] = useState<ImageSourcePropType | null>(SAMPLE_PHOTOS[0]);
  const [logo, setLogo] = useState<string | null>(null);
  const [gallery, setGallery] = useState<Photo[]>(initialGallery);
  // Optional: photos of each menu / price-list page, shown on the customer profile.
  const [menu, setMenu] = useState<Photo[]>([]);
  const [menuFor, setMenuFor] = useState<Photo | null>(null);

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
  const [offerHelp, setOfferHelp] = useState(false);
  const [photoFor, setPhotoFor] = useState<Photo | null>(null);
  const [timeFor, setTimeFor] = useState<{ day: string; edge: "open" | "close" } | null>(null);
  const [touched, setTouched] = useState(false);

  const customExists = (() => {
    const t = customText.trim().toLowerCase();
    return !!t && (custom.some((c) => c.toLowerCase() === t) || AMENITIES.some(([, label]) => label.toLowerCase() === t));
  })();

  // Unsaved-change tracking: compare against what was last saved.
  const snapshot = () => JSON.stringify({ info, amenities, custom, locations, cover, logo, gallery: gallery.map((g) => g.id), menu: menu.map((m) => m.id) });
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
    const m = await pickMedia({ edit: true });
    if (m) setLogo(m.uri);
  };
  const changeCover = async () => {
    const m = await pickMedia({ edit: true });
    if (m) setCover({ uri: m.uri });
  };
  const addPhoto = async () => {
    const m = await pickMedia();
    if (m) setGallery((g) => [...g, { id: `ph_${Date.now()}`, source: { uri: m.uri } }]);
  };
  const addMenuPage = async () => {
    const m = await pickMedia();
    if (m) setMenu((list) => [...list, { id: `mn_${Date.now()}`, source: { uri: m.uri } }]);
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
      toast.error("Check the highlighted fields");
      return;
    }
    saved.current = snapshot();
    setTouched(false);
    toast.success("Profile saved", "Customers see the update in the app now.");
  };

  return (
    // The profile card is the first content block, floating over the band's bottom edge (the
    // Google screen's overlap); the chips and the rest of the page follow underneath.
    <Screen
      overlap
      jumpLinks={[{ key: "photos", label: "Photos", icon: "images-outline" }, { key: "menu", label: MENU_LABEL, icon: "reader-outline" }, { key: "about", label: "About", icon: "information-circle-outline" }, { key: "offer", label: "What you offer", icon: "pricetags-outline" }, { key: "contact", label: "Contact", icon: "call-outline" }, { key: "social", label: "Social", icon: "share-social-outline" }, { key: "hours", label: "Hours", icon: "time-outline" }, { key: "branches", label: "Locations", icon: "location-outline" }]}
    >
      <Card className="p-0 overflow-hidden">
        {/* Cover */}
        <View className="h-36 bg-primary items-center justify-center">
          {cover ? <Image source={cover} className="absolute inset-0 w-full h-full" resizeMode="cover" /> : <Ionicons name="image-outline" size={36} color={colors.primaryLight} />}
          <Button variant="secondary" size="sm" className="absolute right-3 top-3 h-8 px-3" onPress={changeCover}>
            <Ionicons name="camera-outline" size={14} color={colors.text} />
            <Text className="text-xs">{cover ? "Change cover" : "Add cover"}</Text>
          </Button>
        </View>

        {/* Logo + name, as customers see it */}
        <View className="px-4 pb-4">
          <View className="flex-row items-end -mt-9">
            <Button variant="ghost" className="h-auto p-0 rounded-full active:bg-transparent active:opacity-80" onPress={changeLogo} accessibilityLabel={logo ? "Change logo" : "Add logo"}>
              <View className="w-[76px] h-[76px] rounded-full bg-surface items-center justify-center" style={{ borderWidth: 4, borderColor: colors.surface }}>
                {logo ? <Image source={{ uri: logo }} className="w-full h-full rounded-full" /> : <Avatar name={info.name || "?"} size={68} />}
              </View>
              <View className="absolute right-0 bottom-0 w-7 h-7 rounded-full bg-primary items-center justify-center" style={{ borderWidth: 2, borderColor: colors.surface }}>
                <Ionicons name="camera" size={13} color={colors.onPrimary} />
              </View>
            </Button>
          </View>
          <Text className="text-xl font-extrabold mt-2" numberOfLines={1}>
            {info.name || "Your business"}
          </Text>
          <View className="flex-row items-center flex-wrap gap-x-1.5 mt-0.5">
            <Text className="text-[13px] text-textMuted">{info.category || "Category"}</Text>
            <Text className="text-[13px] text-textMuted">·</Text>
            <Ionicons name="star" size={12} color={colors.peach} />
            <Text className="text-[13px] text-textMuted">
              {mockBusiness.googleRating} ({mockBusiness.googleReviewCount})
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5 mt-1.5">
            <View className={cn("w-2 h-2 rounded-full", today?.closed ? "bg-coral" : "bg-green")} />
            <Text className="text-[13px] font-semibold">{today?.closed ? "Closed today" : `Open today ${today?.open} – ${today?.close}`}</Text>
          </View>
        </View>
      </Card>

      {/* Profile strength */}
      <View>
        <View className="flex-row items-center justify-between mb-2">
          <Text className="font-bold">Profile strength</Text>
          <Text className={cn("font-bold", pct === 100 ? "text-green" : "text-primaryDeep")}>{pct}%</Text>
        </View>
        <ProgressBar pct={pct} tone={pct === 100 ? "success" : "primary"} />
        <Text className="text-xs text-textMuted mt-2">
          {todo.length ? `Next: ${todo.slice(0, 2).map((t) => t.label.toLowerCase()).join(", ")}. Complete profiles get found more in the customer app.` : "Your profile is complete. Nice work!"}
        </Text>
      </View>

      {/* Gallery */}
      <Section id="photos" title="Photos">
        <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          <Button
            variant="ghost"
            className="h-[104px] w-[104px] flex-col gap-1 rounded-2xl p-0 bg-primaryTint active:bg-primaryTint active:opacity-80"
            style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.primaryDeep }}
            onPress={addPhoto}
            accessibilityLabel="Add a photo"
          >
            <Ionicons name="add" size={26} color={colors.primaryDeep} />
            <Text className="text-xs font-semibold text-primaryDeep">Add photo</Text>
          </Button>
          {gallery.map((p, i) => (
            <Button
              key={p.id}
              variant="ghost"
              className="h-[104px] w-[104px] p-0 rounded-2xl overflow-hidden active:bg-transparent active:opacity-80"
              onPress={() => setPhotoFor(p)}
              accessibilityLabel={`Photo ${i + 1}. Options`}
            >
              <Image source={p.source} className="absolute inset-0 w-full h-full" resizeMode="cover" />
              {i === 0 ? (
                <View className="absolute left-1.5 top-1.5 rounded-full px-2 py-0.5" style={{ backgroundColor: "rgba(31,42,72,0.6)" }}>
                  <Text className="text-white text-[10px] font-bold">Lead</Text>
                </View>
              ) : null}
            </Button>
          ))}
        </ScrollView>
      </Section>

      {/* Menu / price list — optional, one photo per page */}
      <Section id="menu" title={MENU_LABEL}>
        <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
          {menu.length < MENU_PAGE_MAX ? (
            <Button
              variant="ghost"
              className="h-[136px] w-[104px] flex-col gap-1 rounded-2xl p-0 bg-primaryTint active:bg-primaryTint active:opacity-80"
              style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.primaryDeep }}
              onPress={addMenuPage}
              accessibilityLabel={menu.length ? "Add a page" : `Add your ${MENU_LABEL.toLowerCase()}`}
            >
              <Ionicons name="add" size={26} color={colors.primaryDeep} />
              <Text className="text-xs font-semibold text-primaryDeep text-center px-2">{menu.length ? "Add page" : "Add a page"}</Text>
            </Button>
          ) : null}
          {menu.map((p, i) => (
            // Portrait tiles: a menu page is taller than it is wide.
            <Button
              key={p.id}
              variant="ghost"
              className="h-[136px] w-[104px] p-0 rounded-2xl overflow-hidden active:bg-transparent active:opacity-80"
              onPress={() => setMenuFor(p)}
              accessibilityLabel={`Page ${i + 1}. Options`}
            >
              <Image source={p.source} className="absolute inset-0 w-full h-full" resizeMode="cover" />
              <View className="absolute left-1.5 top-1.5 rounded-full px-2 py-0.5" style={{ backgroundColor: "rgba(31,42,72,0.6)" }}>
                <Text className="text-white text-[10px] font-bold">{i + 1}</Text>
              </View>
            </Button>
          ))}
        </ScrollView>
        <Text className="text-xs text-textMuted mt-2">
          {menu.length
            ? `${menu.length} ${menu.length === 1 ? "page" : "pages"} · customers flip through them on your profile.`
            : `A photo of each page of your menu or service list. Customers see it on your profile; skip it if you don't have one.`}
        </Text>
      </Section>

      {/* About */}
      <Section id="about" title="About">
        <View className="gap-4">
          <Field label="Business name" hint="e.g. Tang Sushie" value={info.name} onChangeText={set("name")} error={show("name")} />
          <SelectField label="Category" value={info.category} placeholder="Category" onPress={() => setCategoryOpen(true)} />
          <Field
            label="Description"
            hint="What makes you worth a visit? Customers read this first."
            value={info.description}
            onChangeText={(v) => set("description")(v.slice(0, DESCRIPTION_MAX))}
            multiline
            helper={`${info.description.length}/${DESCRIPTION_MAX}`}
          />
        </View>
      </Section>

      {/* What you offer */}
      <Section
        id="offer"
        title="What you offer"
        action={
          <Button variant="ghost" size="icon" className="w-8 h-8 -mr-1" onPress={() => setOfferHelp(true)} accessibilityLabel="What these are for">
            <Ionicons name="information-circle-outline" size={22} color={colors.textMuted} />
          </Button>
        }
      >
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
                <Ionicons name={on ? "checkmark" : icon} size={14} color={on ? colors.onPrimary : colors.primaryDeep} />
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
              <Ionicons name="checkmark" size={14} color={colors.onPrimary} />
              <Text className="text-xs">{label}</Text>
            </Button>
          ))}
        </View>
        {/* Full-width dashed tile, like "Add photo", so it reads as its own action. */}
        <Button
          variant="ghost"
          className="h-12 w-full rounded-card gap-2 mt-5 bg-primaryTint active:bg-primaryTint active:opacity-80"
          style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.primaryDeep }}
          onPress={() => setCustomOpen(true)}
          accessibilityLabel="Add your own"
        >
          <Ionicons name="add-circle-outline" size={20} color={colors.primaryDeep} />
          <Text className="font-semibold text-primaryDeep">Add your own</Text>
        </Button>
      </Section>

      {/* Contact */}
      <Section id="contact" title="Contact">
        <View className="gap-4">
          <Field label="Phone" hint="(212) 555-0199" value={info.phone} onChangeText={set("phone")} keyboardType="phone-pad" error={show("phone")} />
          <Field label="Email" hint="hello@yourbusiness.com" value={info.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" error={show("email")} />
          <Field label="Website" hint="yourbusiness.com" value={info.website} onChangeText={set("website")} keyboardType="url" autoCapitalize="none" error={show("website")} />
        </View>
      </Section>

      {/* Social accounts — read-only here; connecting and disconnecting happens on the Social
          media screen, which is what the "Manage" link opens. */}
      <Section
        id="social"
        title="Social accounts"
        action={<LinkButton label="Manage" onPress={() => navigation.getParent()?.navigate("Marketing", { screen: "Social", initial: false })} />}
      >
        {connectedSocials.length === 0 ? (
          <EmptyState icon="share-social-outline" title="No accounts connected" detail="Connect them under Marketing → Social Media and they show here." />
        ) : (
          <ListCard>
            {connectedSocials.map((a, i) => (
              <View key={a.platform} className={`flex-row items-center py-3 ${i < connectedSocials.length - 1 ? "border-b border-border" : ""}`}>
                <View className="w-9 items-center mr-3">
                  <PlatformIcon platform={a.platform} size={22} />
                </View>
                <View className="flex-1">
                  <Text className="font-semibold">{platformLabel(a.platform)}</Text>
                  <Text className="text-sm text-textMuted">{a.handle}</Text>
                </View>
              </View>
            ))}
          </ListCard>
        )}
      </Section>

      {/* Opening hours — per location; pick which one when there is more than one */}
      <Section id="hours" title="Opening hours" action={<LinkButton label="Same every day" onPress={sameHoursEveryDay} />}>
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
              <Switch
                value={!h.closed}
                onValueChange={(open) => setDay(h.day, { closed: !open, open: h.open ?? "5:00 PM", close: h.close ?? "10:00 PM" })}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
                ios_backgroundColor={colors.border}
                accessibilityLabel={`Open on ${h.day}`}
              />
            </View>
          ))}
        </View>

        {/* Special days: holidays and one-offs that override the weekly hours above */}
        <View className="flex-row items-center justify-between mt-5 mb-1">
          <Text className="font-bold">Special days</Text>
          <LinkButton label="Add" onPress={() => setSpecial(emptySpecial())} />
        </View>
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
                  <Ionicons name="close" size={18} color={colors.textMuted} />
                </Button>
              </View>
            ))}
          </View>
        ) : (
          <EmptyState icon="calendar-outline" title="No special hours" detail="Add a holiday closure or a one-off late night." />
        )}
        <Text className="text-xs text-textMuted mt-2">Special days override the weekly hours on that date.</Text>
      </Section>

      {/* Locations — the address lives on each branch, not on the business */}
      <Section id="branches" title="Locations" action={<LinkButton label="Add" onPress={() => openLocation()} />}>
        <ListCard>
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
        </ListCard>
        <Text className="text-xs text-textMuted mt-2">Customers see every location on your profile and the map. Campaigns and events are created per location.</Text>
      </Section>

      <Button size="lg" onPress={save} disabled={!dirty}>
        <Ionicons name={dirty ? "checkmark" : "checkmark-done"} size={18} color={colors.onPrimary} />
        <Text>{dirty ? "Save changes" : "All changes saved"}</Text>
      </Button>

      {/* Sheets */}
      <OfferHelpSheet visible={offerHelp} onClose={() => setOfferHelp(false)} />
      <BottomSheet
        visible={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Add your own"
        subtitle="Something you offer that isn't in the list"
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
          helper={`${customText.length}/32 · Keep it short, it shows as a badge.`}
          autoFocus
        />
      </BottomSheet>
      <PickerSheet
        visible={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        title="Category"
        subtitle="How customers find you when they browse."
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
        subtitle="What kind of business are you?"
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
        subtitle={locSheet.loc ? undefined : "It starts with your main location's hours; change them under Opening hours."}
        footer={
          // One row: Remove as a quiet text action on the left, Save at its normal size on the right.
          <View className="flex-row items-center justify-between gap-3">
            {locSheet.loc && !locSheet.loc.isMain && locations.length > 1 ? (
              <Button variant="ghost" className="px-3 gap-1.5" onPress={() => removeLocation(locSheet.loc!)} accessibilityLabel="Remove location">
                <Ionicons name="trash-outline" size={16} color={colors.coral} />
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
            <Text className="text-xs text-textMuted">This is your main location — the one your profile leads with.</Text>
          ) : (
            <SwitchRow title="Make this the main location" description="Shown first on your profile and the map" value={locMain} onValueChange={setLocMain} last />
          )}
        </View>
      </BottomSheet>

      {/* Add / edit a special day; its date and time pickers stack inside (iOS shows one modal tree) */}
      <BottomSheet
        visible={!!special}
        onClose={() => setSpecial(null)}
        title={special?.id ? "Edit special day" : "Special day"}
        subtitle={hoursLoc && locations.length > 1 ? hoursLoc.name : "Overrides the weekly hours on that date"}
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

      <PickerSheet
        visible={!!photoFor}
        onClose={() => setPhotoFor(null)}
        title="Photo"
        options={[
          { key: "lead", label: "Make lead photo", icon: "star-outline" as const },
          { key: "cover", label: "Use as cover", icon: "image-outline" as const },
          { key: "remove", label: "Remove photo", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = photoFor;
          setPhotoFor(null);
          if (!p) return;
          if (k === "lead") {
            setGallery((g) => [p, ...g.filter((x) => x.id !== p.id)]);
            toast.success("Lead photo updated", "It shows first on your profile.");
          } else if (k === "cover") {
            setCover(p.source);
            toast.success("Cover updated");
          } else
            Alert.alert("Remove this photo?", "It comes off your profile. The original stays on your phone.", [
              { text: "Keep", style: "cancel" },
              {
                text: "Remove",
                style: "destructive",
                onPress: () => {
                  setGallery((g) => g.filter((x) => x.id !== p.id));
                  toast.info("Photo removed");
                },
              },
            ]);
        }}
      />

      <PickerSheet
        visible={!!menuFor}
        onClose={() => setMenuFor(null)}
        title={menuFor ? `Page ${menu.findIndex((m) => m.id === menuFor.id) + 1}` : "Page"}
        options={[
          { key: "first", label: "Move to front", icon: "arrow-up-outline" as const },
          { key: "replace", label: "Replace photo", icon: "camera-outline" as const },
          { key: "remove", label: "Remove page", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={async (k) => {
          const p = menuFor;
          setMenuFor(null);
          if (!p) return;
          if (k === "first") {
            setMenu((list) => [p, ...list.filter((x) => x.id !== p.id)]);
            toast.success("Moved to page 1");
          } else if (k === "replace") {
            const m = await pickMedia();
            if (m) {
              setMenu((list) => list.map((x) => (x.id === p.id ? { ...x, source: { uri: m.uri } } : x)));
              toast.success("Page replaced");
            }
          } else
            Alert.alert("Remove this menu page?", "Customers no longer see it on your profile.", [
              { text: "Keep", style: "cancel" },
              {
                text: "Remove",
                style: "destructive",
                onPress: () => {
                  setMenu((list) => list.filter((x) => x.id !== p.id));
                  toast.info("Page removed");
                },
              },
            ]);
        }}
      />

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
const OFFER_HELP: { title: string; text: string }[] = [
  { title: "Shown on your profile", text: "Customers see these as badges on your page in the Sparkr app, under your name and rating, so they know before they visit." },
  { title: "They power the filters", text: "When customers browse Discover and the map they can filter by things like outdoor seating, reservations or wheelchair access. Only businesses that have ticked one show up for it." },
  { title: "Only tick what's true", text: "Pick everything you genuinely offer and nothing you don't — a wrong badge is the fastest way to a bad review." },
];

function OfferHelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="What you offer" subtitle="How this section works">
      <View className="pb-3">
        {OFFER_HELP.map((h, i) => (
          <View key={h.title} className={`py-3.5${i > 0 ? " border-t border-border" : ""}`}>
            <Text className="font-bold">{h.title}</Text>
            <Text className="text-sm text-textMuted mt-0.5 leading-5">{h.text}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}
