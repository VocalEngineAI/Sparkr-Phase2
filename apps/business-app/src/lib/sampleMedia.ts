import type { ImageSourcePropType } from "react-native";
import type { VideoSource } from "expo-video";
import { mockBusinessPosts, type BusinessPost, type ScheduledSocialPost } from "@sparkr/shared";

// Media for the sample business posts until uploads come with the backend. Mock data in
// @sparkr/shared can't `require()` app assets, so the app maps sample posts to media here.
// Posts made on the device carry their own `mediaUri` and never reach this.
//
// Photos are 1080px copies of `photos/` (the brand logos there are left out on purpose);
// reels play straight from `videos/` (`splash1.mp4` is the splash animation, not a reel).
// Each kind cycles through its files in the order the posts are listed.

const PHOTOS: ImageSourcePropType[] = [
  require("../../assets/posts/dining-room.jpg"),
  require("../../assets/posts/salon.jpg"),
  require("../../assets/posts/filming-dance.jpg"),
  require("../../assets/posts/tripod-shoot.jpg"),
  require("../../assets/posts/social-apps.jpg"),
];

/** The sample photos, for the business profile's starting gallery. */
export const SAMPLE_PHOTOS = PHOTOS;

const REELS: VideoSource[] = [
  require("../../videos/8908335-hd_1080_1920_25fps.mp4"),
  require("../../videos/13929685-uhd_2160_3840_24fps.mp4"),
  require("../../videos/16310025_2160_3840_25fps.mp4"),
  require("../../videos/7440200-uhd_2160_4096_25fps.mp4"),
];

/** Position among the sample posts of its kind (-1 for posts made on the device). */
const slot = (p: BusinessPost) => mockBusinessPosts.filter((x) => x.kind === p.kind).findIndex((x) => x.id === p.id);

/** The sample photo for a mock photo post without its own media (else undefined). */
export function samplePhoto(p: BusinessPost): ImageSourcePropType | undefined {
  if (p.mediaUri || p.kind !== "photo") return undefined;
  const i = slot(p);
  return i < 0 ? undefined : PHOTOS[i % PHOTOS.length];
}

/** The sample clip for a mock reel without its own media (else undefined). */
export function sampleReel(p: BusinessPost): VideoSource | undefined {
  if (p.mediaUri || p.kind !== "video") return undefined;
  const i = slot(p);
  return i < 0 ? undefined : REELS[i % REELS.length];
}

// ---------------------------------------------------------------------------
// Media library (social planner)
// ---------------------------------------------------------------------------

/** One photo or clip the business can schedule: bundled sample media, or a file picked on the device. */
export type LibraryMedia = {
  id: string;
  kind: "photo" | "video";
  label: string;
  image?: ImageSourcePropType;
  clip?: VideoSource;
  /** Picked on the device. */
  uri?: string;
};

export const MEDIA_LIBRARY: LibraryMedia[] = [
  { id: "lib_dining", kind: "photo", label: "Dining room", image: PHOTOS[0] },
  { id: "lib_clip_1", kind: "video", label: "Clip 1", clip: REELS[0] },
  { id: "lib_salon", kind: "photo", label: "Salon", image: PHOTOS[1] },
  { id: "lib_dance", kind: "photo", label: "Filming a dance", image: PHOTOS[2] },
  { id: "lib_clip_2", kind: "video", label: "Clip 2", clip: REELS[1] },
  { id: "lib_tripod", kind: "photo", label: "Tripod shoot", image: PHOTOS[3] },
  { id: "lib_clip_3", kind: "video", label: "Clip 3", clip: REELS[2] },
  { id: "lib_social", kind: "photo", label: "Social apps", image: PHOTOS[4] },
  { id: "lib_clip_4", kind: "video", label: "Clip 4", clip: REELS[3] },
];

/** The media a social post carries, if any. */
export function socialPostMedia(p: ScheduledSocialPost): LibraryMedia | undefined {
  if (p.mediaUri) return { id: p.id, kind: p.mediaKind ?? "photo", label: "", uri: p.mediaUri };
  return MEDIA_LIBRARY.find((m) => m.id === p.mediaId);
}
