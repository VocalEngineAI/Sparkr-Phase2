// Shared design tokens for the two React Native apps (business-app, customer-app).
// Plain JS (not .ts) so Tailwind's Node-based config loader can `require()` it directly
// without a TS loader. Imported into each app's tailwind.config.js `theme.extend` so both
// apps render the same palette. admin-web (Next.js) keeps its own Tailwind config.
//
// Visual language (the customer app's, now the theme of both apps): a near-white page with
// flat tops, white cards floating on a soft shadow, soft sky-blue hairlines, and the Sparkr
// brand colours taken from the app tile and the star mascot:
//   - the tile's cyan → blue gradient gives the primary teal and the bright cyan highlight
//   - the mascot's teal cap gives the same teal a second home
//   - the mascot's star body and sparkles give the gold accent
//   - the mascot's cheeks give the coral used for warnings and destructive actions

const palette = {
  cream: "#FBF5EC", // the first palette's warm page; kept as a token, no longer the page
  paper: "#FDFCFA", // near-white page (both apps' background)
  white: "#FFFFFF", // cards, inputs, sheets
  tint: "#EAF8FB", // soft fills inside cards (chips, tracks, inner boxes)

  // The logo tile's gradient, sampled: a bright cyan running into a vivid blue. These three
  // are one ramp — `teal` is the top of it, `tealDeep` the middle, `deepBlue` the end — so a
  // band can fade through them and a flat surface can sit at any point without clashing.
  teal: "#06C3D6", // primary: the brand colour, used wherever it is a fill
  tealDeep: "#0B86D8", // the same ramp, far enough down to carry white text (and to BE text)
  tealDark: "#0A6FB4", // pressed `tealDeep`
  tealTint: "#D6F6FA", // light teal fills, selected chips, icon circles
  tealMuted: "#CDEFFB", // secondary text on a band
  cyan: "#1DE8E0", // brightest corner of the tile gradient: highlights, sparkles
  deepBlue: "#0A6BF5", // blue end of the tile gradient: the bottom of every band

  // Mascot colours.
  gold: "#F2B33D", // the star body and its sparkles: accent shapes, warm tiles
  goldTint: "#FDF0D2",
  coral: "#F4787C", // the cheeks: expenses, destructive, urgent
  coralTint: "#FEE7E8",
  cherry: "#F23A4C", // a brighter, saturated red than coral: a liked heart

  green: "#1FB58C", // success, income — kept teal-leaning so it sits with the brand
  greenTint: "#DCF3EC",
  ink: "#16304A", // headings and body text (the wordmark's deep navy)
  slate: "#7C8A9C", // secondary text
  line: "#EBE5DB", // hairlines on cream and inside white cards
};

const colors = {
  ...palette,
  // Semantic tokens used by screens (className="bg-primary", "text-textMuted", …).
  primary: palette.teal,
  // The brand colour where it has to be legible: white text on it (bands under a native
  // header, the default Button) or it as text / a small icon on a light surface.
  primaryDeep: palette.tealDeep,
  primaryDark: palette.tealDark,
  primaryTint: palette.tealTint,
  primaryLight: palette.tealMuted, // muted text on the primary band
  onPrimary: palette.white, // text and icons on the primary band
  accent: palette.gold,
  accentTint: palette.goldTint,
  success: palette.green,
  successTint: palette.greenTint,
  warning: palette.coral,
  warningTint: palette.coralTint,
  background: palette.paper, // the page
  surface: palette.white, // cards, inputs and sheets on the page
  muted: palette.tint, // soft fills inside cards (the search pill, chips, tracks)
  text: palette.ink,
  textMuted: palette.slate,
  // Hairlines and dividers are the same soft blue as the search pill: the cream `line` reads
  // as white on the near-white page.
  border: palette.tint,
  // Outline of interactive controls (field underlines, outline buttons): a clearer sky blue so
  // they stand apart from dividers.
  control: palette.tealMuted,
  // Colour-name aliases kept so existing classNames keep resolving. `blue*` was the old
  // periwinkle primary and now points at the brand teal; `peach*` at the mascot gold.
  blue: palette.teal,
  blueDark: palette.tealDark,
  blueTint: palette.tealTint,
  blueMuted: palette.tealMuted,
  peach: palette.gold,
  peachTint: palette.goldTint,
  // Legacy aliases from the first palette.
  linen: palette.cream,
  navy: palette.ink,
  amber: palette.gold,
};

// Elevation presets for floating cards. RN needs the iOS shadow props and Android
// `elevation` together; pass these as `style`.
const shadows = {
  card: {
    shadowColor: "#123A4A",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  raised: {
    shadowColor: "#123A4A",
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  bar: {
    shadowColor: "#123A4A",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
};

const radii = { card: 24, band: 32, pill: 999, tile: 16 };

module.exports = { colors, palette, shadows, radii };
