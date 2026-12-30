import * as Speech from "expo-speech";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { BAHASA, pilihSuara } from "../lib/suara";
import { Teks, Tautan } from "./dasar";

/** Membacakan tulisan dengan suara Bahasa Indonesia bawaan ponsel. */
export function Bacakan({ teks }: { teks: string }) {
  const [bicara, setBicara] = useState(false);
  const [tanpaSuara, setTanpaSuara] = useState(false);
  useEffect(() => () => { void Speech.stop(); }, []);

  async function tekan() {
    await Speech.stop();
    if (bicara) return setBicara(false);
    const daftar = await Speech.getAvailableVoicesAsync().catch(() => []);
    const suara = pilihSuara(daftar);
    setTanpaSuara(daftar.length > 0 && !suara);
    if (daftar.length > 0 && !suara) return;
    const selesai = () => setBicara(false);
    setBicara(true);
    Speech.speak(teks, { language: BAHASA, voice: Platform.OS === "web" ? undefined : suara?.identifier, rate: 0.9, onDone: selesai, onStopped: selesai, onError: selesai });
  }

  return (
    <>
      <Tautan ikon={bicara ? "square" : "volume-2"} teks={bicara ? "Berhenti" : "Bacakan"} tekan={() => void tekan()} />
      {tanpaSuara && <Teks jenis="kecil">Suara Bahasa Indonesia belum ada di HP ini. Pasang lewat Pengaturan HP, cari “Text-to-speech”.</Teks>}
    </>
  );
}
