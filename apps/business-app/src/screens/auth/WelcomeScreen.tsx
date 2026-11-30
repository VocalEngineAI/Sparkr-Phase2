import React, { useEffect, useRef, useState } from "react";
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEventListener } from "expo";
import { StatusBar } from "expo-status-bar";
import Animated, { FadeInDown } from "react-native-reanimated";
import { colors, shadows } from "@sparkr/ui";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import { useSplashDone } from "../../context/SplashContext";
import { Doodles, Dots, Text } from "../../components/business/kit";
import PrimaryButton from "../../components/auth/PrimaryButton";
import FooterLink from "../../components/auth/FooterLink";

// Onboarding in the sample's layout: cream page with pastel shapes, an illustration area
// (here the welcome reel in a rounded frame), a headline + one line of copy, page dots and
// the blue call to action. assets/welcome/welcome-reel.mp4 is four 4s clips joined into one
// silent 16s loop; each clip gets its own caption and dot.
const REEL = require("../../../assets/welcome/welcome-reel.mp4");
const SEGMENT_SECONDS = 4;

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
  const { width, height } = useWindowDimensions();
  const isFocused = useIsFocused();
  const splashDone = useSplashDone();
  const [time, setTime] = useState(0);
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

  const segment = Math.min(SEGMENTS.length - 1, Math.floor(time / SEGMENT_SECONDS));
  const copy = SEGMENTS[segment];

  // Story-style tap zones on the frame: left third goes back a clip, the rest skips ahead.
  const frameWidth = width - 72;
  const onTapVideo = (x: number) => {
    const next = x < frameWidth / 3 ? Math.max(0, segment - 1) : (segment + 1) % SEGMENTS.length;
    player.currentTime = next * SEGMENT_SECONDS;
    setTime(next * SEGMENT_SECONDS);
  };

  const frameHeight = Math.min(frameWidth * 1.1, height * 0.42);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="dark" />
      <Doodles variant="page" width={width} height={height} />

      {/* Brand */}
      <View style={{ paddingTop: insets.top + 14 }} className="px-6 flex-row items-center">
        <View className="w-9 h-9 rounded-xl bg-primary items-center justify-center">
          <Image source={require("../../../assets/splash-s.png")} style={{ width: 20, height: 18, tintColor: colors.white }} />
        </View>
        <Text className="text-base font-extrabold tracking-[2px] ml-2.5">SPARKR</Text>
        <Text className="text-textMuted text-[10px] font-medium tracking-[3px] ml-1.5 mt-0.5">MEDIA</Text>
        <View className="flex-1" />
        <Text className="text-xs font-semibold text-primary">
          {segment + 1} / {SEGMENTS.length}
        </Text>
      </View>

      {/* Illustration: the reel in a rounded frame */}
      <View className="flex-1 items-center justify-center px-9">
        <Pressable
          onPress={(e) => onTapVideo(e.nativeEvent.locationX)}
          style={[{ width: frameWidth, height: frameHeight, borderRadius: 40, overflow: "hidden", backgroundColor: colors.blueTint }, shadows.raised]}
          accessibilityLabel="Welcome reel. Tap right to skip ahead, left to go back."
        >
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            nativeControls={false}
            allowsPictureInPicture={false}
          />
          {/* Clip progress along the bottom of the frame */}
          <View className="absolute left-4 right-4 bottom-4 flex-row gap-1.5">
            {SEGMENTS.map((_, i) => {
              const fill = i < segment ? 1 : i > segment ? 0 : (time - i * SEGMENT_SECONDS) / SEGMENT_SECONDS;
              return (
                <View key={i} className="flex-1 h-[3px] rounded-full bg-white/40 overflow-hidden">
                  <View className="h-full bg-white rounded-full" style={{ width: `${Math.max(0, Math.min(1, fill)) * 100}%` }} />
                </View>
              );
            })}
          </View>
        </Pressable>
      </View>

      {/* Caption + actions */}
      <View style={{ paddingBottom: insets.bottom + 16 }} className="px-6">
        {/* marginBottom as a style, not a class: NativeWind doesn't map className onto
            reanimated's Animated.View, so a mb-* class here is silently dropped. */}
        <Animated.View key={segment} entering={FadeInDown.duration(450)} style={{ marginBottom: 20, alignItems: "center" }}>
          <Text className="text-primary text-xs font-bold tracking-[2px] uppercase mb-2">{copy.label}</Text>
          <Text className="text-[26px] leading-[34px] font-extrabold text-center mb-2">{copy.title}</Text>
          <Text className="text-textMuted text-[15px] leading-[22px] text-center px-2">{copy.body}</Text>
        </Animated.View>

        <View className="mb-6">
          <Dots count={SEGMENTS.length} index={segment} />
        </View>

        <PrimaryButton label="Get started" onPress={() => navigation.navigate("ChooseRole")} />

        <View className="mt-4">
          <FooterLink prompt="Already have an account?" action="Sign in" onPress={() => navigation.navigate("Login", { role: "business" })} />
        </View>
      </View>
    </View>
  );
}
