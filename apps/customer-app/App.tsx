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
import { ToastProvider } from "@sparkr/ui/components/Toast";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { SplashDoneContext } from "./src/context/SplashContext";
import RootNavigator from "./src/navigation/RootNavigator";
import AnimatedSplash from "./src/components/splash/AnimatedSplash";

// The same launch as the business app: the native splash holds until AnimatedSplash has drawn
// its identical first frame, then hands off with no fade.
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 0, fade: false });

export default function App() {
  // splashDone flips when the splash starts its exit; splashGone unmounts it once it has finished.
  const [splashDone, setSplashDone] = useState(false);
  const [splashGone, setSplashGone] = useState(false);
  // The splash draws no text, so it shows from the first frame while DM Sans loads underneath.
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
          <SplashDoneContext.Provider value={splashDone}>{fontsLoaded ? <RootNavigator /> : null}</SplashDoneContext.Provider>
        </SignedInToasts>
        {splashGone ? null : <AnimatedSplash onFinishing={() => setSplashDone(true)} onFinish={() => setSplashGone(true)} />}
      </AuthProvider>
    </SafeAreaProvider>
  );
}

// Toasts sit above the tab bar once signed in (the login screen has none).
function SignedInToasts({ children }: { children: React.ReactNode }) {
  const { signedIn } = useAuth();
  return <ToastProvider aboveTabBar={signedIn}>{children}</ToastProvider>;
}
