import React, { useEffect, useMemo, useRef } from "react";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { placesMapHtml, type PlacesMapProps } from "./placesMapHtml";

/** iOS / Android: the map in a WebView. Later state is injected, so the map never reloads. */
export default function PlacesMap({ me, pins, radiusMi, fitKey, focus, focusTop, fitIds, onPin, onMap, locked }: PlacesMapProps) {
  const web = useRef<React.ComponentRef<typeof WebView>>(null);
  const loaded = useRef(false);
  const state = { me, pins, radiusMi, fitKey, focus, focusTop, fitIds };
  // Built once; later changes go through update().
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => placesMapHtml(state, locked), []);
  const json = JSON.stringify(state);

  useEffect(() => {
    if (loaded.current) web.current?.injectJavaScript(`update(${json});true;`);
  }, [json]);

  return (
    <WebView
      ref={web}
      source={{ html }}
      originWhitelist={["*"]}
      style={{ flex: 1, backgroundColor: "transparent" }}
      javaScriptEnabled
      scrollEnabled={!locked}
      onLoadEnd={() => {
        loaded.current = true;
        web.current?.injectJavaScript(`update(${json});true;`);
      }}
      onMessage={(e: WebViewMessageEvent) => {
        try {
          const msg = JSON.parse(e.nativeEvent.data);
          if (msg?.type === "pin") onPin(msg.id);
          else if (msg?.type === "map") onMap?.();
        } catch {
          // not ours
        }
      }}
    />
  );
}
