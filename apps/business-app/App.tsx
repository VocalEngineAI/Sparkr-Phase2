import "./global.css";
import React, { useState } from "react";
import * as SplashScreen from "expo-splash-screen";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/dm-sans";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { SplashDoneContext } from "./src/context/SplashContext";
import RootNavigator from "./src/navigation/RootNavigator";
import AnimatedSplash from "./src/components/splash/AnimatedSplash";
import { ToastProvider } from "@sparkr/ui/components/Toast";

// Keep the native splash up until AnimatedSplash has drawn its identical first frame,
// then hide it instantly (no fade) so the hand-off is invisible.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 0, fade: false });

export default function App() {
  // splashDone flips when the splash starts its exit, so the welcome reel is already moving
  // behind the fade; splashGone unmounts it once the exit has finished.
  const [splashDone, setSplashDone] = useState(false);
  const [splashGone, setSplashGone] = useState(false);
  // The splash draws no text (its wordmark is images), so it shows from the first frame
  // while DM Sans finishes loading for the screens beneath it.
  const [fontsLoaded] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    DMSans_800ExtraBold,
  });

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <SignedInToasts>
          <SplashDoneContext.Provider value={splashDone}>
            {fontsLoaded ? <RootNavigator /> : null}
          </SplashDoneContext.Provider>
        </SignedInToasts>
        {splashGone ? null : <AnimatedSplash onFinishing={() => setSplashDone(true)} onFinish={() => setSplashGone(true)} />}
      </AuthProvider>
    </SafeAreaProvider>
  );
}

// Toasts sit above the tab bar once signed in (the auth screens have none).
function SignedInToasts({ children }: { children: React.ReactNode }) {
  const { role } = useAuth();
  return <ToastProvider aboveTabBar={!!role}>{children}</ToastProvider>;
}
