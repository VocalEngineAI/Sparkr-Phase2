import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { BusinessPost, MediaLayout, Voucher } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Text } from "../kit";
import { PickerSheet, SelectField } from "../Picker";
import { MediaFrame } from "./MediaFrame";
import { MediaLayoutEditor } from "./MediaLayoutEditor";
import { pickMedia, type PickedMedia } from "../../../lib/media";

// Feature 8: a post to the business profile and the customer discovery feed. One photo or
// video, framed in the Adjust step exactly as it will display (square post / 4:5 reel), a
// caption (typed or drafted by AI), and optionally a voucher the post links to. Posting is free.

let nextId = 1;

// Stand-in for the AI caption generator until the LLM is wired up: a few Tang Sushie drafts,
// cycled on "Try another", with a line for the linked voucher when there is one.
const AI_DRAFTS: Record<"photo" | "video", string[]> = {
  photo: [
    "Fresh in this morning 🍣 torched yellowtail, yuzu kosho, and a counter seat with your name on it.",
    "Hand rolls, still warm. Chinatown's worst-kept secret, open till late tonight.",
    "Twelve seats, one chef, zero shortcuts. Omakase at Tang Sushie, Grand St.",
  ],
  video: [
    "Behind the counter at Tang Sushie 🔪 watch tonight's bluefin come apart, piece by piece.",
    "Friday at the counter: sake on tap, hand rolls on repeat. Sound on.",
    "From the market to your plate in under twelve hours. This is how we start every day.",
  ],
};
const HASHTAGS = "#nycsushi #chinatownnyc #tangsushie";
function aiCaption(kind: "photo" | "video", n: number, voucher?: Voucher) {
  const drafts = AI_DRAFTS[kind];
  const body = drafts[n % drafts.length];
  const offer = voucher ? `\n\nTap to grab the ${voucher.title.toLowerCase()} before it's gone.` : "";
  return `${body}${offer}\n\n${HASHTAGS}`;
}

export function PostComposerSheet({
  visible,
  vouchers,
  onClose,
  onPost,
}: {
  visible: boolean;
  /** Vouchers on sale the post can link to. */
  vouchers: Voucher[];
  onClose: () => void;
  onPost: (post: BusinessPost) => void;
}) {
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [layout, setLayout] = useState<MediaLayout | undefined>(undefined);
  const [adjusting, setAdjusting] = useState(false);
  const [caption, setCaption] = useState("");
  const [drafts, setDrafts] = useState(0); // how many AI drafts were asked for
  const [voucherId, setVoucherId] = useState<string | null>(null);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setMedia(null);
    setLayout(undefined);
    setAdjusting(false);
    setCaption("");
    setDrafts(0);
    setVoucherId(null);
    setTouched(false);
  }, [visible]);

  const voucher = vouchers.find((v) => v.id === voucherId);
  const valid = !!media && !!caption.trim();

  // Pick, then straight into Adjust so the framing is set before anything else.
  const pick = async () => {
    const picked = await pickMedia({ video: true, edit: false });
    if (!picked) return;
    setMedia(picked);
    setLayout(undefined);
    setAdjusting(true);
  };

  const draft = () => {
    if (!media) return;
    setCaption(aiCaption(media.kind, drafts, voucher));
    setDrafts((n) => n + 1);
  };

  const post = () => {
    setTouched(true);
    if (!media || !caption.trim()) return;
    onPost({
      id: `bp_new_${nextId++}`,
      caption: caption.trim(),
      kind: media.kind,
      time: "Just now",
      likes: 0,
      saves: 0,
      views: 0,
      linkedVoucher: voucher?.title,
      mediaUri: media.uri,
      layout,
    });
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="New post"
      subtitle="Shows on your profile and in the discovery feed."
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" onPress={post} disabled={touched && !valid}>
            <Ionicons name="paper-plane-outline" size={16} color={colors.onPrimary} />
            <Text>Post</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        {media ? (
          // Preview in the real display frame, with the chosen framing applied.
          <View className="rounded-card overflow-hidden bg-text">
            <MediaFrame uri={media.uri} kind={media.kind} layout={layout}>
              {media.kind === "video" ? (
                <View className="absolute inset-0 items-center justify-center">
                  <Ionicons name="play-circle" size={56} color="rgba(255,255,255,0.9)" />
                </View>
              ) : null}
              <View className="absolute top-3 left-3 rounded-full px-2.5 py-1" style={{ backgroundColor: "rgba(31,42,72,0.5)" }}>
                <Text className="text-white text-[11px] font-bold">{media.kind === "video" ? "Reel · 4:5" : "Post · 1:1"}</Text>
              </View>
              <View className="absolute bottom-3 right-3 flex-row gap-2">
                <Button variant="ghost" size="sm" className="h-8 px-3 bg-surface active:bg-surface active:opacity-80" onPress={() => setAdjusting(true)}>
                  <Ionicons name="crop-outline" size={14} color={colors.text} />
                  <Text className="text-xs font-semibold">Adjust</Text>
                </Button>
                <Button variant="ghost" size="sm" className="h-8 px-3 bg-surface active:bg-surface active:opacity-80" onPress={pick}>
                  <Ionicons name={media.kind === "video" ? "videocam" : "camera"} size={14} color={colors.text} />
                  <Text className="text-xs font-semibold">Change</Text>
                </Button>
              </View>
            </MediaFrame>
          </View>
        ) : (
          <Button
            variant="ghost"
            className="h-44 rounded-card bg-primaryTint active:bg-primaryTint active:opacity-80 p-0"
            onPress={pick}
            accessibilityLabel="Add a photo or video"
          >
            <View className="items-center">
              <View className="w-12 h-12 rounded-full bg-surface items-center justify-center">
                <Ionicons name="images-outline" size={22} color={colors.primary} />
              </View>
              <Text className="text-sm font-semibold mt-3 text-text">Add a photo or video</Text>
              <Text className="text-xs text-textMuted mt-0.5">Photos post as a square, videos as a 4:5 reel</Text>
            </View>
          </Button>
        )}
        {touched && !media ? <Text className="text-xs text-coral -mt-2">Pick a photo or video.</Text> : null}

        <View>
          <Field
            label="Caption"
            hint="e.g. Winter roll is here — torched yellowtail and yuzu kosho."
            value={caption}
            onChangeText={setCaption}
            multiline
            error={touched && !caption.trim() ? "Write a caption." : null}
            helper={`${caption.length}/300`}
            maxLength={300}
          />
          <View className="flex-row items-center justify-between mt-2">
            <Button variant="secondary" size="sm" className="h-9 px-3.5" onPress={draft} disabled={!media}>
              <Ionicons name="sparkles-outline" size={15} color={media ? colors.primary : colors.textMuted} />
              <Text className={media ? undefined : "text-textMuted"}>{drafts ? "Try another" : "Write with AI"}</Text>
            </Button>
            {!media ? <Text className="text-xs text-textMuted">Add media first so AI can describe it.</Text> : null}
          </View>
        </View>

        <SelectField label="Link a voucher" value={voucher?.title} placeholder="Link a voucher (optional)" onPress={() => setVoucherOpen(true)} />
        <Text className="text-xs text-textMuted -mt-2">Customers tap the post to buy or claim the voucher.</Text>
      </View>

      <PickerSheet
        visible={voucherOpen}
        onClose={() => setVoucherOpen(false)}
        title="Link a voucher"
        options={[
          { key: "none", label: "No voucher", icon: "remove-circle-outline" as const, tone: "neutral" as const },
          ...vouchers.map((v) => ({
            key: v.id,
            label: v.title,
            description: v.kind === "paid" ? `Pay $${v.price} · worth $${v.value}` : `Free · worth $${v.value}`,
            icon: "gift-outline" as const,
            tone: "accent" as const,
          })),
        ]}
        value={voucherId ?? "none"}
        onSelect={(k) => {
          setVoucherId(k === "none" ? null : k);
          setVoucherOpen(false);
        }}
      />

      <MediaLayoutEditor
        media={media}
        initial={layout}
        visible={adjusting}
        onCancel={() => setAdjusting(false)}
        onDone={(l) => {
          setLayout(l);
          setAdjusting(false);
        }}
      />
    </BottomSheet>
  );
}
