import React, { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { AMAZON_DISCLOSURE, APP_NAME } from "@/constants/brand";
import { apiJson } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

type Product = { id: string; name: string; description: string; imageKey: string; url: string; price?: string };

const IMAGES: Record<string, number> = {
  ember: require("@/assets/images/lamp-ember-glow.png"),
  violet: require("@/assets/images/lamp-violet-storm.png"),
  neon: require("@/assets/images/lamp-neon-pulse.png"),
  sunset: require("@/assets/images/lamp-sunset-blaze.png"),
  ocean: require("@/assets/images/lamp-ocean-dream.png"),
  cosmic: require("@/assets/images/lamp-cosmic-purple.png"),
};

const FALLBACK_PRICES: Record<string, string> = {
  ember: "$73.62",
  violet: "$66.55",
  neon: "$35.24",
  sunset: "$68.62",
  ocean: "$71.37",
  cosmic: "$37.59",
};

const FALLBACK: Product[] = [
  { id: "1", name: "Ember Classic", description: "Amber and red retro lava lamp.", imageKey: "ember", url: "https://www.amazon.com.au/dp/B0DMFMDWWX", price: FALLBACK_PRICES.ember },
  { id: "2", name: "Violet Storm", description: "Deep violet wax with a purple glow.", imageKey: "violet", url: "https://www.amazon.com.au/dp/B000Y9PMO6", price: FALLBACK_PRICES.violet },
  { id: "3", name: "Nova Pink", description: "Hot pink wax with a magenta glow.", imageKey: "neon", url: "https://www.amazon.com.au/dp/B079P8K7Y6", price: FALLBACK_PRICES.neon },
  { id: "4", name: "Sunrise Retro", description: "Warm orange and gold lava lamp.", imageKey: "sunset", url: "https://www.amazon.com.au/dp/B0DMFM6VKR", price: FALLBACK_PRICES.sunset },
  { id: "5", name: "Arctic LED", description: "Color-shifting LED lamp.", imageKey: "ocean", url: "https://www.amazon.com.au/dp/B0HD6CB18R", price: FALLBACK_PRICES.ocean },
  { id: "6", name: "Cosmic Purple", description: "Purple glitter lava lamp.", imageKey: "cosmic", url: "https://www.amazon.com.au/dp/B08PDX4L7L", price: FALLBACK_PRICES.cosmic },
];

function withPrice(product: Product): Product {
  return { ...product, price: product.price || FALLBACK_PRICES[product.imageKey] || "" };
}

export default function ShopScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { isLoggedIn } = useAuth();
  const cardWidth = (width - 44) / 2;
  const topPad = Math.max(insets.top, 59);
  const [products, setProducts] = useState<Product[]>(FALLBACK);
  const [openingId, setOpeningId] = useState<string | null>(null);

  useEffect(() => {
    apiJson<{ products: Product[] }>("/shop/products")
      .then((data) => {
        if (data.products?.length) setProducts(data.products.map(withPrice));
      })
      .catch(() => undefined);
  }, []);

  const goBack = () => {
    if (!isLoggedIn) {
      router.replace("/");
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  };

  const openAmazon = async (product: Product) => {
    if (openingId) return;
    setOpeningId(product.id);
    try {
      await Linking.openURL(product.url);
    } catch {
      // ignore — Amazon may still open, or the device blocked the link
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 4 }]}>
        <Pressable onPress={goBack} style={styles.backBtn} hitSlop={12} testID="shop-back">
          <Ionicons name="chevron-back" size={28} color="#fff" />
        </Pressable>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          Lava Shop
        </Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 16) + 28,
          paddingHorizontal: 16,
        }}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        testID="shop-scroll"
      >
        <Text style={styles.subtitle}>Lamps picked for {APP_NAME}</Text>
        <View style={styles.grid}>
          {products.map((product) => {
            const loading = openingId === product.id;
            const price = product.price || FALLBACK_PRICES[product.imageKey];
            return (
              <View key={product.id} style={[styles.card, { width: cardWidth }]} testID={`shop-card-${product.imageKey}`}>
                <View style={styles.imageWell}>
                  <Image source={IMAGES[product.imageKey] ?? IMAGES.ember} style={styles.image} contentFit="contain" />
                </View>
                <Text style={styles.name}>{product.name}</Text>
                {price ? <Text style={styles.price} testID={`shop-price-${product.imageKey}`}>{price}</Text> : null}
                <Text style={styles.description} numberOfLines={2}>{product.description}</Text>
                <Pressable
                  onPress={() => openAmazon(product)}
                  disabled={loading || openingId !== null}
                  style={[styles.button, (loading || openingId !== null) && styles.buttonDisabled]}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="logo-amazon" size={14} color="#fff" />
                      <Text style={styles.buttonText}>Buy on Amazon</Text>
                    </>
                  )}
                </Pressable>
              </View>
            );
          })}
        </View>
        <Text style={styles.disclosure}>{AMAZON_DISCLOSURE}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.dark.background, overflow: "hidden" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingRight: 16,
    paddingBottom: 16,
    gap: 4,
    backgroundColor: Colors.dark.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
    zIndex: 10,
    elevation: 10,
  },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontFamily: "Poppins_800ExtraBold", fontSize: 28, flex: 1, flexShrink: 1 },
  scroll: { flex: 1, backgroundColor: Colors.dark.background, overflow: "hidden" },
  subtitle: { color: Colors.dark.textSecondary, fontFamily: "Poppins_400Regular", marginBottom: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", alignItems: "stretch", gap: 12 },
  card: { backgroundColor: Colors.dark.surface, borderRadius: 16, padding: 10 },
  imageWell: {
    width: "100%",
    height: 108,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.dark.background,
    alignItems: "center",
    justifyContent: "center",
  },
  image: { width: "100%", height: "100%" },
  name: { color: "#fff", fontFamily: "Poppins_700Bold", marginTop: 6 },
  price: { color: Colors.dark.purpleLight, fontFamily: "Poppins_700Bold", fontSize: 15, marginTop: 2 },
  description: { color: Colors.dark.textMuted, fontFamily: "Poppins_400Regular", fontSize: 12, flexGrow: 1, marginTop: 2, marginBottom: 6 },
  button: { marginTop: "auto", backgroundColor: "#e040a0", borderRadius: 10, paddingVertical: 8, paddingHorizontal: 8, minHeight: 34, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 6 },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#fff", fontFamily: "Poppins_600SemiBold", fontSize: 12, flexShrink: 1, textAlign: "center" },
  disclosure: {
    color: Colors.dark.textSecondary,
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 20,
  },
});
