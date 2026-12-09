import React, { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AMAZON_DISCLOSURE, APP_NAME } from "@/constants/brand";
import { apiJson } from "@/lib/api";

type Product = { id: string; name: string; description: string; imageKey: string; url: string };

const IMAGES: Record<string, number> = {
  ember: require("@/assets/images/lamp-ember-glow.png"),
  violet: require("@/assets/images/lamp-violet-storm.png"),
  neon: require("@/assets/images/lamp-neon-pulse.png"),
  sunset: require("@/assets/images/lamp-sunset-blaze.png"),
  ocean: require("@/assets/images/lamp-ocean-dream.png"),
  cosmic: require("@/assets/images/lamp-cosmic-purple.png"),
};

const FALLBACK: Product[] = [
  { id: "1", name: "Ember Classic", description: "Amber and red retro lava lamp.", imageKey: "ember", url: "https://www.amazon.com/s?k=lava+lamp+red+orange+retro" },
  { id: "2", name: "Violet Storm", description: "Deep violet wax with a purple glow.", imageKey: "violet", url: "https://www.amazon.com/s?k=lava+lamp+purple+violet" },
  { id: "3", name: "Nova Pink", description: "Hot pink wax with a magenta glow.", imageKey: "neon", url: "https://www.amazon.com/s?k=lava+lamp+pink+magenta" },
  { id: "4", name: "Sunrise Retro", description: "Warm orange and gold lava lamp.", imageKey: "sunset", url: "https://www.amazon.com/s?k=lava+lamp+orange+gold+retro" },
  { id: "5", name: "Arctic LED", description: "Color-shifting LED lamp.", imageKey: "ocean", url: "https://www.amazon.com/s?k=led+lava+lamp+color+changing" },
  { id: "6", name: "Cosmic Purple", description: "Purple glitter lava lamp.", imageKey: "cosmic", url: "https://www.amazon.com/s?k=lava+lamp+purple+glitter" },
];

export default function ShopScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardWidth = (width - 48) / 2;
  const [products, setProducts] = useState<Product[]>(FALLBACK);

  useEffect(() => {
    apiJson<{ products: Product[] }>("/shop/products")
      .then((data) => { if (data.products?.length) setProducts(data.products); })
      .catch(() => undefined);
  }, []);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  };

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 59) }]}>
      <View style={styles.header}>
        <Pressable onPress={goBack} style={styles.backBtn} hitSlop={12}>
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </Pressable>
        <Text style={styles.title}>Lava Shop</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24, paddingHorizontal: 16 }}>
      <Text style={styles.subtitle}>Lamps picked for {APP_NAME}</Text>
      <View style={styles.grid}>
        {products.map((product) => (
          <View key={product.id} style={[styles.card, { width: cardWidth }]}>
            <Image source={IMAGES[product.imageKey] ?? IMAGES.ember} style={styles.image} contentFit="contain" />
            <Text style={styles.name}>{product.name}</Text>
            <Text style={styles.description}>{product.description}</Text>
            <Pressable onPress={() => Linking.openURL(product.url)} style={styles.button}>
              <Ionicons name="logo-amazon" size={14} color="#fff" />
              <Text style={styles.buttonText}>Buy on Amazon</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <Text style={styles.disclosure}>{AMAZON_DISCLOSURE}</Text>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingBottom: 8, gap: 4 },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontFamily: "Poppins_800ExtraBold", fontSize: 28, flex: 1 },
  subtitle: { color: Colors.dark.textSecondary, fontFamily: "Poppins_400Regular", marginBottom: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  card: { backgroundColor: Colors.dark.surface, borderRadius: 16, padding: 12 },
  image: { width: "100%", height: 120 },
  name: { color: "#fff", fontFamily: "Poppins_700Bold", marginTop: 8 },
  description: { color: Colors.dark.textMuted, fontFamily: "Poppins_400Regular", fontSize: 12, minHeight: 32 },
  button: { marginTop: 8, backgroundColor: "#e040a0", borderRadius: 10, paddingVertical: 8, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6 },
  buttonText: { color: "#fff", fontFamily: "Poppins_600SemiBold", fontSize: 12 },
  disclosure: { color: Colors.dark.textMuted, fontFamily: "Poppins_400Regular", fontSize: 12, marginTop: 20 },
});
