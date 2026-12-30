import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { g } from "../lib/gaya";

/** Dipasang di luar ScrollView, jadi tetap terlihat walaupun halaman digulir. */
export function BarMemeriksa() {
  const [detik, setDetik] = useState(0);

  useEffect(() => {
    const mulai = Date.now();
    const jam = setInterval(() => setDetik(Math.floor((Date.now() - mulai) / 1000)), 1000);
    return () => clearInterval(jam);
  }, []);

  return (
    <View style={g.bar} testID="memeriksa">
      <ActivityIndicator color="#111" />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: "600" }} accessibilityLiveRegion="polite">Agen sedang memeriksa...</Text>
        <Text>{detik} detik. Satu langkah bisa 10–30 detik, jadi tetap buka halaman ini.</Text>
      </View>
    </View>
  );
}
