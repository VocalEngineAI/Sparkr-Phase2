import React, { useState } from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { DatePickerSheet } from "@sparkr/ui/components/DateTimeSheets";
import Field from "@sparkr/ui/components/Field";
import { SelectField } from "@sparkr/ui/components/Picker";
import { Avatar, Button, Icon, notYet, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { useCustomer } from "../../context/CustomerContext";
import { isoDay, parseDay } from "../../lib/format";
import { pickPhoto } from "../../lib/media";
import { useAppNavigation } from "../../navigation/types";

// The one Sparkr account (Feature 17): the details every business sees when the customer joins
// with one tap. The birthday drives birthday offers, so it's a date, not free text.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fullDate(iso: string) {
  return iso ? parseDay(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
}

export default function AccountScreen() {
  const nav = useAppNavigation();
  const { profile, updateProfile } = useCustomer();
  const toast = useToast();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [city, setCity] = useState(profile.city);
  const [birthday, setBirthday] = useState(profile.birthday);
  const [photoUri, setPhotoUri] = useState(profile.photoUri);
  const [picking, setPicking] = useState(false);
  const [tried, setTried] = useState(false);

  const errors = {
    name: !name.trim() ? "Enter your name" : undefined,
    email: !EMAIL.test(email.trim()) ? "Enter a valid email" : undefined,
    phone: phone.replace(/\D/g, "").length < 10 ? "Enter a 10-digit number" : undefined,
  };
  const valid = !errors.name && !errors.email && !errors.phone;

  const save = () => {
    setTried(true);
    if (!valid) return;
    updateProfile({ name: name.trim(), email: email.trim(), phone: phone.trim(), city: city.trim(), birthday, photoUri });
    toast.success("Account saved");
    nav.goBack();
  };

  return (
    // The short blue tail every stack screen has under the header (back arrow included); the
    // photo sits on the page, not in the band.
    <Screen flat>
      <View className="flex-row items-center">
        <Avatar name={name || "?"} uri={photoUri} size={72} tone="accent" />
        <Button
          variant="secondary"
          size="sm"
          className="ml-4"
          onPress={async () => {
            const uri = await pickPhoto({ square: true });
            if (uri) setPhotoUri(uri);
          }}
        >
          <Icon name="camera-outline" size={16} color={colors.primaryDeep} />
          <Text>{photoUri ? "Change photo" : "Add photo"}</Text>
        </Button>
      </View>

      <Section title="Your details">
        <View className="gap-5">
          <Field label="Full name" value={name} onChangeText={setName} autoCapitalize="words" error={tried ? errors.name : undefined} />
          <Field label="Email" hint="name@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={tried ? errors.email : undefined} />
          <Field label="Mobile" hint="(212) 555-0142" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={tried ? errors.phone : undefined} />
          <Field label="City" hint="e.g. New York" value={city} onChangeText={setCity} />
          <SelectField label="Birthday" value={fullDate(birthday)} onPress={() => setPicking(true)} />
        </View>
      </Section>

      {/* Change password and Save side by side, the same size. */}
      <View className="flex-row gap-3">
        <Button variant="outline" className="flex-1" onPress={() => notYet("Change password", "Sends a reset link to your email once accounts are on the backend.")}>
          <Text>Change password</Text>
        </Button>
        <Button className="flex-1" onPress={save}>
          <Text className="font-bold">Save</Text>
        </Button>
      </View>

      <DatePickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Birthday"
        value={birthday || "2000-01-01"}
        maxDate={isoDay(new Date())}
        onSelect={(d) => {
          setBirthday(d);
          setPicking(false);
        }}
      />
    </Screen>
  );
}
