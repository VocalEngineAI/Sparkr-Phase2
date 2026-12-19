const { colors, radii } = require("@sparkr/ui/theme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}", "../../packages/ui/components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // The customer app's page is near-white rather than the business app's cream; its
      // hairlines/outlines are the same soft blue as the search pill (`muted`) rather than the
      // cream line (which reads as white on the near-white page); and its controls (field
      // underlines, outline buttons) take the clearer sky blue so they stand apart from dividers.
      colors: { ...colors, background: colors.paper, border: colors.muted, control: colors.primaryLight },
      borderRadius: {
        card: `${radii.card}px`,
        band: `${radii.band}px`,
        tile: `${radii.tile}px`,
        "4xl": "32px",
      },
      // DM Sans ships as separate static files per weight, so these map Tailwind's
      // existing font-weight utilities (font-normal, font-bold, …) onto the right
      // file instead of a numeric font-weight, which React Native ignores for
      // custom fonts. Keep the key names matching Tailwind's default fontWeight
      // scale so every existing font-* className keeps working unchanged.
      fontFamily: {
        normal: ["DMSans_400Regular"],
        medium: ["DMSans_500Medium"],
        semibold: ["DMSans_600SemiBold"],
        bold: ["DMSans_700Bold"],
        extrabold: ["DMSans_800ExtraBold"],
      },
    },
  },
  plugins: [],
};
