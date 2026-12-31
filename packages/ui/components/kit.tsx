// Building blocks shared by the business-side screens, in the app's visual language
// (see sample.jpeg): cream page, a brand-teal header band with a few playful shapes,
// white cards floating on a soft shadow, pill buttons and pastel status colours.
// Everything tappable is the ui `Button` (or a native RN control like `Switch`) so press
// states, accessibility roles and text colours stay consistent.

import React from "react";
import { Icon, useIconSet } from "./icons";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  View,
  type LayoutChangeEvent,
  type ScrollViewInstance,
  type ScrollViewProps,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle, Path, Polygon } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radii, shadows } from "../theme";
import type { PerformanceHighlight, SocialPlatform } from "@sparkr/shared";
import { Button } from "./ui/button";
import { Text } from "./ui/text";
import { cn } from "../lib/utils";
import { HelpButton, type HelpItem } from "./Help";
import { RedNoteIcon } from "./RedNoteIcon";

export type { IconName } from "./icons";
import type { IconName } from "./icons";
export { Icon, IconSet, ICON_SIZE } from "./icons";

// Gutter used by every screen; `-mx-5` pulls horizontal scrollers back to the edge.
export const GUTTER = 20;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function money(n: number, cents = false) {
  const abs = Math.abs(n);
  const fixed = abs.toFixed(cents ? 2 : abs % 1 === 0 ? 0 : 2);
  return `${n < 0 ? "-" : ""}$${fixed.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

/** Blend hex colour `a` toward `b` by `t` (0–1): derived shades without new raw hex values. */
export function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}

export function compact(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

/** Placeholder for actions that need the backend or a flow that isn't built yet. */
export function notYet(what: string, detail = "This isn't connected yet.") {
  Alert.alert(what, detail);
}

export function initialsOf(name: string, max = 2) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, max)
    .toUpperCase();
}

// ---------------------------------------------------------------------------
// Colour tones (status + decorative)
// ---------------------------------------------------------------------------

export type Tone = "neutral" | "accent" | "warning" | "success" | "primary";

/** Foreground / tinted background pair for a tone. */
export function toneColors(tone: Tone): { fg: string; bg: string } {
  switch (tone) {
    case "primary":
      return { fg: colors.primaryDeep, bg: colors.primaryTint };
    case "accent":
      return { fg: colors.peach, bg: colors.peachTint };
    case "warning":
      return { fg: colors.coral, bg: colors.coralTint };
    case "success":
      return { fg: colors.green, bg: colors.greenTint };
    default:
      return { fg: colors.text, bg: colors.muted };
  }
}

/** Rotating palette for lists of tiles, so icon tiles alternate blue / peach / coral / green. */
export const TILE_TONES: Tone[] = ["primary", "accent", "warning", "success"];
export const tileTone = (i: number): Tone => TILE_TONES[i % TILE_TONES.length];

// ---------------------------------------------------------------------------
// Decorative shapes
// ---------------------------------------------------------------------------

/**
 * The little triangles, rings and dots scattered over the blue bands and the cream page
 * in the sample. Absolutely positioned and non-interactive; `variant` picks a layout.
 */
export function Doodles({
  variant = "band",
  width,
  height,
  opacity = 1,
}: {
  variant?: "band" | "page" | "corner";
  width: number;
  height: number;
  opacity?: number;
}) {
  if (width <= 0 || height <= 0) return null;
  const w = width;
  const h = height;
  const white = "rgba(255,255,255,0.22)";
  return (
    <Svg width={w} height={h} pointerEvents="none" style={{ position: "absolute", left: 0, top: 0 }} opacity={opacity}>
      {variant === "band" ? (
        <>
          {/* big translucent circle peeking in from the right edge */}
          <Circle cx={w - 10} cy={h * 0.15} r={h * 0.55} fill={white} />
          {/* peach ring */}
          <Circle cx={w * 0.78} cy={h * 0.74} r={11} stroke={colors.peach} strokeWidth={5} fill="none" />
          {/* coral triangle */}
          <Polygon
            points={`${w * 0.12},${h * 0.82} ${w * 0.12 + 16},${h * 0.82 + 10} ${w * 0.12 + 2},${h * 0.82 + 20}`}
            fill={colors.coral}
          />
          {/* small dots */}
          <Circle cx={w * 0.3} cy={h * 0.22} r={4} fill={colors.peach} />
          <Circle cx={w * 0.62} cy={h * 0.3} r={3} fill="rgba(255,255,255,0.7)" />
          <Circle cx={w * 0.9} cy={h * 0.48} r={5} fill={colors.coral} />
        </>
      ) : variant === "corner" ? (
        <>
          <Circle cx={w - 16} cy={16} r={46} fill={white} />
          <Circle cx={w * 0.72} cy={h * 0.8} r={9} stroke={colors.peach} strokeWidth={4} fill="none" />
          <Circle cx={w * 0.18} cy={h * 0.3} r={4} fill={colors.coral} />
        </>
      ) : (
        <>
          {/* page variant: large pastel shapes for cream screens (auth / onboarding) */}
          <Circle cx={-30} cy={h * 0.18} r={110} fill={colors.blueTint} />
          <Path d={`M ${w + 30} ${h * 0.08} a 90 90 0 0 1 -90 90 a 90 90 0 0 1 90 -90 z`} fill={colors.peachTint} />
          <Circle cx={w * 0.84} cy={h * 0.62} r={34} fill={colors.peach} />
          <Circle cx={w * 0.84} cy={h * 0.62} r={16} fill={colors.cream} />
          <Polygon
            points={`${w * 0.14},${h * 0.7} ${w * 0.14 + 54},${h * 0.7 + 30} ${w * 0.14 + 6},${h * 0.7 + 60}`}
            fill={colors.coral}
          />
          <Circle cx={w * 0.4} cy={h * 0.92} r={6} fill={colors.blue} />
          <Circle cx={w * 0.7} cy={h * 0.86} r={4} fill={colors.peach} />
          <Circle cx={w * 0.24} cy={h * 0.5} r={5} fill={colors.blue} />
          <Path d={`M ${w * 0.55} ${h * 0.3} q 18 -14 36 0 t 36 0`} stroke={colors.blue} strokeWidth={3} fill="none" strokeLinecap="round" />
        </>
      )}
    </Svg>
  );
}

// ---------------------------------------------------------------------------
// Screen shells
// ---------------------------------------------------------------------------

/**
 * The header band every business screen opens with: rounded bottom corners, a few shapes,
 * and (on hub screens) the big white title. It is painted with the logo's gradient, so the
 * band fades from the bright brand cyan into the deep blue at its bottom edge, where the
 * title and subtitle sit and need the contrast. Stack screens sit under the solid
 * `primaryDeep` native header, so their band picks the ramp up from there instead of
 * restarting at cyan, and a bare tail is flat. `hero` content (a balance card, a profile)
 * sits inside the band and the page content starts overlapping its edge.
 */
export function bandGradient(hub?: boolean, compact?: boolean): [string, string] {
  if (compact) return [colors.primaryDeep, colors.primaryDeep];
  return [hub ? colors.primary : colors.primaryDeep, colors.deepBlue];
}
export function HeaderBand({
  hub,
  title,
  subtitle,
  eyebrow,
  headerRight,
  hero,
  children,
  compact,
  lifted,
  style,
  flat,
}: {
  hub?: boolean;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  headerRight?: React.ReactNode;
  hero?: React.ReactNode;
  children?: React.ReactNode;
  /** Short tail with no copy, for stack screens whose content starts right away. */
  compact?: boolean;
  /** The page's first block is pulled up over the band edge (`Screen`'s LIFT): leave room for it. */
  lifted?: boolean;
  style?: ViewStyle;
  /** Plain cream top instead of the gradient band + doodles: dark text, no shapes, no rounded
   * tail. Used by apps that want a neat, uncluttered top (the customer app). */
  flat?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const hasCopy = !!(title || subtitle || eyebrow || headerRight);
  if (flat && compact && !hasCopy && !children && !hero) return null;
  return (
    <View
      className={flat ? undefined : "rounded-b-band overflow-hidden"}
      style={[
        {
          paddingTop: hub ? insets.top + (flat ? (hasCopy ? 4 : 0) : 12) : hasCopy || children ? 8 : 0,
          paddingBottom: flat && !hasCopy && !hero && !children ? 0 : (hero ? 56 : compact ? 28 : hasCopy ? 28 : 24) + (lifted && !hero ? LIFT : 0),
          paddingHorizontal: GUTTER,
          minHeight: compact ? 52 : undefined,
        },
        style,
      ]}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {flat ? null : (
        <LinearGradient
          colors={bandGradient(hub, compact)}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}
        />
      )}
      {flat ? null : <Doodles variant={compact ? "corner" : "band"} width={size.w} height={size.h} />}
      {hasCopy ? (
        <View className="flex-row items-end" style={{ paddingTop: hub ? (flat ? 2 : 8) : 12 }}>
          <View className="flex-1">
            {eyebrow ? <Text className={flat ? "text-sm text-textMuted" : "text-sm text-primaryLight"}>{eyebrow}</Text> : null}
            {title ? (
              <Text
                className={cn(
                  "font-bold",
                  flat ? "text-text" : "text-white",
                  hub ? (flat ? "text-[22px] leading-[28px]" : "text-[30px] leading-[38px]") : "text-2xl leading-8"
                )}
              >
                {title}
              </Text>
            ) : null}
            {subtitle ? <Text className={flat ? "text-sm text-textMuted mt-1" : "text-sm text-primaryLight mt-1"}>{subtitle}</Text> : null}
          </View>
          {headerRight}
        </View>
      ) : null}
      {children}
      {hero ? <View style={{ marginTop: hasCopy ? 20 : 12 }}>{hero}</View> : null}
    </View>
  );
}

/**
 * Scrolling page body: cream page, header band on top, content in the gutter. Hub screens
 * have no native header, so the band carries the big title; stack screens sit under the blue
 * native header and get the band's rounded tail. Pass `hero` to float a card over the band
 * edge (the sample's "Total balance" card), or `band={false}` for a plain cream page.
 */
export const Screen = React.forwardRef<ScrollViewInstance, ScreenProps>(function Screen(
  {
    hub,
    title,
    subtitle,
    eyebrow,
    headerRight,
    hero,
    bandContent,
    overlap,
    band = true,
    children,
    contentClassName,
    onContentLayout,
    jumpLinks,
    flat,
    sticky,
    ...props
  },
  ref
) {
  const insets = useSafeAreaInsets();
  const bottomSpace = React.useContext(BottomSpaceContext);
  const lift = overlap ?? (!!hub || !!hero);
  // Measured so the pinned band (`sticky`) can tell the scrolling content exactly how much
  // room to reserve under it.
  const [bandH, setBandH] = React.useState(0);

  // Jump links: `Section`s with an `id` report where they sit inside the content block
  // (through JumpContext) and the content block reports where it starts under the band, so
  // a chip tap can scroll straight to its section.
  const scroll = React.useRef<ScrollViewInstance | null>(null);
  const content = React.useRef<ViewRef>(null);
  const contentTop = React.useRef(0);
  const offsets = React.useRef<Record<string, number>>({});
  const [active, setActive] = React.useState<string | null>(null);
  const registry = React.useMemo<JumpRegistry>(
    () => ({
      content,
      report: (key, y) => {
        offsets.current[key] = y;
      },
      forget: (key) => {
        delete offsets.current[key];
      },
    }),
    []
  );
  const jumpTo = (key: string) => {
    setActive(key);
    const y = offsets.current[key];
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, contentTop.current + y - 12), animated: true });
  };
  const setScrollRef = (node: ScrollViewInstance | null) => {
    scroll.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const headerBand = (
    <HeaderBand
      hub={hub}
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      headerRight={headerRight}
      hero={hero}
      compact={!hub && !title && !hero && !bandContent}
      lifted={lift}
      flat={flat}
    >
      {bandContent}
    </HeaderBand>
  );

  return (
    <View style={{ flex: 1 }}>
      {/* Wrapped so a focused field never ends up under the keyboard, on every screen built
          from Screen (the sheets have their own KeyboardAvoidingView already). */}
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {/* The scroll view itself carries the band's top colour so an iOS pull-down shows the
            band continuing; the cream page is painted well past the bottom (padding/negative
            margin) for the same reason at the other end. */}
        <ScrollView
          overScrollMode="never"
          ref={setScrollRef}
          className="flex-1"
          style={{ backgroundColor: band && !flat ? bandGradient(hub)[0] : flat ? colors.paper : colors.background }}
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          {...props}
        >
          <View
            className="flex-1 bg-background"
            style={{ paddingTop: band ? (sticky ? bandH : 0) : hub ? insets.top + 12 : 16, paddingBottom: 40 + bottomSpace + OVERSCROLL, marginBottom: -OVERSCROLL }}
          >
            {band && !sticky ? headerBand : null}
            <View
              ref={content}
              className={cn("px-5 gap-7", contentClassName)}
              style={{ marginTop: band ? (sticky ? 0 : lift ? -LIFT : flat ? 0 : 20) : 0 }}
              onLayout={(e) => {
                contentTop.current = e.nativeEvent.layout.y;
                onContentLayout?.(e);
              }}
            >
              <JumpContext.Provider value={jumpLinks ? registry : null}>
                {jumpLinks && jumpLinks.length > 0 ? (
                  // On a lifted page the first block is the card that floats over the band edge,
                  // so the chips go under it; otherwise they lead.
                  (() => {
                    const kids = React.Children.toArray(children);
                    const chips = <JumpChips key="__jump" links={jumpLinks} active={active} onPress={jumpTo} muted={flat} />;
                    return lift && kids.length > 0 ? [kids[0], chips, ...kids.slice(1)] : [chips, ...kids];
                  })()
                ) : (
                  children
                )}
              </JumpContext.Provider>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {band && sticky ? (
        <View
          pointerEvents="box-none"
          style={{ position: "absolute", top: 0, left: 0, right: 0, backgroundColor: flat ? colors.paper : colors.background }}
          onLayout={(e) => setBandH(e.nativeEvent.layout.height)}
        >
          {headerBand}
        </View>
      ) : null}
    </View>
  );
});

/** One entry in a screen's jump-link row; `key` matches a `Section`'s `id`. */
export type JumpLink = { key: string; label: string; icon?: IconName };

type ViewRef = React.ComponentRef<typeof View>;
type JumpRegistry = {
  content: React.RefObject<ViewRef | null>;
  report: (key: string, y: number) => void;
  forget: (key: string) => void;
};
const JumpContext = React.createContext<JumpRegistry | null>(null);

// Jump-link icons are coloured by what they mean, so a section keeps its colour on every page
// (and when a neighbour is hidden): coral = needs you / places, gold = offers and highlights,
// green = money and results, blue = dates and people, teal = everything else.
const JUMP_COLORS = {
  coral: { fg: colors.coral, bg: colors.coralTint },
  gold: { fg: colors.gold, bg: colors.goldTint },
  green: { fg: colors.green, bg: colors.greenTint },
  blue: { fg: colors.deepBlue, bg: mix(colors.deepBlue, colors.white, 0.87) },
  teal: { fg: colors.teal, bg: colors.tealTint },
};

/** Icon name (without `-outline`) → its colour; anything not listed is teal. */
const JUMP_ICON_COLOR: Record<string, keyof typeof JUMP_COLORS> = {
  "alert-circle": "coral",
  alarm: "coral",
  "close-circle": "coral",
  bug: "coral",
  flame: "coral",
  gift: "coral",
  images: "coral",
  location: "coral",
  flash: "gold",
  sparkles: "gold",
  star: "gold",
  pricetag: "gold",
  pricetags: "gold",
  notifications: "gold",
  "color-palette": "gold",
  "help-circle": "gold",
  film: "gold",
  search: "gold",
  "share-social": "gold",
  storefront: "gold",
  business: "gold",
  "stats-chart": "green",
  "checkmark-circle": "green",
  "checkmark-done": "green",
  "arrow-up-circle": "green",
  card: "green",
  wallet: "green",
  call: "green",
  "extension-puzzle": "green",
  calendar: "blue",
  person: "blue",
  "person-add": "blue",
  "information-circle": "blue",
  megaphone: "blue",
  book: "blue",
  create: "blue",
  "swap-vertical": "blue",
  "shield-checkmark": "blue",
  ribbon: "blue",
};

/** A jump link's icon: the solid glyph in a small tinted disc (white once the chip is picked). */
function JumpIcon({ icon, on }: { icon: IconName; on: boolean }) {
  const base = icon.replace(/-outline$/, "");
  const c = JUMP_COLORS[JUMP_ICON_COLOR[base] ?? "teal"];
  return (
    <View className="items-center justify-center rounded-full" style={{ width: 26, height: 26, backgroundColor: on ? colors.white : c.bg }}>
      <Icon name={base as IconName} size={15} color={c.fg} />
    </View>
  );
}

/**
 * Section chips (jump links), as on the Google screen: white pills on the page, each icon in
 * its own colour (`JUMP_ICON_COLOR`), filled primaryDeep once you're in that section. `Screen` renders them from `jumpLinks`; screens
 * that own their ScrollView can place them by hand.
 */
export function JumpChips({
  links,
  active,
  onPress,
  muted,
}: {
  links: JumpLink[];
  active: string | null;
  onPress: (key: string) => void;
  /** Unpicked chips in the outline colour instead of white (for near-white pages, where white vanishes). */
  muted?: boolean;
}) {
  return (
    <ScrollView
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -GUTTER }}
      contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8, paddingVertical: 6 }}
    >
      {links.map((l) => {
        const on = active === l.key;
        return (
          <Button
            key={l.key}
            variant={on ? "default" : "ghost"}
            className={cn(
              "rounded-full py-0",
              l.icon ? "h-10 pl-[7px] pr-4 gap-2" : "h-9 px-4 gap-1.5",
              on ? "bg-primaryDeep active:bg-primaryDark" : muted ? "bg-border active:bg-primaryTint" : "bg-surface active:bg-muted"
            )}
            onPress={() => onPress(l.key)}
            accessibilityState={{ selected: on }}
          >
            {l.icon ? <JumpIcon icon={l.icon} on={on} /> : null}
            <Text className={on ? "text-sm font-semibold text-white" : "text-sm font-semibold text-text"}>{l.label}</Text>
          </Button>
        );
      })}
    </ScrollView>
  );
}

type ScreenProps = ScrollViewProps & {
  hub?: boolean;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  headerRight?: React.ReactNode;
  /** Card rendered inside the band; the page content overlaps the band edge. */
  hero?: React.ReactNode;
  /** Anything else drawn on the band (a segmented control, a promo). */
  bandContent?: React.ReactNode;
  /** Pull the first content block up over the band edge (default on hub screens). */
  overlap?: boolean;
  band?: boolean;
  contentClassName?: string;
  children: React.ReactNode;
  /** Layout of the content block under the band — its `y` is where the sections start. */
  onContentLayout?: (e: LayoutChangeEvent) => void;
  /** Chips above the content that scroll to the `Section` whose `id` matches each key. */
  jumpLinks?: JumpLink[];
  /** Plain cream top instead of the gradient band: see `HeaderBand`'s `flat`. */
  flat?: boolean;
  /** Pin the band above the scroll instead of letting it scroll away with the content (no
   * `hero`/`jumpLinks` support yet — just a title/eyebrow/headerRight/bandContent band). */
  sticky?: boolean;
};

/** Extra cream painted below a page so bottom overscroll never shows the blue scroll view. Off on
 *  web, where browsers count it as page to scroll through and leave a blank screen at the end. */
export const OVERSCROLL = Platform.OS === "web" ? 0 : 600;
/**
 * Room to leave at the end of every scrolling page for a bar that overlays the screen's
 * bottom (the customer app's floating tab bar). Provided by the app around its navigator;
 * 0 where nothing overlays the page.
 */
export const BottomSpaceContext = React.createContext(0);
/** How far a lifted page's first block rides up over the band's bottom edge. */
const LIFT = 32;
/** Space a horizontal scroller needs under its cards so `shadows.card` isn't clipped. */
export const SHADOW_ROOM = 24;

/** Page wrapper for screens that own their ScrollView; pairs with a blue `ScrollView`. */
export function Page({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View className="flex-1 bg-background" style={[{ paddingBottom: OVERSCROLL, marginBottom: -OVERSCROLL }, style]}>
      {children}
    </View>
  );
}

export function Section({
  id,
  title,
  subtitle,
  count,
  action,
  help,
  tight,
  children,
}: {
  /** Target for a `Screen` jump link with the same key. */
  id?: string;
  title: string;
  subtitle?: string;
  count?: number;
  action?: React.ReactNode;
  /** The ⓘ beside the title: titled paragraphs for anything that needs more than a `Note`. */
  help?: HelpItem[];
  /** Drops the heading's own top padding, for the first section right under a sticky flat
   * band (its own bottom padding already carries the gap). */
  tight?: boolean;
  children: React.ReactNode;
}) {
  const jump = React.useContext(JumpContext);
  const box = React.useRef<ViewRef>(null);
  // Measured against the content block (not the parent), so a wrapped section still lands.
  const measure = () => {
    const target = jump?.content.current;
    if (!id || !jump || !box.current || !target) return;
    box.current.measureLayout(target, (_x: number, y: number) => jump.report(id, y));
  };
  React.useEffect(() => () => void (id && jump?.forget(id)), [id, jump]);
  return (
    <View ref={box} onLayout={id && jump ? measure : undefined}>
      {/* The heading carries 12px above it as well as below, so a section reads with the
          same breathing room as the Google screen's sections (28px gap + 12px here). */}
      <View className={cn("flex-row items-center justify-between mb-3 min-h-[28px]", tight ? "pt-0" : "pt-3")}>
        <View className="flex-row items-center gap-2 flex-1">
          <Text className="text-lg font-bold">{title}</Text>
          {count ? (
            <View className="bg-primaryDeep rounded-full min-w-[22px] h-[22px] px-1.5 items-center justify-center">
              <Text className="text-xs font-bold text-white">{count}</Text>
            </View>
          ) : null}
          {subtitle ? (
            <Text className="text-sm text-textMuted" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {action || help ? (
          <View className="flex-row items-center gap-1">
            {action}
            {help ? <HelpButton title={title} items={help} /> : null}
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/**
 * The one-sentence explanation under a control or list, in small grey type. Anything longer
 * goes behind a `Section` ⓘ (`help`); anything about Sparkr itself is an `InfoBanner` at the
 * top of the screen.
 */
export function Note({ children, className, center }: { children: React.ReactNode; className?: string; center?: boolean }) {
  return <Text className={cn("text-xs text-textMuted leading-4 mt-2", center && "text-center", className)}>{children}</Text>;
}

/** Text-style button for section headers ("See all", "Edit", …): small blue label. */
export function LinkButton({ label, onPress, bold }: { label: string; onPress: () => void; bold?: boolean }) {
  return (
    <Button variant="link" size="sm" className="px-0 h-7" onPress={onPress}>
      <Text className={cn("text-primaryDeep text-sm", bold ? "font-bold" : "font-semibold")}>{label}</Text>
    </Button>
  );
}

// ---------------------------------------------------------------------------
// Surfaces
// ---------------------------------------------------------------------------

/**
 * Floating white card (soft shadow, 24px corners). Rule of thumb: anything tappable or
 * expandable, and any single entity (a hero balance, one campaign, one voucher, one
 * booking), is a card; static lists, forms and settings sit flat on the page (see
 * ListCard). `tone` picks a filled variant:
 * `primary` (blue, white text), `tint` (light blue), `accent` (peach), `warning` (coral);
 * the old `outline` / `surface` names still work and map to white / tint.
 */
export function Card({
  className,
  tone = "white",
  style,
  children,
}: {
  className?: string;
  tone?: "white" | "outline" | "surface" | "tint" | "primary" | "accent" | "warning" | "success";
  style?: ViewStyle;
  children: React.ReactNode;
}) {
  const white = tone === "white" || tone === "outline";
  const t = tone === "surface" ? "tint" : tone;
  return (
    <View
      className={cn(
        "rounded-card p-4",
        white && "bg-surface",
        t === "tint" && "bg-primaryTint",
        t === "primary" && "bg-primaryDeep",
        t === "accent" && "bg-peach",
        t === "warning" && "bg-coral",
        t === "success" && "bg-green",
        className
      )}
      style={[white ? shadows.card : null, style]}
    >
      {children}
    </View>
  );
}

/**
 * A stack of ListRows / SwitchRows. There is no container: tappable rows render as their own
 * cards (stacked with a gap), static rows and switch rows sit flat with hairlines between
 * them. The name is kept so screens don't change.
 */
export function ListCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <View className={className}>{children}</View>;
}

export function Badge({ label, tone = "neutral", icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const c = toneColors(tone);
  return (
    <View className="flex-row items-center self-start rounded-full px-2.5 py-1 gap-1" style={{ backgroundColor: c.bg }}>
      {icon ? <Icon name={icon} size={11} color={c.fg} /> : null}
      <Text className="text-[11px] font-bold" style={{ color: c.fg }}>
        {label}
      </Text>
    </View>
  );
}

/** Round tinted icon (the sample's coloured circles). */
export function IconCircle({
  icon,
  tone = "primary",
  size = 40,
  filled,
}: {
  icon: IconName;
  tone?: Tone;
  size?: number;
  /** Solid colour with a white glyph instead of a tint. */
  filled?: boolean;
}) {
  const c = toneColors(tone);
  // Lucide (influencer side): the tint carries the tone and the glyph stays ink.
  const plain = useIconSet() === "lucide";
  const bg = filled ? (tone === "neutral" ? colors.text : c.fg) : c.bg;
  const fg = filled ? colors.white : plain ? colors.text : c.fg;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg }} className="items-center justify-center">
      <Icon name={icon} size={Math.round(size * 0.46)} color={fg} />
    </View>
  );
}

/** Rounded-square icon tile used at the start of list rows (the sample's logo tiles). */
export function IconTile({
  icon,
  tone = "primary",
  size = 44,
  label,
  rotate,
}: {
  icon?: IconName;
  tone?: Tone;
  size?: number;
  label?: string;
  /** Degrees to turn the glyph (Ionicons has no diagonal arrows, so 45 makes one). */
  rotate?: number;
}) {
  const c = toneColors(tone);
  // Lucide (influencer side): the tint carries the tone and the glyph stays ink.
  const glyph = useIconSet() === "lucide" ? colors.text : c.fg;
  return (
    <View
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.36), backgroundColor: c.bg }}
      className="items-center justify-center"
    >
      {label ? (
        <Text className="font-bold" style={{ color: c.fg, fontSize: Math.round(size * 0.34) }}>
          {label}
        </Text>
      ) : icon ? (
        <Icon
          name={icon}
          size={Math.round(size * 0.46)}
          color={glyph}
          style={rotate ? { transform: [{ rotate: `${rotate}deg` }] } : undefined}
        />
      ) : null}
    </View>
  );
}

/** Initials avatar; blue by default, or any tone. `ring` adds the white ring from the sample header. */
/** Initials in a tinted circle, or the person's photo when `uri` is set. */
export function Avatar({
  name,
  size = 44,
  tone = "primary",
  ring,
  uri,
  solid,
}: {
  name: string;
  size?: number;
  tone?: Tone;
  ring?: boolean;
  uri?: string;
  /** No-photo fallback on the solid brand blue with white initials, instead of the tone's tint. */
  solid?: boolean;
}) {
  const c = toneColors(tone);
  const bg = solid ? colors.primaryDeep : c.bg;
  const fg = solid ? colors.onPrimary : c.fg;
  if (uri)
    return (
      <Image
        source={{ uri }}
        accessibilityLabel={name}
        style={{ width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 3 : 0, borderColor: colors.white, backgroundColor: bg }}
      />
    );
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        borderWidth: ring ? 3 : 0,
        borderColor: colors.white,
      }}
      className="items-center justify-center"
      accessibilityLabel={name}
    >
      {/* DM Sans clips ascenders without a generous line height (>= 1.35x). */}
      <Text className="font-bold" style={{ color: fg, fontSize: Math.round(size * 0.36), lineHeight: Math.round(size * 0.36 * 1.4) }}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

export function InfoBanner({
  text,
  tone = "info",
  icon,
}: {
  text: string;
  tone?: "info" | "warning";
  icon?: IconName;
}) {
  const warn = tone === "warning";
  return (
    <View
      className={cn("flex-row items-start rounded-card p-4 gap-3", warn ? "bg-coralTint" : "bg-primaryTint")}
    >
      <Icon
        name={icon ?? (warn ? "warning-outline" : "information-circle-outline")}
        size={18}
        color={warn ? colors.coral : colors.primaryDeep}
      />
      <Text className={cn("text-sm flex-1 leading-5", warn ? "text-coral" : "text-text")}>{text}</Text>
    </View>
  );
}

export function ProgressBar({ pct, className, tone = "primary" }: { pct: number; className?: string; tone?: Tone }) {
  const c = toneColors(tone);
  return (
    <View className={cn("h-2 rounded-full bg-muted overflow-hidden", className)}>
      <View className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: tone === "neutral" ? colors.primary : c.fg }} />
    </View>
  );
}

/** Carousel indicator: one wide blue pill for the active page, small dots for the rest. */
export function Dots({ count, index, light }: { count: number; index: number; light?: boolean }) {
  return (
    <View className="flex-row items-center justify-center gap-1.5">
      {Array.from({ length: count }).map((_, i) => {
        const on = i === index;
        return (
          <View
            key={i}
            style={{
              width: on ? 18 : 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: on ? (light ? colors.white : colors.primary) : light ? "rgba(255,255,255,0.45)" : colors.blueTint,
            }}
          />
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

export function Trend({ changePct }: { changePct: number }) {
  const up = changePct >= 0;
  return (
    <View className="flex-row items-center">
      <Icon name={up ? "trending-up" : "trending-down"} size={14} color={up ? colors.green : colors.coral} />
      <Text className={cn("text-xs font-semibold ml-1", up ? "text-green" : "text-coral")}>
        {up ? "+" : ""}
        {changePct}%
      </Text>
    </View>
  );
}

export function StatTile({
  label,
  value,
  changePct,
  hint,
  tone,
  className,
}: {
  label: string;
  value: string;
  changePct?: number;
  hint?: string;
  /** Colour the value (e.g. coral for spend, green for income). */
  tone?: Tone;
  className?: string;
}) {
  return (
    <View className={cn("bg-surface rounded-card p-4", className)} style={shadows.card}>
      <Text className="text-xs text-textMuted" numberOfLines={1}>
        {label}
      </Text>
      <Text className="text-2xl font-extrabold mt-1.5" style={tone ? { color: toneColors(tone).fg } : undefined}>
        {value}
      </Text>
      {changePct !== undefined ? (
        <View className="mt-1.5">
          <Trend changePct={changePct} />
        </View>
      ) : hint ? (
        <Text className="text-xs text-textMuted mt-1.5" numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/** Two-column grid of stat tiles. */
export function StatGrid({ items }: { items: { label: string; value: string; changePct?: number; hint?: string; tone?: Tone }[] }) {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-3">
      {items.map((s) => (
        <StatTile key={s.label} {...s} className="w-[48.5%]" />
      ))}
    </View>
  );
}

/** Edge-to-edge horizontal row of stat tiles. */
export function StatStrip({ items }: { items: PerformanceHighlight[] }) {
  return (
    <ScrollView
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-5"
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 }}
    >
      {items.map((h) => (
        <StatTile key={h.id} label={h.label} value={h.value} changePct={h.changePct} className="w-36" />
      ))}
    </ScrollView>
  );
}

/**
 * Solid colour tile with white type (the sample's blue / peach / coral row under the chart).
 * Icon optional; the colour carries the meaning.
 */
export function ColorTile({
  label,
  value,
  tone = "primary",
  icon,
  className,
}: {
  label: string;
  value: string;
  tone?: Tone;
  icon?: IconName;
  className?: string;
}) {
  const bg = tone === "neutral" ? colors.text : toneColors(tone).fg;
  return (
    <View className={cn("rounded-card p-3.5 min-h-[88px] justify-between", className)} style={{ backgroundColor: bg }}>
      {icon ? (
        <View className="w-7 h-7 rounded-full bg-white/25 items-center justify-center">
          <Icon name={icon} size={15} color={colors.white} />
        </View>
      ) : null}
      <View>
        <Text className="text-[11px] text-white/80" numberOfLines={1}>
          {label}
        </Text>
        <Text className="text-base font-extrabold text-white mt-0.5" numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

/**
 * Grouped bar chart like the sample's "Statistic" screen: thin rounded bars in blue /
 * coral / peach per label, a dotted baseline and small day labels. Pure Views, no SVG.
 */
export function BarChart({
  data,
  labels,
  series = [colors.blue, colors.coral, colors.peach],
  height = 150,
  highlight,
}: {
  /** data[row][series] */
  data: number[][];
  labels: string[];
  series?: string[];
  height?: number;
  /** Row index drawn at full opacity; the others are softened. */
  highlight?: number;
}) {
  const max = Math.max(1, ...data.flat());
  return (
    <View>
      <View className="flex-row items-end justify-between" style={{ height }}>
        {data.map((row, i) => (
          <View key={i} className="flex-1 items-center justify-end">
            <View className="flex-row items-end gap-[3px]" style={{ height, opacity: highlight === undefined || highlight === i ? 1 : 0.45 }}>
              {row.map((v, j) => (
                <View
                  key={j}
                  style={{
                    width: 6,
                    height: Math.max(6, (v / max) * (height - 8)),
                    borderRadius: 3,
                    backgroundColor: series[j % series.length],
                  }}
                />
              ))}
            </View>
          </View>
        ))}
      </View>
      <View className="h-px bg-border mt-2" />
      <View className="flex-row justify-between mt-2">
        {labels.map((l, i) => (
          <Text
            key={`${l}-${i}`}
            className={cn("flex-1 text-center text-[11px] leading-4", highlight === i ? "text-primaryDeep font-bold" : "text-textMuted")}
            numberOfLines={2}
          >
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Rows & controls
// ---------------------------------------------------------------------------

export function ListRow({
  icon,
  iconTone,
  tile,
  title,
  subtitle,
  right,
  onPress,
  last,
  chevron = !!onPress,
  destructive,
  titleLines = 1,
}: {
  icon?: IconName;
  iconTone?: Tone;
  /** Custom leading element (an Avatar, a PlatformIcon tile, …) instead of `icon`. */
  tile?: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
  chevron?: boolean;
  destructive?: boolean;
  /** Lines the title may wrap to before truncating (default 1; 0 = never truncate). */
  titleLines?: number;
}) {
  const body = (
    <>
      {tile ? (
        <View className="mr-3">{tile}</View>
      ) : icon ? (
        <View className="mr-3">
          <IconTile icon={icon} tone={iconTone ?? (destructive ? "warning" : "primary")} size={42} />
        </View>
      ) : null}
      <View className="flex-1">
        <Text className={cn("text-[15px] font-semibold leading-[21px]", destructive && "text-coral")} numberOfLines={titleLines || undefined}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View className="ml-3 items-end">{right}</View> : null}
      {chevron ? <Icon name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} /> : null}
    </>
  );
  // Rule: anything you can tap is a card; static rows sit flat with a hairline between them.
  if (!onPress) return <View className={cn("flex-row items-center py-3.5", !last && "border-b border-border")}>{body}</View>;
  return (
    <Button
      variant="ghost"
      className={cn("h-auto flex-row items-center justify-start gap-0 rounded-card bg-surface p-4 active:bg-surface active:opacity-80", !last && "mb-3")}
      // The Button's own pill rounding is set explicitly back to the card radius: `rounded-card`
      // is a theme class tailwind-merge doesn't know, so it can't be relied on to win.
      style={[shadows.card, { borderRadius: radii.card }]}
      onPress={onPress}
    >
      {body}
    </Button>
  );
}

export function SwitchRow({
  title,
  description,
  value,
  onValueChange,
  last,
  icon,
  iconTone,
}: {
  title: string;
  description?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  last?: boolean;
  icon?: IconName;
  iconTone?: Tone;
}) {
  return (
    <View className={cn("flex-row items-center py-3.5", !last && "border-b border-border")}>
      {icon ? (
        <View className="mr-3">
          <IconTile icon={icon} tone={iconTone ?? "primary"} size={42} />
        </View>
      ) : null}
      <View className="flex-1 mr-3">
        <Text className="text-[15px] font-semibold">{title}</Text>
        {description ? <Text className="text-[13px] text-textMuted mt-0.5">{description}</Text> : null}
      </View>
      <Toggle value={value} onValueChange={onValueChange} label={title} />
    </View>
  );
}

/** Native switch in the app colours. */
export function Toggle({ value, onValueChange, label }: { value: boolean; onValueChange: (v: boolean) => void; label?: string }) {
  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: colors.line, true: colors.primary }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.line}
      accessibilityLabel={label}
    />
  );
}

/** Segmented control: a white pill track with one blue pill, like the sample's "Expense | Savings". */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
  className,
  onBand,
  soft,
  disabledKeys,
}: {
  options: readonly (readonly [K, string])[];
  value: K;
  onChange: (k: K) => void;
  className?: string;
  /** Drawn on the blue band: translucent track, white selected pill with blue text. */
  onBand?: boolean;
  /** On the page as a soft tinted track with no shadow, as tall as the search pill. */
  soft?: boolean;
  /** Options shown but not selectable, e.g. a day-only choice on a future date. */
  disabledKeys?: K[];
}) {
  return (
    <View
      className={cn("flex-row rounded-full", soft ? "bg-muted p-1.5" : "p-1", onBand ? "bg-white/20" : soft ? null : "bg-surface", className)}
      style={onBand || soft ? undefined : shadows.card}
    >
      {options.map(([key, label]) => {
        const on = value === key;
        const off = !!disabledKeys?.includes(key);
        return (
          // The selected pill is a real blue (`default`) button so it stays brand teal while
          // pressed; the others are ghost with no press fill so only the pill reads as a button.
          <Button
            key={key}
            size="sm"
            variant={on && !onBand ? "default" : "ghost"}
            className={cn("flex-1 px-1", soft ? "h-11" : "h-9", on ? (onBand ? "bg-white active:bg-white" : "active:bg-primaryDeep") : "active:bg-transparent", off && "opacity-40")}
            onPress={() => !off && onChange(key)}
            disabled={off}
            accessibilityState={{ selected: on, disabled: off }}
          >
            <Text numberOfLines={1} className={cn(soft ? "text-[15px] font-semibold" : "text-[13px] font-semibold", on ? (onBand ? "text-primaryDeep" : "text-white") : onBand ? "text-white" : "text-textMuted")}>
              {label}
            </Text>
          </Button>
        );
      })}
    </View>
  );
}

/** Horizontally scrolling filter chips; single select. Blue pill when selected, white otherwise. */
export function Chips<K extends string>({
  options,
  value,
  onChange,
}: {
  /** `[key, label]`, or `[key, label, count]` to show a count bubble in the pill. */
  options: readonly (readonly [K, string] | readonly [K, string, number])[];
  value: K;
  onChange: (k: K) => void;
}) {
  return (
    <ScrollView
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-5"
      // Room inside the scroller for the pills' shadow (a horizontal ScrollView clips it),
      // given back with negative margins so the row keeps its place in the layout.
      style={{ marginTop: -4, marginBottom: -SHADOW_ROOM }}
      contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8, paddingTop: 4, paddingBottom: SHADOW_ROOM }}
    >
      {options.map(([key, label, count]) => {
        const on = value === key;
        return (
          <Button
            key={key}
            size="sm"
            variant={on ? "default" : "outline"}
            className={cn("h-9 px-4", !on && "border-0")}
            style={on ? undefined : shadows.card}
            onPress={() => onChange(key)}
            accessibilityState={{ selected: on }}
          >
            <Text className={cn("text-[13px]", !on && "text-textMuted")}>{label}</Text>
            {count !== undefined ? (
              <View className={cn("min-w-[20px] h-5 px-1.5 rounded-full items-center justify-center", on ? "bg-white/25" : "bg-muted")}>
                <Text className={cn("text-[11px] font-bold", on ? "text-white" : "text-textMuted")}>{count}</Text>
              </View>
            ) : null}
          </Button>
        );
      })}
    </ScrollView>
  );
}

/**
 * A white card you tap: the one shape behind every "pick one of these" and "open this" list
 * — role and platform pickers, `PickerSheet` options, FAQ rows, the deals breakdown, a
 * scheduled post. It carries the card look (surface, radius, shadow, press state) and, when
 * `selected` is passed, a brand ring around the chosen one; leave `selected` off entirely
 * for a card that is merely tappable. `column` stacks the content instead of running it in a
 * row (an FAQ question over its answer), `pad` retunes the padding, and `flat` drops the
 * shadow for cards inside an already-raised surface. Anything more specific — a hub entry, a
 * list row — has its own component; reach for those first.
 */
export function OptionCard({
  selected,
  onPress,
  column,
  pad = "p-4",
  flat,
  className,
  style,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "variant" | "size" | "style"> & {
  selected?: boolean;
  column?: boolean;
  pad?: string;
  flat?: boolean;
  /** Extra style merged over the card shadow — a plain object, as everywhere else here. */
  style?: ViewStyle;
}) {
  return (
    <Button
      variant="ghost"
      onPress={onPress}
      className={cn(
        "h-auto gap-0 rounded-card bg-surface border-2 active:bg-surface active:opacity-80",
        column ? "flex-col items-stretch justify-start" : "flex-row items-center justify-start",
        pad,
        selected ? "border-primaryDeep" : "border-transparent",
        className
      )}
      // Same explicit card radius as the tappable ListRow: the Button base is a pill.
      style={[flat ? null : shadows.card, { borderRadius: radii.card }, style ?? null]}
      {...props}
    >
      {children}
    </Button>
  );
}

/**
 * The tick at the end of an `OptionCard` row. `ring` (the default) is an empty outline until
 * it is checked, for one-of-these lists; `fill` sits in a grey disc instead, for toggles.
 */
export function CheckCircle({ on, variant = "ring", className }: { on?: boolean; variant?: "ring" | "fill"; className?: string }) {
  return (
    <View
      className={cn(
        "w-6 h-6 rounded-full items-center justify-center ml-3",
        variant === "ring" ? cn("border-2", on ? "bg-primaryDeep border-primaryDeep" : "border-border") : on ? "bg-primaryDeep" : "bg-muted",
        className
      )}
    >
      {on ? <Icon name="checkmark" size={14} color={colors.white} /> : null}
    </View>
  );
}

/**
 * Hub entry for one feature area: coloured icon tile, title, one-line description, live
 * metric. Tappable, so it's a card; pass `last` on the final one to drop the gap below it.
 */
export function FeatureCard({
  icon,
  tone = "primary",
  title,
  description,
  meta,
  onPress,
  last,
}: {
  icon: IconName;
  tone?: Tone;
  title: string;
  description: string;
  meta?: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <OptionCard className={cn(!last && "mb-3")} onPress={onPress}>
      <View className="mr-4">
        <IconTile icon={icon} tone={tone} size={48} />
      </View>
      <View className="flex-1">
        <Text className="font-bold text-base">{title}</Text>
        <Text className="text-[13px] text-textMuted mt-0.5 leading-[18px]">{description}</Text>
        {meta ? (
          <View className="mt-2">
            <Badge label={meta} tone={tone} />
          </View>
        ) : null}
      </View>
      <Icon name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
    </OptionCard>
  );
}

/** Round icon button with a label underneath (the sample's row of four coloured actions). */
export function ActionCircle({
  icon,
  label,
  tone = "primary",
  onPress,
  size = 54,
}: {
  icon: IconName;
  label: string;
  tone?: Tone;
  onPress: () => void;
  size?: number;
}) {
  return (
    <Button variant="ghost" className="h-auto flex-col gap-2 px-1 py-1 active:bg-transparent active:opacity-70" onPress={onPress} accessibilityLabel={label}>
      <IconCircle icon={icon} tone={tone} size={size} />
      <Text className="text-[11px] text-textMuted text-center" numberOfLines={1}>
        {label}
      </Text>
    </Button>
  );
}

/**
 * Nothing here yet: a tinted glyph, a title, a line of detail and, when there is something the
 * user can do about it, the one button that does it (`action`, usually a "Create …" `Button`).
 */
export function EmptyState({ icon, title, detail, action }: { icon: IconName; title: string; detail?: string; action?: React.ReactNode }) {
  return (
    <View className="items-center py-10 px-6">
      <IconCircle icon={icon} size={56} tone="primary" />
      <Text className="font-bold mt-3">{title}</Text>
      {detail ? <Text className="text-sm text-textMuted text-center mt-1">{detail}</Text> : null}
      {action ? <View className="mt-5">{action}</View> : null}
    </View>
  );
}

/** A figure with its unit beside it ("12 used", "$340 in sales"), for a card's numbers row. */
export function Metric({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-row items-baseline mr-4">
      <Text className="text-[15px] font-bold">{value}</Text>
      <Text className="text-xs text-textMuted ml-1">{label}</Text>
    </View>
  );
}

/**
 * The hub hero: three figures side by side, each a tinted circle over a number over a short
 * label that may break onto two lines ("Reservations
today"). Every hub uses this same card so
 * the tabs read as one app.
 */
export function HubStats({ items }: { items: { label: string; value: string; icon: IconName; tone: Tone }[] }) {
  return (
    <Card>
      <View className="flex-row justify-around">
        {items.map((s) => (
          <View key={s.label} className="items-center w-[31%]">
            <IconCircle icon={s.icon} tone={s.tone} size={46} />
            <Text className="text-sm font-bold mt-1.5">{s.value}</Text>
            <Text className="text-[11px] leading-[15px] text-textMuted text-center">{s.label}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Social platforms
// ---------------------------------------------------------------------------

// Ionicons has brand glyphs for every platform except RedNote (Xiaohongshu), which has no
// `icon` here and is drawn by `RedNoteIcon`.
const PLATFORM: Record<SocialPlatform, { label: string; icon?: IconName; color: string }> = {
  instagram: { label: "Instagram", icon: "logo-instagram", color: "#E4405F" },
  facebook: { label: "Facebook", icon: "logo-facebook", color: "#0866FF" },
  tiktok: { label: "TikTok", icon: "logo-tiktok", color: "#000000" },
  youtube: { label: "YouTube", icon: "logo-youtube", color: "#FF0000" },
  rednote: { label: "RedNote", color: "#FF2442" },
};

export function platformLabel(p: SocialPlatform) {
  return PLATFORM[p].label;
}

/**
 * The platform's Ionicons glyph, for places that take an icon name (e.g. `PickerSheet`).
 * Undefined for RedNote: pass a `PlatformIcon` there instead (`PickerSheet`'s `leading`).
 */
export function platformIconName(p: SocialPlatform): IconName | undefined {
  return PLATFORM[p].icon;
}

export function PlatformIcon({ platform, size = 16 }: { platform: SocialPlatform; size?: number }) {
  const p = PLATFORM[platform];
  if (!p.icon) return <RedNoteIcon size={size} />;
  return <Ionicons name={p.icon} size={size} color={p.color} accessibilityLabel={p.label} />;
}

export function PlatformRow({ platforms, size = 15 }: { platforms: SocialPlatform[]; size?: number }) {
  return (
    <View className="flex-row items-center gap-1.5">
      {platforms.map((p) => (
        <PlatformIcon key={p} platform={p} size={size} />
      ))}
    </View>
  );
}

/**
 * The compact white pill that sits on the blue native header's right side. `useHeaderButton`
 * renders it; use it directly only when a header needs it beside another control.
 */
export function HeaderPillButton({ label, icon, onPress, iconOnly }: { label: string; icon?: IconName; onPress: () => void; iconOnly?: boolean }) {
  // `iconOnly` (with an `icon`): a white circle with just the glyph; `label` is still read out.
  if (iconOnly && icon) {
    return (
      <Button size="sm" variant="ghost" className="h-9 w-9 px-0 rounded-full bg-white active:bg-white/90" onPress={onPress} accessibilityLabel={label}>
        <Icon name={icon} size={18} color={colors.primaryDeep} />
      </Button>
    );
  }
  return (
    <Button size="sm" variant="ghost" className="h-9 px-3.5 bg-white active:bg-white/90" onPress={onPress} accessibilityLabel={label}>
      {icon ? <Icon name={icon} size={16} color={colors.primaryDeep} /> : null}
      <Text className="text-primaryDeep">{label}</Text>
    </Button>
  );
}

/** Adds a compact white pill to the blue native header's right side. */
export function useHeaderButton(
  navigation: { setOptions: (options: { headerRight?: () => React.ReactNode }) => void },
  /** Pass `null` to show no button (e.g. on a tab that has its own inline action). */
  options: { label: string; icon?: IconName; onPress: () => void; iconOnly?: boolean } | null
) {
  const { label, icon, onPress, iconOnly } = options ?? { label: "", onPress: () => {} };
  // Latest handler via ref, so re-renders don't reset the header options every time.
  const handler = React.useRef(onPress);
  handler.current = onPress;
  React.useLayoutEffect(() => {
    if (!options) {
      navigation.setOptions({ headerRight: undefined });
      return;
    }
    navigation.setOptions({
      headerRight: () => <HeaderPillButton label={label} icon={icon} iconOnly={iconOnly} onPress={() => handler.current()} />,
    });
  }, [navigation, label, icon, iconOnly, !options]);
}

/** Row of action buttons, right-aligned (card footers). */
/** A labelled block inside a sheet form: small caps label, the controls, then an error or hint line. */
export function FieldGroup({ label, hint, error, children }: { label: string; hint?: string; error?: string | null; children: React.ReactNode }) {
  return (
    <View>
      <Text className="text-xs font-semibold text-textMuted mb-2">{label.toUpperCase()}</Text>
      {children}
      {error ? <Text className="text-xs text-coral mt-2">{error}</Text> : hint ? <Text className="text-xs text-textMuted mt-2">{hint}</Text> : null}
    </View>
  );
}

/**
 * A small pill that fills a form with a common value ("Weekdays", "Lunch 12–3", "3 days"), or
 * picks one of a few short options. Light brand tint; solid brand blue while `selected` — pass
 * whether the form currently holds its value, so a value typed or picked by hand that happens
 * to match lights it up too. Lay several out with `PresetRow`.
 */
export function Preset({ label, onPress, selected = false }: { label: string; onPress: () => void; selected?: boolean }) {
  return (
    <Button size="sm" variant={selected ? "default" : "secondary"} className="h-8 px-3 rounded-full" onPress={onPress} accessibilityState={{ selected }}>
      <Text className="text-xs">{label}</Text>
    </Button>
  );
}

/** A wrapping row of `Preset`s (never a sideways scroller, so every option is in view). */
export function PresetRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <View className={cn("flex-row flex-wrap gap-2", className)}>{children}</View>;
}

/** Pick one of a few short options as a wrapping row of `Preset`s (forms and sheets; page
 *  filters stay on the scrolling `Chips`). */
export function PresetChoice<K extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: readonly (readonly [K, string])[];
  value: K;
  onChange: (k: K) => void;
  className?: string;
}) {
  return (
    <PresetRow className={className}>
      {options.map(([k, label]) => (
        <Preset key={k} label={label} selected={value === k} onPress={() => onChange(k)} />
      ))}
    </PresetRow>
  );
}

const WEEK = [1, 2, 3, 4, 5, 6, 0] as const; // JS weekdays, Monday first
const WEEKDAY_NAME = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_SETS = [
  ["Weekdays", [1, 2, 3, 4, 5]],
  ["Weekends", [6, 0]],
  ["Every day", [1, 2, 3, 4, 5, 6, 0]],
] as const;

/**
 * Days of the week (JS weekdays, 0 = Sun): seven circles, Monday first, with Weekdays /
 * Weekends / Every day presets under them. A picked day is a soft grey, so the brand blue is
 * left to the preset that matches.
 */
export function DayPicker({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  const same = (set: readonly number[]) => set.length === days.length && set.every((d) => days.includes(d));
  return (
    <View>
      <View className="flex-row gap-1.5">
        {WEEK.map((d) => {
          const on = days.includes(d);
          return (
            <Button
              key={d}
              size="sm"
              variant="outline"
              className={cn("flex-1 px-0 rounded-full", on && "bg-muted border-textMuted/40")}
              onPress={() => onChange(on ? days.filter((x) => x !== d) : [...days, d])}
              accessibilityState={{ selected: on }}
              accessibilityLabel={WEEKDAY_NAME[d]}
            >
              <Text className={cn("text-xs", on ? "font-bold text-text" : "text-textMuted")}>{WEEKDAY_NAME[d].slice(0, 2)}</Text>
            </Button>
          );
        })}
      </View>
      <PresetRow className="mt-2">
        {DAY_SETS.map(([label, set]) => (
          <Preset key={label} label={label} selected={same(set)} onPress={() => onChange([...set])} />
        ))}
      </PresetRow>
    </View>
  );
}

export function Actions({ children, className }: { children: React.ReactNode; className?: string }) {
  return <View className={cn("flex-row justify-end gap-2 mt-3", className)}>{children}</View>;
}

export { Button, Text, shadows };
