// Shared design tokens for the two React Native apps (business-app, customer-app).
// Plain JS (not .ts) so Tailwind's Node-based config loader can `require()` it directly
// without a TS loader. Imported into each app's tailwind.config.js `theme.extend` so both
// apps render the same palette. admin-web (Next.js) keeps its own Tailwind config.
//
// Visual language (see sample.jpeg in the repo root): a warm cream page, periwinkle-blue
// header bands and pill buttons, white cards that float on a soft shadow, and coral /
// peach accents used as small shapes, chart bars and status colours.

const palette = {
  cream: "#FBF5EC", // page background
  white: "#FFFFFF", // cards, inputs, sheets
  tint: "#F1F3FB", // soft fills inside cards (chips, tracks, inner boxes)
  blue: "#5D78E3", // primary: bands, buttons, active states
  blueDark: "#4A64CC", // pressed primary
  blueTint: "#E4E9FB", // light blue fills, selected chips, icon circles
  blueMuted: "#D6DDFA", // secondary text on blue
  coral: "#EC6F6F", // expenses, destructive, urgent
  coralTint: "#FDE7E7",
  peach: "#F4A563", // accent shapes, highlights, warm tiles
  peachTint: "#FDEBDD",
  green: "#43B387", // success, income
  greenTint: "#E3F5EE",
  ink: "#1F2A48", // headings and body text
  slate: "#8B93A7", // secondary text
  line: "#EEE8DE", // hairlines on cream and inside white cards
};

const colors = {
  ...palette,
  // Semantic tokens used by screens (className="bg-primary", "text-textMuted", …).
  primary: palette.blue,
  primaryDark: palette.blueDark,
  primaryTint: palette.blueTint,
  primaryLight: palette.blueMuted, // muted text on blue
  onPrimary: palette.white, // text and icons on blue
  accent: palette.peach,
  accentTint: palette.peachTint,
  success: palette.green,
  successTint: palette.greenTint,
  warning: palette.coral,
  warningTint: palette.coralTint,
  background: palette.cream, // the page
  surface: palette.white, // cards, inputs and sheets on the page
  muted: palette.tint, // soft fills inside cards
  text: palette.ink,
  textMuted: palette.slate,
  border: palette.line,
  // Legacy aliases from the first palette, kept so older classNames still resolve.
  linen: palette.cream,
  navy: palette.ink,
  amber: palette.peach,
};

// Elevation presets for floating cards. RN needs the iOS shadow props and Android
// `elevation` together; pass these as `style`.
const shadows = {
  card: {
    shadowColor: "#2B3A67",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  raised: {
    shadowColor: "#2B3A67",
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  bar: {
    shadowColor: "#2B3A67",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
};

const radii = { card: 24, band: 32, pill: 999, tile: 16 };

module.exports = { colors, palette, shadows, radii };
