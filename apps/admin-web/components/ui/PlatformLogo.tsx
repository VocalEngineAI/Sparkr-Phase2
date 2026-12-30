import { siFacebook, siInstagram, siTiktok, siXiaohongshu, siYoutube } from "simple-icons";

// Each platform's official mark (simple-icons' path data, the same source most products use
// for this), drawn in its own brand colour with no background tile — a square frame doesn't
// fit every one of these shapes well. Dimmed to grey when `off` (not verified / not linked).
const ICON: Record<string, { path: string; hex: string }> = {
  instagram: siInstagram,
  tiktok: siTiktok,
  facebook: siFacebook,
  youtube: siYoutube,
  rednote: siXiaohongshu,
};

// Xiaohongshu's mark reads smaller than the others at the same box size, so it gets a bump.
const SCALE: Record<string, number> = { rednote: 1.35 };

export function PlatformLogo({ platform, size = 14, off = false }: { platform: string; size?: number; off?: boolean }) {
  const icon = ICON[platform];
  if (!icon) return null;
  const s = Math.round(size * (SCALE[platform] ?? 1));
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={off ? "#7C8A9C" : `#${icon.hex}`} className="shrink-0" aria-label={platform}>
      <path d={icon.path} />
    </svg>
  );
}
