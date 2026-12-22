import React, { useLayoutEffect, useState } from "react";
import { View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Place } from "@sparkr/shared";
import { colors, shadows } from "@sparkr/ui";
import { GUTTER, Text, type IconName } from "@sparkr/ui/components/kit";
import { Photo } from "./Photo";
import { PlaceMark } from "./PlaceCards";
import { CATEGORY } from "../lib/places";
import type { useAppNavigation } from "../navigation/types";

// The business-profile top, shared by every page about one business (its profile, a booking
// there, one of its events, which passes its own `cover`): no brand band, the business's cover
// photo edge to edge up under the status bar and a transparent header (`overlay` in CustomerTabNavigator), then the cream page riding up over the
// photo's bottom edge with rounded top corners, the round logo straddling that edge and the name
// beside it. Use inside `<Screen band={false} … style={COVER_SCREEN_STYLE}>`.

/** The round logo's size, and how far the page rides up over the cover photo. */
const LOGO = 104;
const SHEET_RISE = 28;

/** What an iOS pull-down shows above the photo: the same near-white page as every other screen. */
export const COVER_SCREEN_STYLE = { backgroundColor: colors.paper };

/** The header stays transparent over the cover (white back arrow on the photo); once the cover
 *  has scrolled up under it, it becomes the app's ordinary white header with the dark title and
 *  arrow, like every other stack screen. Pass `onScroll` (with scrollEventThrottle 16) to the Screen. */
export function useCoverHeader(nav: ReturnType<typeof useAppNavigation>, title: string) {
  const insets = useSafeAreaInsets();
  const coverHeight = insets.top + 230;
  const [solid, setSolid] = useState(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const past = e.nativeEvent.contentOffset.y > coverHeight - insets.top - 56 - SHEET_RISE;
    if (past !== solid) setSolid(past);
  };
  useLayoutEffect(
    () =>
      nav.setOptions({
        title: solid ? title : "",
        headerStyle: { backgroundColor: solid ? colors.paper : "transparent" },
        headerTintColor: solid ? colors.text : colors.onPrimary,
      }),
    [nav, title, solid],
  );
  return { coverHeight, onScroll };
}

export function CoverTop({
  place,
  coverHeight,
  title,
  subtitle,
  children,
  below,
  aside,
  cover,
  coverIcon,
  logo = true,
}: {
  place: Place;
  /** A different photo for the top (an event's poster); the business's cover by default. */
  cover?: string;
  /** Fallback icon when there's no photo; the business's category icon by default. */
  coverIcon?: IconName;
  coverHeight: number;
  /** Beside the logo; the business's name by default. */
  title?: string;
  /** Under the title, beside the logo. */
  subtitle?: React.ReactNode;
  /** At the right end of the name row (e.g. a booking's chat button). */
  aside?: React.ReactNode;
  /** Under the logo row, still on the rounded sheet. */
  children?: React.ReactNode;
  /** Full-bleed, under the sheet (e.g. the profile's tabs). */
  below?: React.ReactNode;
  /** false (an event): no round logo; the title and `subtitle` sit on the photo's bottom-left
   *  corner instead, and the sheet holds only `children`. */
  logo?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ marginHorizontal: -GUTTER, marginTop: -16 }}>
      <View style={{ height: coverHeight }}>
        <Photo uri={cover ?? place.cover} fill icon={coverIcon ?? CATEGORY[place.category].icon} />
        {/* Top fade so the white back arrow, header buttons and status bar read on any photo. */}
        <LinearGradient colors={["rgba(22,48,74,0.6)", "rgba(22,48,74,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: insets.top + 96 }} />
        {!logo ? (
          <>
            {/* Bottom fade so the title reads on any photo. Placed by hand, not `ABS` with
                `top: undefined`: on web that leaves `top: 0` and the fade lands at the top. */}
            <LinearGradient colors={["rgba(22,48,74,0)", "rgba(22,48,74,0.85)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 150 }} />
            <View className="absolute left-5 right-5" style={{ bottom: SHEET_RISE + 14 }}>
              <Text className="text-[26px] font-extrabold leading-[31px] text-white" numberOfLines={2}>
                {title ?? place.name}
              </Text>
              {subtitle}
            </View>
          </>
        ) : null}
      </View>
      {/* minHeight: with nothing in it (a booking) the sheet would stop short of the photo's
          bottom edge and leave a dark strip of the photo showing under it. */}
      <View
        className={logo ? "bg-background px-5 pt-3" : "bg-background px-5 pt-5"}
        style={{ marginTop: -SHEET_RISE, minHeight: SHEET_RISE, borderTopLeftRadius: 28, borderTopRightRadius: 28 }}
      >
        {logo ? (
          <View className="flex-row">
            <View
              className="items-center justify-center bg-surface"
              style={[shadows.card, { width: LOGO, height: LOGO, borderRadius: LOGO / 2, marginTop: -LOGO / 2 - 4, borderWidth: 4, borderColor: colors.paper }]}
            >
              <PlaceMark place={place} size={LOGO - 8} />
            </View>
            <View className="flex-1 ml-4">
              <Text className="text-[22px] font-extrabold leading-[27px]" numberOfLines={2}>
                {title ?? place.name}
              </Text>
              {subtitle}
            </View>
            {aside ? <View className="ml-3">{aside}</View> : null}
          </View>
        ) : null}
        {children}
      </View>
      {below}
    </View>
  );
}
