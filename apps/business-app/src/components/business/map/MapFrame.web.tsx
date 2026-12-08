import React from "react";
import { mapEmbedUrl } from "./maps";

/** Web: the embedded map in an iframe (WebView has no web build). */
export default function MapFrame({ address }: { address: string }) {
  return React.createElement("iframe", {
    src: mapEmbedUrl(address),
    title: `Map of ${address}`,
    loading: "lazy",
    referrerPolicy: "no-referrer-when-downgrade",
    style: { border: 0, width: "100%", height: "100%", pointerEvents: "none" },
  });
}
