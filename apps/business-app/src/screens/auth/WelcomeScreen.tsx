import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEventListener } from "expo";
import { StatusBar } from "expo-status-bar";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { FadeIn, FadeInDown, FadeInUp } from "react-native-reanimated";
import { shadows } from "@sparkr/ui";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import { useSplashDone } from "../../context/SplashContext";
import { Dots, Text } from "../../components/business/kit";
import PrimaryButton from "../../components/auth/PrimaryButton";

// Welcome reel: the video fills the whole screen, the brand sits at the top, and each
// clip's caption, the page dots, the blue pill ("Next" through the clips, "Get started" on
// the last) and a sign-in link sit at the bottom over an ink scrim, all centred.
// assets/welcome/welcome-reel.mp4 is four 4s clips joined into one silent 16s loop. Tap the right side to skip ahead, the left third to go back.
const REEL = require("../../../assets/welcome/welcome-reel.mp4");
const LOGO = require("../../../assets/brand/sparkr-tile.png");
const LOGO_SIZE = 48;
const SEGMENT_SECONDS = 4;
// Scrim height as a multiple of the caption block, so it reaches above the text.
const SCRIM_REACH = 1.8;

const SEGMENTS = [
  {
    label: "Restaurants",
    title: "Fill your tables with local creators",
    body: "Invite influencers to dine, post, and bring their followers to your door.",
  },
  {
    label: "Salons & spas",
    title: "Turn every appointment into content",
    body: "Creators try your services and share them with an audience that books.",
  },
  {
    label: "Influencers",
    title: "Get rewarded for what you already love",
    body: "Find paid and barter campaigns from local businesses near you.",
  },
  {
    label: "One app",
    title: "Campaigns, posts and payouts in one place",
    body: "Launch, track and pay for influencer marketing, all from Sparkr.",
  },
];

type Props = NativeStackScreenProps<AuthStackParamList, "Welcome">;

export default function WelcomeScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isFocused = useIsFocused();
  const splashDone = useSplashDone();
  const [time, setTime] = useState(0);
  const [panelHeight, setPanelHeight] = useState(0); // caption block height sizes the scrim
  const active = isFocused && splashDone;
  const startedOnce = useRef(false);

  const player = useVideoPlayer(REEL, (p) => {
    p.loop = true;
    p.muted = true;
    p.timeUpdateEventInterval = 0.1;
  });

  useEventListener(player, "timeUpdate", ({ currentTime }) => setTime(currentTime));

  // Play only while visible: not under the splash, not behind the sign-up screen.
  useEffect(() => {
    if (active) {
      if (!startedOnce.current) {
        startedOnce.current = true;
        player.currentTime = 0;
      }
      player.play();
    } else {
      player.pause();
    }
  }, [active, player]);

  // Story-style tap zones: left third goes back a clip, the rest skips ahead.
  const segment = Math.min(SEGMENTS.length - 1, Math.floor(time / SEGMENT_SECONDS));
  const copy = SEGMENTS[segment];
  const goTo = (index: number) => {
    player.currentTime = index * SEGMENT_SECONDS;
    setTime(index * SEGMENT_SECONDS);
  };
  const onTapVideo = (x: number) => goTo(x < width / 3 ? Math.max(0, segment - 1) : (segment + 1) % SEGMENTS.length);
  const last = segment === SEGMENTS.length - 1;

  return (
    <View className="flex-1 bg-ink">
      <StatusBar style={isFocused ? "light" : "dark"} />

      {/* Edge to edge on any screen shape: the player's aspect-fill crops the reel to it. */}
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />

      {/* Scrim behind the caption: solid ink at the bottom edge, easing off above the text. */}
      {panelHeight > 0 ? (
        <LinearGradient
          colors={["rgba(31,42,72,0)", "rgba(31,42,72,0.3)", "rgba(31,42,72,0.62)", "rgba(31,42,72,0.85)", "rgba(31,42,72,0.96)", "rgba(31,42,72,1)"]}
          locations={[0, 0.22, 0.45, 0.66, 0.85, 1]}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: panelHeight * SCRIM_REACH }}
          pointerEvents="none"
        />
      ) : null}

      {/* Brand: the logo tile (the app icon), floating on a card shadow so it reads on any
          clip. Keyed on splashDone so it animates in as the splash clears, not while hidden
          underneath it. */}
      <Animated.View key={`brand-${splashDone}`} entering={FadeInDown.duration(500).delay(200)} style={{ paddingTop: insets.top + 12, paddingHorizontal: 20, flexDirection: "row", alignItems: "center" }}>
        <View className="bg-surface" style={[{ borderRadius: LOGO_SIZE * 0.24 }, shadows.card]}>
          <Image source={LOGO} style={{ width: LOGO_SIZE, height: LOGO_SIZE, borderRadius: LOGO_SIZE * 0.24 }} />
        </View>
      </Animated.View>

      {/* Tap zones for skipping clips (everything between the brand and the button) */}
      <Pressable className="flex-1" onPress={(e) => onTapVideo(e.nativeEvent.locationX)} accessibilityLabel="Welcome reel. Tap right to skip ahead, left to go back." />

      {/* Caption + actions, centred. The block rises in as the splash clears; the caption
          alone re-animates on every clip change. */}
      <Animated.View key={`panel-${splashDone}`} entering={FadeInUp.duration(600).delay(250)} style={{ paddingHorizontal: 24, paddingBottom: insets.bottom + 16 }} onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}>
        {/* marginBottom as a style, not a class: NativeWind doesn't map className onto
            reanimated's Animated.View, so a mb-* class here is silently dropped. */}
        <Animated.View key={segment} entering={FadeIn.duration(450)} style={{ marginBottom: 20, alignItems: "center" }}>
          <Text className="text-peach text-xs font-bold tracking-[2px] uppercase mb-2 text-center">{copy.label}</Text>
          <Text className="text-white text-[28px] leading-[36px] font-bold mb-2 text-center">{copy.title}</Text>
          <Text className="text-white/80 text-[15px] leading-[22px] text-center px-2">{copy.body}</Text>
        </Animated.View>

        <View className="mb-6 items-center">
          <Dots count={SEGMENTS.length} index={segment} light />
        </View>

        {/* Next, next, next, then Get started on the final clip. */}
        <PrimaryButton label={last ? "Get started" : "Next"} onPress={() => (last ? navigation.navigate("ChooseRole") : goTo(segment + 1))} />
        <View className="flex-row justify-center items-center mt-4">
          <Text className="text-sm text-white/75">Already have an account? </Text>
          <Pressable onPress={() => navigation.navigate("Login", { role: "business" })} hitSlop={8}>
            <Text className="text-sm font-bold text-white">Sign in</Text>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}
