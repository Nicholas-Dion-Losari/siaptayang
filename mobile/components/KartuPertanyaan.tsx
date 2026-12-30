import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Pertanyaan } from "../lib/data";
import { pilihFoto, type FotoLokal } from "../lib/foto";
import { g } from "../lib/gaya";

type Props = { pertanyaan: Pertanyaan; bisaJawab: boolean; saatJawab: (jawaban: string | FotoLokal) => void };

export function KartuPertanyaan({ pertanyaan: q, bisaJawab, saatJawab }: Props) {
  const [galat, setGalat] = useState("");

  async function jawabFoto(dari: "kamera" | "galeri") {
    setGalat("");
    try {
      const [foto] = await pilihFoto(dari);
      if (foto) saatJawab(foto);
    } catch (e) {
      setGalat((e as Error).message);
    }
  }

  if (q.jawaban !== null) {
    const pilihan = q.jenis === "pilihan" || q.pilihan?.includes(q.jawaban);
    return <Text>{q.teks} Jawabanmu: {pilihan ? q.jawaban : "foto sudah dikirim"}.</Text>;
  }

  const tombol = (teks: string, tekan: () => void) => (
    <Pressable key={teks} accessibilityRole="button" style={[g.tombol, !bisaJawab && g.mati]} disabled={!bisaJawab} onPress={tekan}><Text>{teks}</Text></Pressable>
  );

  return (
    <View style={g.kotak} testID="pertanyaan">
      <Text>{q.teks}</Text>
      <View style={g.baris}>
        {q.jenis === "foto" && tombol("Potret", () => jawabFoto("kamera"))}
        {q.jenis === "foto" && tombol("Pilih dari galeri", () => jawabFoto("galeri"))}
        {/* Pertanyaan foto juga boleh punya pilihan, misalnya "Tidak punya bukti". */}
        {q.pilihan?.map((p) => tombol(p, () => saatJawab(p)))}
      </View>
      {galat !== "" && <Text accessibilityRole="alert">{galat}</Text>}
    </View>
  );
}
