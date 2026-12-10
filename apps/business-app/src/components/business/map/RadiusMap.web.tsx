import React, { useEffect, useMemo, useRef } from "react";
import { radiusMapHtml, type RadiusMapProps } from "./radiusMapHtml";

/** Web: the radius map in an iframe (WebView has no web build); talks over postMessage. */
export default function RadiusMap({ center, radiusMi, pins, onPick }: RadiusMapProps) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const state = { center, radiusMi, pins };
  // Built once: later changes are posted in so the map doesn't reload.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => radiusMapHtml(state), []);
  const json = JSON.stringify(state);

  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: "update", state: JSON.parse(json) }, "*");
  }, [json]);

  const pick = useRef(onPick);
  pick.current = onPick;
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const msg = e.data?.radiusMap;
      if (msg?.type === "pick") pick.current?.({ lat: msg.lat, lng: msg.lng });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return React.createElement("iframe", {
    ref: frame,
    srcDoc: html,
    title: "Search area map",
    style: { border: 0, width: "100%", height: "100%" },
  });
}
