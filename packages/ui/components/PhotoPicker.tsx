import React from "react";
import { ScrollView, View } from "react-native";
import { colors, shadows } from "../theme";
import { Button } from "./ui/button";
import { Text } from "./ui/text";
import { Icon } from "./icons";
import { Photo } from "./Photo";
import { GUTTER } from "./kit";
import { pickPhoto } from "../lib/media";

// The photo controls every create / edit form uses, so a deal, a promotion, a voucher, an
// event and the business profile all add their pictures the same way, and everything the
// customer app shows a photo for has somewhere on the business side to add one.
//
// `PhotoField`: one photo in a rounded frame. Empty, it is a soft tinted frame with a camera
// and "Add photo"; filled, it shows the photo with a Change pill and a ✕. `PhotoStrip`: several
// photos in a sideways row behind an add tile; the first is the cover (tap another to make it
// the cover, ✕ removes). Both pick from the library through `lib/media` unless given `pick`.

const RADIUS = 20;

export function PhotoField({
  uri,
  onChange,
  aspect = 16 / 9,
  label = "Add photo",
  square,
  pick,
  className,
}: {
  uri?: string | null;
  onChange: (uri: string | null) => void;
  /** Width ÷ height of the frame (16:9 by default; ignored with `square`). */
  aspect?: number;
  label?: string;
  /** A square crop and frame (logos, tiles). */
  square?: boolean;
  /** Picker to use instead of the library picker. */
  pick?: () => Promise<string | null>;
  className?: string;
}) {
  const choose = async () => {
    const next = pick ? await pick() : await pickPhoto({ square, wide: !square && aspect >= 1.6 });
    if (next) onChange(next);
  };
  const ratio = square ? 1 : aspect;
  if (!uri)
    return (
      <Button
        variant="ghost"
        className={`h-auto w-full flex-col gap-1.5 bg-muted active:bg-muted active:opacity-80 ${className ?? ""}`}
        style={{ aspectRatio: ratio, borderRadius: RADIUS, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.control }}
        onPress={choose}
        accessibilityLabel={label}
      >
        <Icon name="camera-outline" size={26} color={colors.primaryDeep} />
        <Text className="text-sm font-semibold text-primaryDeep">{label}</Text>
      </Button>
    );
  return (
    <View className={className} style={{ aspectRatio: ratio, borderRadius: RADIUS }}>
      <Button
        variant="ghost"
        className="h-auto w-full p-0 items-stretch bg-transparent active:bg-transparent active:opacity-90"
        style={{ aspectRatio: ratio, borderRadius: RADIUS, overflow: "hidden" }}
        onPress={choose}
        accessibilityLabel="Change photo"
      >
        <Photo uri={uri} fill />
      </Button>
      {/* Change, as a small white pill on the photo; ✕ takes the photo off. */}
      <Button
        variant="ghost"
        size="sm"
        className="absolute bottom-2.5 right-2.5 h-8 px-3 bg-surface active:bg-surface active:opacity-80"
        style={shadows.card}
        onPress={choose}
        accessibilityLabel="Change photo"
      >
        <Icon name="camera-outline" size={14} color={colors.text} />
        <Text className="text-xs">Change</Text>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-surface active:bg-surface active:opacity-80"
        style={shadows.card}
        onPress={() => onChange(null)}
        accessibilityLabel="Remove photo"
      >
        <Icon name="close" size={16} color={colors.text} />
      </Button>
    </View>
  );
}

export function PhotoStrip({
  photos,
  onChange,
  max,
  size = 96,
  portrait,
  coverLabel = "Cover",
  addLabel = "Add photo",
  pick,
  inset,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  max?: number;
  size?: number;
  /** Taller tiles (menu pages, posters). */
  portrait?: boolean;
  /** Badge on the first photo; null for none. */
  coverLabel?: string | null;
  addLabel?: string;
  pick?: () => Promise<string | null>;
  /** In a sheet (no page gutter): don't bleed to the screen edge. */
  inset?: boolean;
}) {
  const h = portrait ? Math.round(size * 1.3) : size;
  const add = async () => {
    const next = pick ? await pick() : await pickPhoto();
    if (next) onChange([...photos, next]);
  };
  const remove = (i: number) => onChange(photos.filter((_, j) => j !== i));
  const lead = (i: number) => onChange([photos[i], ...photos.filter((_, j) => j !== i)]);
  const full = max !== undefined && photos.length >= max;
  const what = coverLabel ? coverLabel.toLowerCase() : "first";
  return (
    <ScrollView
      horizontal
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      style={inset ? undefined : { marginHorizontal: -GUTTER }}
      contentContainerStyle={{ paddingHorizontal: inset ? 0 : GUTTER, gap: 10, paddingVertical: 4 }}
    >
      {full ? null : (
        <Button
          variant="ghost"
          className="flex-col gap-1 p-0 bg-muted active:bg-muted active:opacity-80"
          style={{ width: size, height: h, borderRadius: 16, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.control }}
          onPress={add}
          accessibilityLabel={addLabel}
        >
          <Icon name="add" size={24} color={colors.primaryDeep} />
          <Text className="text-xs font-semibold text-primaryDeep text-center px-1">{addLabel}</Text>
        </Button>
      )}
      {photos.map((uri, i) => (
        <View key={`${uri}-${i}`} style={{ width: size, height: h }}>
          <Button
            variant="ghost"
            className="p-0 active:bg-transparent active:opacity-80"
            style={{ width: size, height: h, borderRadius: 16, overflow: "hidden" }}
            onPress={() => lead(i)}
            disabled={i === 0}
            accessibilityLabel={i === 0 ? `Photo 1, the ${what}` : `Photo ${i + 1}. Make it the ${what}`}
          >
            <Photo uri={uri} fill />
            {i === 0 && coverLabel ? (
              <View className="absolute left-1.5 top-1.5 rounded-full px-2 py-0.5" style={{ backgroundColor: "rgba(22,48,74,0.6)" }}>
                <Text className="text-white text-[10px] font-bold">{coverLabel}</Text>
              </View>
            ) : null}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-surface active:bg-surface active:opacity-80"
            style={shadows.card}
            onPress={() => remove(i)}
            accessibilityLabel={`Remove photo ${i + 1}`}
          >
            <Icon name="close" size={14} color={colors.text} />
          </Button>
        </View>
      ))}
    </ScrollView>
  );
}
