import React, { useEffect, useRef } from "react";
import { Icon } from "./icons";
import { Keyboard, KeyboardAvoidingView, Modal, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme";
import { Button } from "./ui/button";
import { Text } from "./ui/text";
import { cn } from "../lib/utils";

/**
 * Modal bottom sheet. Backdrop tap and the close button dismiss it; `footer` holds the action
 * buttons and stays above the keyboard. `header` replaces the default title row when a sheet
 * needs its own (e.g. a stepper).
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  header,
  aside,
  closeButton = false,
  children,
  footer,
  contentClassName,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  header?: React.ReactNode;
  /** Something small at the right end of the title row, before the ✕ (a business's logo). */
  aside?: React.ReactNode;
  /** Sheets close from the backdrop (and Android Back), with no ✕ in the title row; true puts one back. */
  closeButton?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentClassName?: string;
}) {
  const insets = useSafeAreaInsets();
  // On Android the bottom inset grows to include the keyboard while it's open. The sheet already
  // moves above the keyboard, so padding by that too would leave the form no height at all: use
  // the smallest inset seen, which is the one without the keyboard.
  const restingInset = useRef(insets.bottom);
  restingInset.current = Math.min(restingInset.current, insets.bottom);

  // When the keyboard opens over a field low in the sheet (e.g. the caption under a big media
  // preview), the sheet shrinks but the list doesn't move, so the field ends up hidden behind
  // the footer buttons. Scroll the focused input into the visible part of the list.
  const scroll = useRef<ScrollViewInstance>(null);
  const offset = useRef(0);
  useEffect(() => {
    if (!visible) return;
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      // Let KeyboardAvoidingView finish resizing the sheet before measuring.
      setTimeout(() => {
        const input = TextInput.State.currentlyFocusedInput();
        const sv = scroll.current;
        if (!input || !sv) return;
        sv.measureInWindow((_sx: number, sy: number, _sw: number, sh: number) => {
          input.measureInWindow((_x: number, y: number, _w: number, h: number) => {
            const pad = 16;
            // No room to show the field: scrolling would only push it out of sight.
            if (sh < h + pad) return;
            const below = y + h + pad - (sy + sh);
            const above = sy + pad - y;
            if (below > 0) sv.scrollTo({ y: offset.current + below, animated: true });
            else if (above > 0) sv.scrollTo({ y: Math.max(0, offset.current - above), animated: true });
          });
        });
      }, 80);
    });
    return () => sub.remove();
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* "padding" on both: it only covers what the keyboard overlaps, wherever Android puts it. */}
      <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end">
        {/* Backdrop: a plain Pressable on purpose — it's a scrim, not a button. */}
        <Pressable onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" className="absolute inset-0 bg-text/40" />
        <View className="bg-surface rounded-t-[28px] max-h-[92%]" style={{ paddingBottom: restingInset.current + 12 }}>
          <View className="self-center w-9 h-1 rounded-full bg-border mt-2.5" />
          {header ?? (
            <View className={closeButton ? "flex-row items-center pl-5 pr-2.5 pt-3 pb-1" : "flex-row items-center px-5 pt-3 pb-1"}>
              <View className="flex-1">
                {title ? <Text className="text-xl font-bold">{title}</Text> : null}
                {subtitle ? <Text className="text-sm text-textMuted mt-0.5">{subtitle}</Text> : null}
              </View>
              {aside ? <View className="ml-3">{aside}</View> : null}
              {closeButton ? (
                <Button variant="ghost" size="icon" className="rounded-full" onPress={onClose} accessibilityLabel="Close">
                  <Icon name="close" size={22} color={colors.textMuted} />
                </Button>
              ) : null}
            </View>
          )}
          <ScrollView
            overScrollMode="never"
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            onScroll={(e) => (offset.current = e.nativeEvent.contentOffset.y)}
            scrollEventThrottle={16}
            contentContainerClassName={cn("px-5 pt-2 pb-2", contentClassName)}
          >
            {children}
          </ScrollView>
          {footer ? <View className="flex-row justify-end items-center gap-2 px-5 pt-3">{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
