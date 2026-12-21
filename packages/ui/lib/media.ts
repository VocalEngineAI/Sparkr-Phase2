import { Alert, Linking } from "react-native";
import * as ImagePicker from "expo-image-picker";

// One place for "pick a photo or video" so every app behaves the same: ask for permission,
// explain if it's denied (with a way to Settings), and hand back the local URI, or null when
// the user backs out. Uploads come with the backend; until then the local URI is shown
// straight back in the UI. `PhotoField` / `PhotoStrip` (components/PhotoPicker) call these.

export type PickedMedia = {
  uri: string;
  kind: "photo" | "video";
  /** Pixel size when the picker reports it (0 when it doesn't, e.g. some Android videos). */
  width: number;
  height: number;
};

async function allowed(request: () => Promise<{ granted: boolean }>, what: string) {
  const perm = await request();
  if (perm.granted) return true;
  Alert.alert(`${what} access needed`, `Allow Sparkr to use your ${what.toLowerCase()} in Settings to add a picture.`, [
    { text: "Not now", style: "cancel" },
    { text: "Open Settings", onPress: () => Linking.openSettings() },
  ]);
  return false;
}

/** A photo (or, with `video`, a photo or clip) from the library, with the system crop step unless `edit` is off. */
export async function pickMedia(
  options: { video?: boolean; /** System crop step; off when the caller has its own framing UI. */ edit?: boolean; aspect?: [number, number] } = {}
): Promise<PickedMedia | null> {
  if (!(await allowed(ImagePicker.requestMediaLibraryPermissionsAsync, "Photos"))) return null;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: options.video ? ["images", "videos"] : ["images"],
    allowsEditing: options.edit ?? !options.video,
    aspect: options.aspect ?? [4, 3],
    quality: 0.85,
    videoMaxDuration: 60,
  });
  if (result.canceled || !result.assets[0]) return null;
  const a = result.assets[0];
  return { uri: a.uri, kind: a.type === "video" ? "video" : "photo", width: a.width ?? 0, height: a.height ?? 0 };
}

/** One photo from the library, cropped (`square` for logos and avatars, 16:9 with `wide`, else 4:3). */
export async function pickPhoto(options: { square?: boolean; wide?: boolean } = {}): Promise<string | null> {
  const m = await pickMedia({ edit: true, aspect: options.square ? [1, 1] : options.wide ? [16, 9] : [4, 3] });
  return m?.uri ?? null;
}

/** Several pictures at once, whole (no crop step). Empty when the user backs out. */
export async function pickPhotos(limit = 5): Promise<string[]> {
  if (!(await allowed(ImagePicker.requestMediaLibraryPermissionsAsync, "Photos"))) return [];
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    quality: 0.85,
  });
  return result.canceled ? [] : result.assets.map((a) => a.uri);
}

export async function takePhoto(options: { square?: boolean } = {}): Promise<string | null> {
  if (!(await allowed(ImagePicker.requestCameraPermissionsAsync, "Camera"))) return null;
  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: options.square ? [1, 1] : [4, 3],
    quality: 0.85,
  });
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}
