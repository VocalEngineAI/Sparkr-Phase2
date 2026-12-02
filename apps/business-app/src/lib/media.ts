import { Alert, Linking } from "react-native";
import * as ImagePicker from "expo-image-picker";

// One place for "pick a photo or video from the library" so posts, social and picture
// messages behave the same: ask for permission, explain if it's denied, return the URI
// (and whether it's a video) or null when the user backs out. Uploads come with the backend;
// for now the local URI is shown straight back in the UI.

export type PickedMedia = {
  uri: string;
  kind: "photo" | "video";
  /** Pixel size when the picker reports it (0 when it doesn't, e.g. some Android videos). */
  width: number;
  height: number;
};

export async function pickMedia(options: { video?: boolean; /** System crop step; off when the caller has its own framing UI. */ edit?: boolean } = {}): Promise<PickedMedia | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    Alert.alert("Photos access needed", "Allow Sparkr to use your photos in Settings to add a picture.", [
      { text: "Not now", style: "cancel" },
      { text: "Open Settings", onPress: () => Linking.openSettings() },
    ]);
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: options.video ? ["images", "videos"] : ["images"],
    allowsEditing: options.edit ?? !options.video,
    aspect: [4, 3],
    quality: 0.85,
    videoMaxDuration: 60,
  });
  if (result.canceled || !result.assets[0]) return null;
  const a = result.assets[0];
  return { uri: a.uri, kind: a.type === "video" ? "video" : "photo", width: a.width ?? 0, height: a.height ?? 0 };
}
