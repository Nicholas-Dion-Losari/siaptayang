import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { warna } from "../lib/tema";
import { Teks, Tombol } from "./dasar";

type Props = { buka: boolean; tutup: () => void; judul: string; children?: ReactNode; bawah?: ReactNode };

/** Lembar yang muncul dari bawah: pertanyaan "yakin?", bantuan, dan cara pemeriksaan. */
export function Lembar({ buka, tutup, judul, children, bawah }: Props) {
  const { bottom, top } = useSafeAreaInsets();
  return (
    <Modal visible={buka} transparent animationType="fade" onRequestClose={tutup} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(28,25,23,0.5)", paddingTop: top + 40 }}>
        <Pressable accessibilityLabel="Tutup" style={{ flex: 1, minHeight: 40 }} onPress={tutup} />
        <View accessibilityViewIsModal style={{ backgroundColor: warna.kertas, borderTopLeftRadius: 24, borderTopRightRadius: 24, flexShrink: 1 }}>
          <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ padding: 20, gap: 14 }}>
            <Teks jenis="judul">{judul}</Teks>
            {children}
          </ScrollView>
          <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 + bottom, gap: 10 }}>
            {bawah ?? <Tombol teks="Tutup" tekan={tutup} />}
          </View>
        </View>
      </View>
    </Modal>
  );
}

type PropsYakin = { buka: boolean; judul: string; isi: string; ya: string; tidak: string; tekanYa: () => void; tutup: () => void; batal?: boolean };
/** Pertanyaan sebelum hal penting. "Tidak" selalu di kiri, "Ya" selalu di kanan. */
export const Yakin = ({ buka, judul, isi, ya, tidak, tekanYa, tutup, batal = false }: PropsYakin) => (
  <Lembar
    buka={buka} tutup={tutup} judul={judul}
    bawah={
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 2 }}><Tombol teks={tidak} tekan={tutup} /></View>
        <View style={{ flex: 3 }}><Tombol teks={ya} gaya={batal ? "batal" : "utama"} tekan={() => { tutup(); tekanYa(); }} testID="ya" /></View>
      </View>
    }
  >
    <Teks>{isi}</Teks>
  </Lembar>
);
