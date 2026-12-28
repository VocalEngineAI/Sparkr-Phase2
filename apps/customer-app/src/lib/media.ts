import { Alert, Linking } from "react-native";
import * as ImagePicker from "expo-image-picker";

// Pick or take a photo (Memories walls, the profile photo): ask for permission, explain if it's
// denied, and return the local URI, or null when the user backs out. Uploads come with the
// backend; until then the local URI is shown straight back.

async function allowed(request: () => Promise<{ granted: boolean }>, what: string) {
  const perm = await request();
  if (perm.granted) return true;
  Alert.alert(`${what} access needed`, `Allow Sparkr to use your ${what.toLowerCase()} in Settings.`, [
    { text: "Not now", style: "cancel" },
    { text: "Open Settings", onPress: () => Linking.openSettings() },
  ]);
  return false;
}

/** `square`: a profile photo. `portrait`: a 3:4 Memories photo. Neither: 4:3. */
function aspectOf(options: { square?: boolean; portrait?: boolean }): [number, number] {
  if (options.square) return [1, 1];
  if (options.portrait) return [3, 4];
  return [4, 3];
}

export async function pickPhoto(options: { square?: boolean; portrait?: boolean } = {}): Promise<string | null> {
  if (!(await allowed(ImagePicker.requestMediaLibraryPermissionsAsync, "Photos"))) return null;
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: aspectOf(options),
    quality: 0.85,
  });
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

/** Several pictures at once, whole (no crop step) — screenshots for a problem report. Empty when the user backs out. */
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

export async function takePhoto(options: { square?: boolean; portrait?: boolean } = {}): Promise<string | null> {
  if (!(await allowed(ImagePicker.requestCameraPermissionsAsync, "Camera"))) return null;
  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: aspectOf(options),
    quality: 0.85,
  });
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}
