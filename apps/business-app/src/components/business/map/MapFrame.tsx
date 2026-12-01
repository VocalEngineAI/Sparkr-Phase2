import React from "react";
import { WebView } from "react-native-webview";
import { mapEmbedUrl } from "./maps";

/** iOS / Android: the embedded map in a WebView. Non-interactive; the card opens Maps. */
export default function MapFrame({ address }: { address: string }) {
  return (
    <WebView
      source={{ uri: mapEmbedUrl(address) }}
      style={{ flex: 1, backgroundColor: "transparent" }}
      scrollEnabled={false}
      pointerEvents="none"
      javaScriptEnabled
      domStorageEnabled
    />
  );
}
