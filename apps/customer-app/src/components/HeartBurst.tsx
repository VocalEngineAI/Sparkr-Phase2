import React, { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { colors } from "@sparkr/ui";
import { Icon } from "@sparkr/ui/components/kit";
import { ABS } from "./Photo";

/** The big white heart that pops in the middle of a reel or post on a double-tap. `burst` counts the taps. */
export function HeartBurst({ burst }: { burst: number }) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  useEffect(() => {
    if (!burst) return;
    if (reduce) {
      scale.value = 1;
      opacity.value = withSequence(withTiming(1, { duration: 0 }), withDelay(500, withTiming(0, { duration: 150 })));
      return;
    }
    scale.value = withSequence(withTiming(0.4, { duration: 0 }), withSpring(1.1, { damping: 7, stiffness: 260 }), withDelay(250, withTiming(1.4, { duration: 200 })));
    opacity.value = withSequence(withTiming(1, { duration: 80 }), withDelay(450, withTiming(0, { duration: 200 })));
  }, [burst]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value, transform: [{ scale: scale.value }] }));
  return (
    <View pointerEvents="none" style={[ABS, { alignItems: "center", justifyContent: "center" }]}>
      <Animated.View style={style}>
        <Icon name="heart" size={110} color={colors.white} />
      </Animated.View>
    </View>
  );
}
