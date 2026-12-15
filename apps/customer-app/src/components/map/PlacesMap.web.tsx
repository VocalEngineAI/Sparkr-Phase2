import React, { useEffect, useMemo, useRef } from "react";
import { placesMapHtml, type PlacesMapProps } from "./placesMapHtml";

/** Web: the map in an iframe (WebView has no web build); talks over postMessage. */
export default function PlacesMap({ me, pins, radiusMi, fitKey, focus, focusTop, fitIds, onPin, onMap, locked }: PlacesMapProps) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const state = { me, pins, radiusMi, fitKey, focus, focusTop, fitIds };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => placesMapHtml(state, locked), []);
  const json = JSON.stringify(state);

  useEffect(() => {
    frame.current?.contentWindow?.postMessage({ type: "update", state: JSON.parse(json) }, "*");
  }, [json]);

  const handlers = useRef({ onPin, onMap });
  handlers.current = { onPin, onMap };
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const msg = e.data?.placesMap;
      if (msg?.type === "pin") handlers.current.onPin(msg.id);
      else if (msg?.type === "map") handlers.current.onMap?.();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return React.createElement("iframe", { ref: frame, srcDoc: html, title: "Map of Sparkr businesses", style: { border: 0, width: "100%", height: "100%" } });
}
