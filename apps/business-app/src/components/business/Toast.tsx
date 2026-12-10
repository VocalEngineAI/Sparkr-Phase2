import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Icon, IconSet, type IconName } from "./icons";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from "react-native-reanimated";
import { colors, shadows } from "@sparkr/ui";
import { useAuth } from "../../context/AuthContext";
import { Text } from "../ui/text";

// App-wide toast: a white pill that slides up above the tab bar, for non-blocking feedback
// ("Saved", "Post approved", "Couldn't send"). Mount `ToastProvider` once at the root and call
// `useToast()` anywhere. One toast at a time; a new one replaces the current. Decisions
// (log out, cancel a booking) stay as native alerts — a toast never asks a question.

export type ToastTone = "success" | "error" | "info" | "neutral";
type ToastState = { message: string; detail?: string; tone: ToastTone } | null;

type ToastApi = {
  toast: ToastState;
  show: (message: string, tone?: ToastTone, detail?: string) => void;
  success: (message: string, detail?: string) => void;
  error: (message: string, detail?: string) => void;
  info: (message: string, detail?: string) => void;
  hide: () => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const DURATION_MS = 2800;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setToast(null);
  }, []);

  const show = useCallback((message: string, tone: ToastTone = "success", detail?: string) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, detail, tone });
    // Errors stay a little longer so they can be read.
    timer.current = setTimeout(() => setToast(null), tone === "error" ? DURATION_MS + 1200 : DURATION_MS);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      toast,
      show,
      hide,
      success: (m, d) => show(m, "success", d),
      error: (m, d) => show(m, "error", d),
      info: (m, d) => show(m, "info", d),
    }),
    [toast, show, hide]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastHost toast={toast} onHide={hide} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

const TONE: Record<ToastTone, { bg: string; icon: IconName }> = {
  success: { bg: colors.green, icon: "checkmark" },
  error: { bg: colors.coral, icon: "alert" },
  info: { bg: colors.primaryDeep, icon: "information" },
  neutral: { bg: colors.textMuted, icon: "pause" },
};

// Height of the bottom tab bar (default 49) plus breathing room; auth screens have no bar.
const TAB_BAR = 49;

function ToastHost({ toast, onHide }: { toast: ToastState; onHide: () => void }) {
  const insets = useSafeAreaInsets();
  const { role } = useAuth();
  if (!toast) return null;
  const t = TONE[toast.tone];
  return (
    <View pointerEvents="box-none" className="absolute left-0 right-0 items-center px-5" style={{ bottom: insets.bottom + (role ? TAB_BAR + 16 : 16) }}>
      <Animated.View
        entering={FadeInDown.duration(220).reduceMotion(ReduceMotion.System)}
        exiting={FadeOutDown.duration(180).reduceMotion(ReduceMotion.System)}
        style={[{ maxWidth: "100%", borderRadius: 999 }, shadows.raised]}
        accessibilityLiveRegion="polite"
      >
        <Pressable onPress={onHide} className="flex-row items-center bg-surface rounded-full pl-2 pr-4 py-2 gap-3" accessibilityLabel="Dismiss">
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
            {/* The toast sits above every tab, so it follows the signed-in side's icon set. */}
            <IconSet value={role === "influencer" ? "lucide" : "ionicons"}>
              <Icon name={t.icon} size={17} color={colors.white} />
            </IconSet>
          </View>
          <View className="shrink">
            <Text className="text-[15px] font-semibold" numberOfLines={2}>
              {toast.message}
            </Text>
            {toast.detail ? (
              <Text className="text-xs text-textMuted" numberOfLines={2}>
                {toast.detail}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}
