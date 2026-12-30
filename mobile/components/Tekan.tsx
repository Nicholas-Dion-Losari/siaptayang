import { useState } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";

const PressableHidup = Animated.createAnimatedComponent(Pressable);
const CEPAT_LALU_PELAN = cubicBezier(0.23, 1, 0.32, 1);

/** Bisa ditekan dan sedikit mengecil saat jari menyentuh, supaya jelas tekanannya terbaca. */
export function Tekan({ style, ...sisa }: Omit<PressableProps, "style" | "onPressIn" | "onPressOut"> & { style?: StyleProp<ViewStyle> }) {
  const [ditekan, setDitekan] = useState(false);
  const tanpaGerak = useReducedMotion();
  return (
    <PressableHidup
      {...sisa} onPressIn={() => setDitekan(true)} onPressOut={() => setDitekan(false)}
      style={[
        style,
        tanpaGerak
          ? { opacity: ditekan ? 0.7 : 1 }
          : { transform: [{ scale: ditekan ? 0.97 : 1 }], transitionProperty: "transform", transitionDuration: 120, transitionTimingFunction: CEPAT_LALU_PELAN },
      ]}
    />
  );
}
