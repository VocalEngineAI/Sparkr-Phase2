import { Easing } from "react-native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import type { BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";

// One place for how screens move. Every navigator spreads one of these so a push, a modal,
// a tab change and the signed-in/out switch all feel like the same app.

/** Push/pop inside a stack: iOS-style slide with the previous screen parallaxing behind.
 *  `ios_from_right` gives Android the same push instead of its system fade. */
export const pushTransition: NativeStackNavigationOptions = {
  animation: "ios_from_right",
  animationDuration: 320,
  gestureEnabled: true,
};

/** Full-screen covers (camera scanners, photo capture): rise from the bottom. */
export const modalTransition: NativeStackNavigationOptions = {
  presentation: "fullScreenModal",
  animation: "slide_from_bottom",
  animationDuration: 360,
};

/** Signed-out ⇄ signed-in: a cross-fade, since the two trees share nothing to slide between. */
export const switchTransition: NativeStackNavigationOptions = {
  animation: "fade",
  animationDuration: 380,
};

/** Tab change: the new scene drifts in from its side and fades, the old one slips out. */
export const tabTransition: Pick<BottomTabNavigationOptions, "animation" | "transitionSpec"> = {
  animation: "shift",
  transitionSpec: {
    animation: "timing",
    config: { duration: 260, easing: Easing.out(Easing.cubic) },
  },
};
