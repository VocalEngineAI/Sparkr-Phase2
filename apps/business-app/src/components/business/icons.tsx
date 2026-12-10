import React, { createContext, useContext } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  Activity,
  AlarmClock,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Banknote,
  Bell,
  BookOpen,
  Bookmark,
  Building2,
  CalendarDays,
  Camera,
  Clapperboard,
  GalleryVerticalEnd,
  Smartphone,
  Video,
  ChartNoAxesCombined,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleArrowUp,
  CircleCheck,
  CirclePlus,
  CircleX,
  Clock,
  Coffee,
  Coins,
  Compass,
  Copy,
  CreditCard,
  Dumbbell,
  Ellipsis,
  Eye,
  EyeOff,
  FileText,
  Flower2,
  Gift,
  Globe,
  Hand,
  Heart,
  Hourglass,
  House,
  Images,
  Inbox,
  Info,
  LayoutGrid,
  Leaf,
  LifeBuoy,
  Link,
  LocateFixed,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  MessagesSquare,
  Minus,
  Navigation,
  Palette,
  Pause,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Receipt,
  RotateCw,
  Scissors,
  Search,
  Send,
  SendHorizontal,
  Settings,
  Share,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Tag,
  Tags,
  Ticket,
  Trash2,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Unlink,
  User,
  Users,
  UtensilsCrossed,
  Wallet,
  Wine,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react-native";
import { colors } from "@sparkr/ui";

// The app's one icon component. Screens and kit pieces name icons the Ionicons way
// ("calendar-outline"); `Icon` draws that name in the icon set the surrounding tree asks for.
//
// - Business (the default) draws Ionicons, exactly as before.
// - The influencer tabs sit inside `<IconSet value="lucide">` and get Lucide's outline set:
//   one stroke weight (1.75px at every size), sizes snapped to 16 / 20 / 24, outline only
//   (`filled` is for a real on-state such as a saved bookmark).
//
// Brand marks (`logo-*`) have no Lucide equivalent and stay on Ionicons in either set, so
// Instagram / TikTok / YouTube read as their real logos.

export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export type IconSetName = "ionicons" | "lucide";

const IconSetContext = createContext<IconSetName>("ionicons");
export const IconSet = IconSetContext.Provider;
export const useIconSet = () => useContext(IconSetContext);

/** Lucide stroke width, in screen pixels at every size. */
export const ICON_STROKE = 1.75;
/** The three icon sizes: inline with text, in buttons / fields / rows, and nav / prominent. */
export const ICON_SIZE = { inline: 16, control: 20, nav: 24 } as const;

/**
 * Ionicons name (without `-outline` / `-sharp`) → Lucide icon. The single map for the app:
 * add a row here rather than importing Lucide in a screen.
 */
const LUCIDE: Record<string, LucideIcon> = {
  // navigation & chrome
  home: House,
  compass: Compass,
  grid: LayoutGrid,
  "ellipsis-horizontal": Ellipsis,
  "chevron-forward": ChevronRight,
  "chevron-back": ChevronLeft,
  "chevron-down": ChevronDown,
  "chevron-up": ChevronUp,
  "arrow-forward": ArrowRight,
  "arrow-back": ArrowLeft,
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
  "arrow-up-circle": CircleArrowUp,
  "swap-vertical": ArrowUpDown,
  close: X,
  "close-circle": CircleX,
  add: Plus,
  "add-circle": CirclePlus,
  remove: Minus,
  search: Search,
  options: SlidersHorizontal,
  settings: Settings,
  notifications: Bell,
  "log-out": LogOut,
  eye: Eye,
  "eye-off": EyeOff,
  "lock-closed": Lock,
  // status
  checkmark: Check,
  "checkmark-circle": CircleCheck,
  "checkmark-done": CheckCheck,
  "alert-circle": CircleAlert,
  warning: TriangleAlert,
  "information-circle": Info,
  information: Info,
  alert: CircleAlert,
  pause: Pause,
  "help-buoy": LifeBuoy,
  "shield-checkmark": ShieldCheck,
  "trending-up": TrendingUp,
  "trending-down": TrendingDown,
  pulse: Activity,
  // campaigns, messages, people
  megaphone: Megaphone,
  "paper-plane": Send,
  send: SendHorizontal,
  chatbubbles: MessagesSquare,
  chatbubble: MessageSquare,
  "chatbubble-ellipses": MessageSquare,
  "mail-unread": Mail,
  mail: Mail,
  "file-tray": Inbox,
  person: User,
  people: Users,
  "hand-left": Hand,
  "hand-right": Hand,
  "share-social": Share2,
  share: Share,
  link: Link,
  unlink: Unlink,
  images: Images,
  film: Clapperboard,
  albums: GalleryVerticalEnd,
  videocam: Video,
  "phone-portrait": Smartphone,
  camera: Camera,
  create: Pencil,
  pencil: Pencil,
  trash: Trash2,
  copy: Copy,
  "document-text": FileText,
  sparkles: Sparkles,
  star: Star,
  heart: Heart,
  bookmark: Bookmark,
  trophy: Trophy,
  flash: Zap,
  // time & place
  calendar: CalendarDays,
  time: Clock,
  alarm: AlarmClock,
  hourglass: Hourglass,
  location: MapPin,
  pin: MapPin,
  locate: LocateFixed,
  navigate: Navigation,
  globe: Globe,
  call: Phone,
  // money & offers
  wallet: Wallet,
  cash: Banknote,
  card: CreditCard,
  receipt: Receipt,
  pricetag: Tag,
  pricetags: Tags,
  ticket: Ticket,
  gift: Gift,
  "qr-code": QrCode,
  "stats-chart": ChartNoAxesCombined,
  coins: Coins,
  refresh: RotateCw,
  // business categories
  restaurant: UtensilsCrossed,
  cafe: Coffee,
  wine: Wine,
  "color-palette": Palette,
  leaf: Leaf,
  cut: Scissors,
  flower: Flower2,
  barbell: Dumbbell,
  storefront: Store,
  business: Building2,
  book: BookOpen,
};

/** The Lucide icon for an Ionicons name, or undefined when there's none (brand logos). */
export function lucideFor(name: string): LucideIcon | undefined {
  return LUCIDE[name.replace(/-(outline|sharp)$/, "")];
}

/** 16 / 20 / 24 (anything bigger is a glyph inside a large tile and keeps its size). */
function snap(size: number) {
  if (size <= 17) return ICON_SIZE.inline;
  if (size <= 21) return ICON_SIZE.control;
  if (size <= 26) return ICON_SIZE.nav;
  return size;
}

export function Icon({
  name,
  size = ICON_SIZE.control,
  color = colors.text,
  filled,
  style,
  accessibilityLabel,
}: {
  name: IconName;
  size?: number;
  color?: string;
  /** Lucide only: fill the shape too, for a real on-state (saved, favourite, active tab). */
  filled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const set = useIconSet();
  const L = set === "lucide" ? lucideFor(name) : undefined;
  if (L) {
    const s = snap(size);
    return (
      <L
        size={s}
        color={color}
        strokeWidth={ICON_STROKE}
        nonScalingStroke
        fill={filled ? color : "none"}
        style={style as never}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }
  if (set === "lucide" && __DEV__ && !name.startsWith("logo-")) console.warn(`[Icon] no Lucide icon for "${name}"; add it to LUCIDE in icons.tsx`);
  return <Ionicons name={name} size={size} color={color} style={style as never} accessibilityLabel={accessibilityLabel} />;
}
