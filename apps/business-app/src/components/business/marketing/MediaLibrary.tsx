import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialIcons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import type { LibraryMedia } from "../../../lib/sampleMedia";
import { G, GText } from "../google";
import { Button } from "../kit";
import { MediaThumb } from "./MediaThumb";

// The media library, Later style: everything the business can post lives here first, then
// gets dropped onto the calendar. Two shapes of it:
//  · MediaDock — docked to the bottom of the Calendar tab, a strip of thumbnails you pick
//    from and then tap a day (Later's drag-from-library, made tap-friendly);
//  · MediaGrid — the full Media tab, a three-column grid with an Upload tile.

/** A library item's little overlays: clip marker and "Planned" when a scheduled post uses it. */
function Overlays({ m, used, compact }: { m: LibraryMedia; used: boolean; compact?: boolean }) {
  return (
    <>
      {used ? (
        <View
          pointerEvents="none"
          style={{ position: "absolute", left: 4, bottom: 4, flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "rgba(31,42,72,0.65)", borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 }}
        >
          <MaterialIcons name="event" size={10} color={colors.white} />
          {compact ? null : (
            <GText variant="caption" color={colors.white} style={{ fontSize: 10 }}>
              Planned
            </GText>
          )}
        </View>
      ) : null}
    </>
  );
}

export function MediaDock({
  library,
  placing,
  usedIds,
  onPick,
  onUpload,
}: {
  library: LibraryMedia[];
  placing: LibraryMedia | null;
  usedIds: Set<string>;
  onPick: (m: LibraryMedia | null) => void;
  onUpload: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(true);
  return (
    <View
      style={[
        {
          backgroundColor: colors.white,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingBottom: insets.bottom + 8,
        },
        shadows.card,
        { shadowOffset: { width: 0, height: -4 }, elevation: 12 },
      ]}
    >
      {/* Handle row: tap to fold the strip away */}
      <Button
        variant="ghost"
        className="h-auto flex-row items-center justify-start gap-3 rounded-none px-5 pt-2 pb-2 active:bg-transparent"
        onPress={() => setOpen((o) => !o)}
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Media library, ${open ? "collapse" : "expand"}`}
      >
        <View style={{ flex: 1 }}>
          <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: G.border, marginBottom: 8 }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <MaterialIcons name="photo-library" size={18} color={G.blueText} />
            <GText variant="label" style={{ flex: 1 }}>
              Media library
            </GText>
            <GText variant="caption" color={placing ? G.blueText : G.textSecondary}>
              {placing ? "Now tap a day" : "Pick, then tap a day"}
            </GText>
            <MaterialIcons name={open ? "expand-more" : "expand-less"} size={22} color={G.textSecondary} />
          </View>
        </View>
      </Button>

      {open ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 6, paddingTop: 2 }}>
          <Button
            variant="ghost"
            className="h-[84px] w-[66px] flex-col gap-1 rounded-xl p-0 bg-primaryTint active:bg-primaryTint active:opacity-80"
            style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: G.blueText }}
            onPress={onUpload}
            accessibilityLabel="Upload a photo or video"
          >
            <MaterialIcons name="add" size={24} color={G.blueText} />
            <GText variant="caption" weight="medium" color={G.blueText} style={{ fontSize: 11 }}>
              Upload
            </GText>
          </Button>
          {library.map((m) => {
            const on = placing?.id === m.id;
            return (
              <Button
                key={m.id}
                variant="ghost"
                className="h-[84px] w-[66px] p-0 rounded-xl active:bg-transparent active:opacity-80"
                style={{ overflow: "hidden", borderWidth: on ? 3 : 0, borderColor: G.blueText }}
                onPress={() => onPick(on ? null : m)}
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${m.kind === "video" ? "Clip" : "Photo"}${m.label ? `: ${m.label}` : ""}. Pick, then tap a day`}
              >
                <MediaThumb media={m} still={m.kind === "video"} iconSize={16} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
                <Overlays m={m} used={usedIds.has(m.id)} compact />
                {on ? (
                  <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: G.blueTint + "99", alignItems: "center", justifyContent: "center" }}>
                    <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: G.blueText, alignItems: "center", justifyContent: "center" }}>
                      <MaterialIcons name="check" size={16} color={colors.white} />
                    </View>
                  </View>
                ) : null}
              </Button>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
}

const GAP = 3;

export function MediaGrid({
  library,
  usedIds,
  onPress,
  onUpload,
}: {
  library: LibraryMedia[];
  usedIds: Set<string>;
  onPress: (m: LibraryMedia) => void;
  onUpload: () => void;
}) {
  const [width, setWidth] = useState(0);
  const tile = Math.floor((width - GAP * 2) / 3);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {tile > 0 ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: GAP }}>
          <Button
            variant="ghost"
            className="h-auto flex-col gap-1 rounded-xl p-0 bg-primaryTint active:bg-primaryTint active:opacity-80"
            style={{ width: tile, height: tile * 1.25, borderWidth: 1.5, borderStyle: "dashed", borderColor: G.blueText }}
            onPress={onUpload}
            accessibilityLabel="Upload a photo or video"
          >
            <MaterialIcons name="cloud-upload" size={28} color={G.blueText} />
            <GText variant="label" color={G.blueText}>
              Upload
            </GText>
          </Button>
          {library.map((m) => (
            <Button
              key={m.id}
              variant="ghost"
              className="h-auto p-0 rounded-xl active:bg-transparent active:opacity-80"
              style={{ width: tile, height: tile * 1.25, overflow: "hidden" }}
              onPress={() => onPress(m)}
              accessibilityLabel={`${m.kind === "video" ? "Clip" : "Photo"}${m.label ? `: ${m.label}` : ""}${usedIds.has(m.id) ? ", planned" : ""}. Options`}
            >
              <MediaThumb media={m} iconSize={22} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} />
              <Overlays m={m} used={usedIds.has(m.id)} />
            </Button>
          ))}
        </View>
      ) : null}
    </View>
  );
}
