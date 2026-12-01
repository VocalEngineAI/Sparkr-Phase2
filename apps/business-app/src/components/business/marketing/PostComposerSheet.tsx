import React, { useEffect, useState } from "react";
import { Image, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { BusinessPost, Voucher } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Text } from "../kit";
import { PickerSheet, SelectField } from "../Picker";
import { pickMedia, type PickedMedia } from "../../../lib/media";

// Feature 8: a post to the business profile and the customer discovery feed. One photo or
// video, a caption, and optionally a voucher the post links to. Posting is free.

let nextId = 1;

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
  const [caption, setCaption] = useState("");
  const [voucherId, setVoucherId] = useState<string | null>(null);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setMedia(null);
    setCaption("");
    setVoucherId(null);
    setTouched(false);
  }, [visible]);

  const voucher = vouchers.find((v) => v.id === voucherId);
  const valid = !!media && !!caption.trim();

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
        <Button
          variant="ghost"
          className="h-44 rounded-card bg-primaryTint overflow-hidden active:bg-primaryTint active:opacity-80 p-0"
          onPress={async () => {
            const picked = await pickMedia({ video: true });
            if (picked) setMedia(picked);
          }}
          accessibilityLabel={media ? "Change photo or video" : "Add a photo or video"}
        >
          {media ? (
            <>
              <Image source={{ uri: media.uri }} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="cover" />
              <View className="absolute bottom-3 right-3 flex-row items-center gap-1.5 bg-surface rounded-full px-3 py-1.5">
                <Ionicons name={media.kind === "video" ? "videocam" : "camera"} size={14} color={colors.text} />
                <Text className="text-xs font-semibold">Change</Text>
              </View>
            </>
          ) : (
            <View className="items-center">
              <View className="w-12 h-12 rounded-full bg-surface items-center justify-center">
                <Ionicons name="images-outline" size={22} color={colors.primary} />
              </View>
              <Text className="text-sm font-semibold mt-3 text-text">Add a photo or video</Text>
              <Text className="text-xs text-textMuted mt-0.5">Up to 60 seconds of video</Text>
            </View>
          )}
        </Button>
        {touched && !media ? <Text className="text-xs text-coral -mt-2">Pick a photo or video.</Text> : null}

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
    </BottomSheet>
  );
}
