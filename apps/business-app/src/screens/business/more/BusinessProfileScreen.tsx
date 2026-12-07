import React, { useMemo, useRef, useState } from "react";
import { Image, ScrollView, Switch, View, type ImageSourcePropType } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBranches, mockBusiness, mockOpeningHours, type OpeningHours } from "@sparkr/shared";
import {
  Avatar,
  Badge,
  Button,
  Card,
  LinkButton,
  ListCard,
  ListRow,
  notYet,
  ProgressBar,
  Screen,
  Section,
  Text,
} from "../../../components/business/kit";
import Field from "../../../components/business/Field";
import MapPreview from "../../../components/business/map/MapPreview";
import { PickerSheet, SelectField } from "../../../components/business/Picker";
import { formatMinutes, TimePickerSheet } from "../../../components/business/DateTimeSheets";
import { minutesOf } from "../../../components/business/marketing/plannerDates";
import { useToast } from "../../../components/business/Toast";
import { pickMedia } from "../../../lib/media";
import { SAMPLE_PHOTOS } from "../../../lib/sampleMedia";
import { cn } from "../../../lib/utils";

// Customer-facing business profile (slide 38). The top card is the profile as customers see
// it (cover, logo, name, category · price · rating); below it a strength meter lists what is
// still missing, then the gallery, the details, location, opening hours and branches. Photos
// are picked from the device; everything else is screen state until the backend lands.
// Save only lights up once something changed, and checks contact details first.

const PRICE_RANGES = [
  ["$", "Under $15"],
  ["$$", "$15–30"],
  ["$$$", "$30–60"],
  ["$$$$", "$60+"],
] as const;

const CATEGORIES = [
  "Japanese · Sushi",
  "Japanese · Ramen",
  "Chinese",
  "Korean",
  "Thai",
  "Vietnamese",
  "Italian",
  "American",
  "Café & bakery",
  "Bar & lounge",
] as const;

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
type Amenity = (typeof AMENITIES)[number][0];

const DESCRIPTION_MAX = 300;
const TODAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][new Date().getDay()];

type Photo = { id: string; source: ImageSourcePropType };
type Info = { name: string; category: string; phone: string; email: string; website: string; instagram: string; address: string; description: string };

const initialInfo: Info = {
  name: mockBusiness.name,
  category: mockBusiness.cuisine ?? "",
  phone: mockBusiness.phone,
  email: mockBusiness.email,
  website: mockBusiness.website,
  instagram: "@tangsushie",
  address: `${mockBusiness.address}, ${mockBusiness.city}`,
  description: mockBusiness.description,
};
const initialGallery: Photo[] = SAMPLE_PHOTOS.slice(0, 3).map((source, i) => ({ id: `ph_${i}`, source }));

export default function BusinessProfileScreen() {
  const toast = useToast();

  const [info, setInfo] = useState<Info>(initialInfo);
  const [price, setPrice] = useState(mockBusiness.priceRange);
  const [amenities, setAmenities] = useState<Amenity[]>(["reservations", "walkins", "takeout", "groups"]);
  const [hours, setHours] = useState<OpeningHours[]>(mockOpeningHours);
  const [cover, setCover] = useState<ImageSourcePropType | null>(SAMPLE_PHOTOS[0]);
  const [logo, setLogo] = useState<string | null>(null);
  const [gallery, setGallery] = useState<Photo[]>(initialGallery);

  const [categoryOpen, setCategoryOpen] = useState(false);
  const [photoFor, setPhotoFor] = useState<Photo | null>(null);
  const [timeFor, setTimeFor] = useState<{ day: string; edge: "open" | "close" } | null>(null);
  const [touched, setTouched] = useState(false);

  // Unsaved-change tracking: compare against what was last saved.
  const snapshot = () => JSON.stringify({ info, price, amenities, hours, cover, logo, gallery: gallery.map((g) => g.id) });
  const saved = useRef(snapshot());
  const dirty = snapshot() !== saved.current;

  const set = (k: keyof Info) => (v: string) => setInfo((p) => ({ ...p, [k]: v }));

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
      { label: "Add your website", done: !!info.website.trim() },
      { label: "Set opening hours", done: hours.some((h) => !h.closed) },
    ],
    [logo, cover, gallery.length, info.description, info.website, amenities.length, hours]
  );
  const done = checks.filter((c) => c.done).length;
  const pct = Math.round((done / checks.length) * 100);
  const todo = checks.filter((c) => !c.done);

  const today = hours.find((h) => h.day === TODAY);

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

  const setDay = (day: string, patch: Partial<OpeningHours>) => setHours((list) => list.map((h) => (h.day === day ? { ...h, ...patch } : h)));

  const sameHoursEveryDay = () => {
    const first = hours.find((h) => !h.closed);
    if (!first) return;
    setHours((list) => list.map((h) => (h.closed ? h : { ...h, open: first.open, close: first.close })));
    toast.show(`Every open day now ${first.open} – ${first.close}`, "neutral");
  };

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
    <Screen
      jumpLinks={[{ key: "photos", label: "Photos", icon: "images-outline" }, { key: "about", label: "About", icon: "information-circle-outline" }, { key: "offer", label: "What you offer", icon: "pricetags-outline" }, { key: "contact", label: "Contact", icon: "location-outline" }, { key: "hours", label: "Hours", icon: "time-outline" }, { key: "branches", label: "Branches", icon: "storefront-outline" }]}
      hero={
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
              <View className="flex-1" />
              <Button variant="outline" size="sm" className="h-8 px-3 mb-1" onPress={() => notYet("Preview as a customer", "Opens your profile exactly as it shows in the Sparkr customer app.")}>
                <Ionicons name="eye-outline" size={14} color={colors.primaryDeep} />
                <Text className="text-xs">Preview</Text>
              </Button>
            </View>
            <Text className="text-xl font-extrabold mt-2" numberOfLines={1}>
              {info.name || "Your business"}
            </Text>
            <View className="flex-row items-center flex-wrap gap-x-1.5 mt-0.5">
              <Text className="text-[13px] text-textMuted">{info.category || "Category"}</Text>
              <Text className="text-[13px] text-textMuted">·</Text>
              <Text className="text-[13px] text-textMuted">{price}</Text>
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
      }
    >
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
      <Section id="photos" title="Photos" subtitle="Shown on your profile. The first photo leads." count={gallery.length}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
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
          <View>
            <Text className="text-xs font-medium text-textMuted mb-2">Price range</Text>
            <View className="flex-row gap-2">
              {PRICE_RANGES.map(([p, note]) => {
                const on = price === p;
                return (
                  <Button
                    key={p}
                    variant={on ? "default" : "outline"}
                    className="flex-1 h-auto py-2 flex-col gap-0"
                    onPress={() => setPrice(p)}
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${p}, ${note} per person`}
                  >
                    <Text className="font-bold">{p}</Text>
                    <Text className={cn("text-[10px]", on ? "text-white/80" : "text-textMuted")}>{note}</Text>
                  </Button>
                );
              })}
            </View>
            <Text className="text-xs text-textMuted mt-2">Per person, before drinks.</Text>
          </View>
        </View>
      </Section>

      {/* What you offer */}
      <Section id="offer" title="What you offer" subtitle="Customers can filter by these.">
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
        </View>
      </Section>

      {/* Contact & location */}
      <Section id="contact" title="Contact & location">
        <View className="gap-4">
          <Field label="Address" hint="Street, city" value={info.address} onChangeText={set("address")} />
          {info.address.trim() ? <MapPreview address={info.address} height={150} /> : null}
          <Field label="Phone" hint="(212) 555-0199" value={info.phone} onChangeText={set("phone")} keyboardType="phone-pad" error={show("phone")} />
          <Field label="Email" hint="hello@yourbusiness.com" value={info.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" error={show("email")} />
          <Field label="Website" hint="yourbusiness.com" value={info.website} onChangeText={set("website")} keyboardType="url" autoCapitalize="none" error={show("website")} />
          <Field label="Instagram" hint="@yourbusiness" value={info.instagram} onChangeText={set("instagram")} autoCapitalize="none" helper="Shown as a link on your profile." />
        </View>
      </Section>

      {/* Opening hours */}
      <Section id="hours" title="Opening hours" action={<LinkButton label="Same every day" onPress={sameHoursEveryDay} />}>
        <View>
          {hours.map((h, i) => (
            <View key={h.day} className={cn("flex-row items-center py-2.5", i < hours.length - 1 && "border-b border-border")}>
              <View className="w-[92px]">
                <Text className="font-semibold">{h.day.slice(0, 3)}</Text>
                {h.day === TODAY ? <Text className="text-[10px] font-bold text-primaryDeep">TODAY</Text> : null}
              </View>
              {h.closed ? (
                <Text className="flex-1 text-sm text-textMuted">Closed</Text>
              ) : (
                <View className="flex-1 flex-row items-center gap-1.5">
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
        <Text className="text-xs text-textMuted mt-2">Tap a time to change it. Holiday hours are coming soon.</Text>
      </Section>

      {/* Branches */}
      <Section id="branches" title="Branches" action={<LinkButton label="Add" onPress={() => notYet("Add branch")} />}>
        <ListCard>
          {mockBranches.map((b, i) => (
            <ListRow
              key={b.id}
              icon="location-outline"
              title={b.name}
              subtitle={b.address}
              right={b.isMain ? <Badge label="Main" tone="accent" /> : undefined}
              onPress={() => notYet(b.name)}
              last={i === mockBranches.length - 1}
            />
          ))}
        </ListCard>
        <Text className="text-xs text-textMuted mt-2">Campaigns and events are created per branch.</Text>
      </Section>

      <Button size="lg" onPress={save} disabled={!dirty}>
        <Ionicons name={dirty ? "checkmark" : "checkmark-done"} size={18} color={colors.onPrimary} />
        <Text>{dirty ? "Save changes" : "All changes saved"}</Text>
      </Button>

      {/* Sheets */}
      <PickerSheet
        visible={categoryOpen}
        onClose={() => setCategoryOpen(false)}
        title="Category"
        subtitle="How customers find you when they browse."
        options={CATEGORIES.map((c) => ({ key: c, label: c }))}
        value={info.category as (typeof CATEGORIES)[number]}
        onSelect={(c) => {
          set("category")(c);
          setCategoryOpen(false);
        }}
      />

      <PickerSheet
        visible={!!photoFor}
        onClose={() => setPhotoFor(null)}
        title="Photo"
        options={[
          { key: "lead", label: "Make lead photo", description: "Shows first on your profile.", icon: "star-outline" as const },
          { key: "cover", label: "Use as cover", description: "The wide photo at the top.", icon: "image-outline" as const },
          { key: "remove", label: "Remove photo", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={(k) => {
          const p = photoFor;
          setPhotoFor(null);
          if (!p) return;
          if (k === "lead") setGallery((g) => [p, ...g.filter((x) => x.id !== p.id)]);
          else if (k === "cover") {
            setCover(p.source);
            toast.show("Cover updated", "neutral");
          } else setGallery((g) => g.filter((x) => x.id !== p.id));
        }}
      />

      <TimePickerSheet
        visible={!!timeFor}
        onClose={() => setTimeFor(null)}
        title={timeFor ? `${timeFor.day} · ${timeFor.edge === "open" ? "opens" : "closes"}` : ""}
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
