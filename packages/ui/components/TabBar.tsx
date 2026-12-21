import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { colors, shadows } from "../theme";
import { Icon, type IconName } from "./icons";

// The bottom bar both apps share: one white bar whose top edge dips in a smooth concave curve
// around the middle tab, which floats in that cradle as a raised brand-blue circle (the
// customer app's Discover; the business and influencer apps' Home). The bar is one SVG path so
// the curve joins the two sides properly; the tab buttons sit in a row over it, the middle
// column empty. Labels under the icons; the active one is ink and bold.
//
// Pass `tabs` (filled icon, outline icon, label per route) and `center` (the route in the
// cradle). Wrap the navigator in `BottomSpaceContext.Provider value={useTabBarSpace()}` so every
// `Screen` leaves room under its content for the bar.

export type TabSpec = readonly [on: IconName, off: IconName, label: string];

export const TAB_BAR_H = 56;
const FAB = 58;
const RADIUS = 24;
/** The cradle: the button's radius plus the ring of page left showing around it. */
const NOTCH_R = FAB / 2 + 8;
/** How far the top edge eases into the cradle on each side. */
const FILLET = 12;

/** The bar's outline: rounded top corners, then a cradle scooped out of the top edge at `cx`. */
function barPath(w: number, h: number, cx: number) {
  const r = NOTCH_R;
  // Where the fillet hands over to the arc: a little way down the circle on each side.
  const ax = r * 0.9;
  const ay = r * 0.44;
  return [
    `M 0 ${RADIUS}`,
    `Q 0 0 ${RADIUS} 0`,
    `L ${cx - r - FILLET} 0`,
    `Q ${cx - r} 0 ${cx - ax} ${ay}`,
    `A ${r} ${r} 0 0 0 ${cx + ax} ${ay}`,
    `Q ${cx + r} 0 ${cx + r + FILLET} 0`,
    `L ${w - RADIUS} 0`,
    `Q ${w} 0 ${w} ${RADIUS}`,
    `L ${w} ${h}`,
    `L 0 ${h}`,
    "Z",
  ].join(" ");
}

/** Only part of the home-indicator inset is kept as padding, so the icons sit lower in the
 *  bar instead of leaving a band of empty white under them. */
const padOf = (bottomInset: number) => Math.max(bottomInset - 12, 0);

/** Height of the overlaying tab bar (plus a little breathing room) for the page under it. */
export function useTabBarSpace() {
  const insets = useSafeAreaInsets();
  return TAB_BAR_H + padOf(insets.bottom) + 8;
}

export function TabBar({ state, navigation, tabs, center }: BottomTabBarProps & { tabs: Record<string, TabSpec>; center: string }) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const activeRoute = state.routes[state.index].name;
  const centerRoute = state.routes.find((r) => r.name === center);
  const pad = padOf(insets.bottom);
  const height = TAB_BAR_H + pad;

  const go = (route: (typeof state.routes)[number]) => {
    const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (activeRoute !== route.name && !event.defaultPrevented) navigation.navigate(route.name);
  };

  return (
    <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {/* No shadow on the bar: it would bloom up above the top edge, behind the button, where
          the page should show through untouched. A hairline on the outline gives the edge instead. */}
      <View style={{ height }}>
        {width ? (
          <Svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }}>
            <Path d={barPath(width, height, width / 2)} fill={colors.surface} stroke={colors.muted} strokeWidth={1} />
          </Svg>
        ) : null}
        <View style={{ flexDirection: "row", height, paddingBottom: pad }}>
          {state.routes.map((route) => {
            if (route.name === center) return <View key={route.key} style={{ flex: 1 }} />;
            const focused = activeRoute === route.name;
            const [iconOn, iconOff, label] = tabs[route.name] ?? (["ellipse", "ellipse-outline", route.name] as const);
            return (
              <Pressable
                key={route.key}
                onPress={() => go(route)}
                accessibilityRole="button"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={label}
                style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
              >
                <Icon name={focused ? iconOn : iconOff} size={22} color={focused ? colors.text : colors.textMuted} />
                <Text style={{ marginTop: 3, fontSize: 11, fontFamily: focused ? "DMSans_700Bold" : "DMSans_500Medium", color: focused ? colors.text : colors.textMuted }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {centerRoute ? (
        <Pressable
          onPress={() => go(centerRoute)}
          accessibilityRole="button"
          accessibilityState={{ selected: activeRoute === center }}
          accessibilityLabel={tabs[center]?.[2] ?? center}
          style={[
            {
              position: "absolute",
              alignSelf: "center",
              bottom: TAB_BAR_H - FAB / 2 + pad,
              width: FAB,
              height: FAB,
              borderRadius: FAB / 2,
              backgroundColor: colors.primaryDeep,
              alignItems: "center",
              justifyContent: "center",
            },
            shadows.card,
          ]}
        >
          <Icon name={activeRoute === center ? tabs[center][0] : tabs[center][1]} size={24} color={colors.white} />
        </Pressable>
      ) : null}
    </View>
  );
}
