const { colors, radii } = require("@sparkr/ui/theme");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}", "../../packages/ui/components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      // Both apps share the one palette from packages/ui/theme.js (near-white page, soft blue
      // hairlines, sky-blue controls); nothing is overridden per app.
      colors,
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
