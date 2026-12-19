export declare const palette: {
  cream: string;
  paper: string;
  white: string;
  tint: string;
  teal: string;
  tealDeep: string;
  tealDark: string;
  tealTint: string;
  tealMuted: string;
  cyan: string;
  deepBlue: string;
  gold: string;
  goldTint: string;
  coral: string;
  coralTint: string;
  cherry: string;
  green: string;
  greenTint: string;
  ink: string;
  slate: string;
  line: string;
};

export declare const colors: typeof palette & {
  primary: string;
  primaryDeep: string;
  primaryDark: string;
  primaryTint: string;
  primaryLight: string;
  onPrimary: string;
  accent: string;
  accentTint: string;
  success: string;
  successTint: string;
  warning: string;
  warningTint: string;
  background: string;
  surface: string;
  muted: string;
  text: string;
  textMuted: string;
  border: string;
  control: string;
  blue: string;
  blueDark: string;
  blueTint: string;
  blueMuted: string;
  peach: string;
  peachTint: string;
  linen: string;
  navy: string;
  amber: string;
};

export type Shadow = {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
  elevation: number;
};

export declare const shadows: { card: Shadow; raised: Shadow; bar: Shadow };
export declare const radii: { card: number; band: number; pill: number; tile: number };
