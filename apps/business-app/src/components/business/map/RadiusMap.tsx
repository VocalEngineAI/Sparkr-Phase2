import React, { useEffect, useMemo, useRef } from "react";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import { radiusMapHtml, type RadiusMapProps } from "./radiusMapHtml";

/** iOS / Android: the radius map in a WebView. State changes are injected, not reloaded. */
export default function RadiusMap({ center, radiusMi, pins, onPick }: RadiusMapProps) {
  const web = useRef<React.ComponentRef<typeof WebView>>(null);
  const loaded = useRef(false);
  const state = { center, radiusMi, pins };
  // Built once: later changes go through update() so the map doesn't flash and reload.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => radiusMapHtml(state), []);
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
      nestedScrollEnabled
      scrollEnabled={false}
      javaScriptEnabled
      onLoadEnd={() => {
        loaded.current = true;
        web.current?.injectJavaScript(`update(${json});true;`);
      }}
      onMessage={(e: WebViewMessageEvent) => {
        try {
          const msg = JSON.parse(e.nativeEvent.data);
          if (msg?.type === "pick") onPick?.({ lat: msg.lat, lng: msg.lng });
        } catch {
          // not ours
        }
      }}
    />
  );
}
