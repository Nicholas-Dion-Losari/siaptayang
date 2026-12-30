import * as Speech from "expo-speech";
import { useEffect, useState } from "react";
import { Teks, Tautan } from "./dasar";

/** Membacakan tulisan dengan suara Bahasa Indonesia bawaan ponsel. */
export function Bacakan({ teks }: { teks: string }) {
  const [bicara, setBicara] = useState(false);
  const [tanpaSuara, setTanpaSuara] = useState(false);
  useEffect(() => () => { void Speech.stop(); }, []);

  async function tekan() {
    await Speech.stop();
    if (bicara) return setBicara(false);
    // Kode Bahasa Indonesia berbeda-beda antar ponsel: id-ID, in-ID, atau ind-IDN.
    const suara = await Speech.getAvailableVoicesAsync().catch(() => []);
    if (suara.length > 0 && !suara.some((v) => /^(id|in|ind)([-_]|$)/i.test(v.language))) return setTanpaSuara(true);
    const selesai = () => setBicara(false);
    setBicara(true);
    Speech.speak(teks, { language: "id-ID", rate: 0.9, onDone: selesai, onStopped: selesai, onError: selesai });
  }

  return (
    <>
      <Tautan ikon={bicara ? "square" : "volume-2"} teks={bicara ? "Berhenti" : "Bacakan"} tekan={() => void tekan()} />
      {tanpaSuara && <Teks jenis="kecil">Suara Bahasa Indonesia belum ada di HP ini.</Teks>}
    </>
  );
}
