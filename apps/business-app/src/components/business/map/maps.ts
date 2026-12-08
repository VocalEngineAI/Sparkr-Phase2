import { Linking, Platform } from "react-native";

// Address → map helpers. No API key needed: the preview uses Google Maps' public embed URL
// (a pin on the searched address), and "Open in Maps" hands the address to Apple Maps on
// iOS and Google Maps everywhere else. With a backend, swap the embed for the keyed
// Maps Embed API (or react-native-maps with geocoded coordinates).

export function mapEmbedUrl(address: string) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`;
}

export function openInMaps(address: string) {
  const q = encodeURIComponent(address);
  const url = Platform.OS === "ios" ? `http://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  return Linking.openURL(url);
}
