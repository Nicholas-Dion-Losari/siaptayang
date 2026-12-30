import type { ReactNode } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { g } from "../lib/gaya";

/** Isi layar yang bisa digulir. Jarak bawahnya mengikuti tombol navigasi ponsel, supaya isi terakhir tidak tertutup. */
export function Layar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={[g.layar, { paddingBottom: 16 + bottom }]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}
