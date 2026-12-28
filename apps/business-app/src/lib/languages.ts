// The app's language list (business and influencer sides share it): English, Simplified
// Chinese, Vietnamese, Spanish, Korean, Japanese, French, Italian, Hindi, Thai. Mocked —
// picking one only saves the preference; there's no translation system yet.
export const LANGUAGES = [
  ["en", "English"],
  ["zh", "简体中文"],
  ["vi", "Tiếng Việt"],
  ["es", "Español"],
  ["ko", "한국어"],
  ["ja", "日本語"],
  ["fr", "Français"],
  ["it", "Italiano"],
  ["hi", "हिन्दी"],
  ["th", "ไทย"],
] as const;

export type LanguageKey = (typeof LANGUAGES)[number][0];
