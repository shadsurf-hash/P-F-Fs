import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Platform,
  Dimensions,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useSubscription } from "@/lib/revenuecat";
import { useFindPass } from "@/contexts/FindPassContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

interface LavaLampProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviews: number;
  color: string;
  style: "retro" | "modern";
  inStock: boolean;
  stockCount?: number;
  isBestseller?: boolean;
  isNew?: boolean;
  image: any;
  amazonLink?: string;
}

interface CartItem {
  product: LavaLampProduct;
  quantity: number;
}

const PRODUCTS: LavaLampProduct[] = [
  {
    id: "1",
    name: "Ember Classic",
    description: "The classic amber & red retro experience",
    price: 42.99,
    originalPrice: 52.99,
    rating: 4.4,
    reviews: 203,
    color: "#ff4500",
    style: "retro",
    inStock: true,
    stockCount: 5,
    isBestseller: true,
    image: require("@/assets/images/lamp-ember-glow.png"),
    amazonLink: "https://www.amazon.com/s?k=lava+lamp+red+orange+retro",
  },
  {
    id: "2",
    name: "Violet Storm",
    description: "Deep violet wax with electric purple glow",
    price: 49.99,
    rating: 4.6,
    reviews: 178,
    color: "#7b68ee",
    style: "modern",
    inStock: true,
    image: require("@/assets/images/lamp-violet-storm.png"),
    amazonLink: "https://www.amazon.com/s?k=lava+lamp+purple+violet+modern",
  },
  {
    id: "3",
    name: "Nova Pink",
    description: "Hot pink neon with electric magenta flow",
    price: 54.99,
    originalPrice: 67.99,
    rating: 4.8,
    reviews: 312,
    color: "#ff1493",
    style: "modern",
    inStock: true,
    isNew: true,
    image: require("@/assets/images/lamp-neon-pulse.png"),
    amazonLink: "https://www.amazon.com/s?k=lava+lamp+pink+magenta+modern",
  },
  {
    id: "4",
    name: "Sunrise Retro",
    description: "Warm orange & gold — classic sunrise glow",
    price: 34.99,
    rating: 4.4,
    reviews: 967,
    color: "#ff8c00",
    style: "retro",
    inStock: true,
    image: require("@/assets/images/lamp-sunset-blaze.png"),
    amazonLink: "https://www.amazon.com/s?k=lava+lamp+orange+gold+retro",
  },
  {
    id: "5",
    name: "Arctic LED",
    description: "USB-powered color-shifting LED lamp",
    price: 29.99,
    rating: 4.5,
    reviews: 2156,
    color: "#00ced1",
    style: "modern",
    inStock: true,
    image: require("@/assets/images/lamp-ocean-dream.png"),
    amazonLink: "https://www.amazon.com/s?k=led+lava+lamp+usb+rgb+remote",
  },
  {
    id: "6",
    name: "Glitter Rose",
    description: "Rose gold glitter & pink liquid motion lamp",
    price: 24.99,
    rating: 4.3,
    reviews: 156,
    color: "#e8a0bf",
    style: "modern",
    inStock: true,
    image: require("@/assets/images/lamp-cosmic-purple.png"),
    amazonLink: "https://www.amazon.com/s?k=lava+lamp+glitter+rose+gold+pink",
  },
  {
    id: "7",
    name: "Grande Tower",
    description: "27-inch Grande floor lamp. Purple wax blobs rise majestically in crystal liquid.",
    price: 89.99,
    originalPrice: 109.99,
    rating: 4.8,
    reviews: 412,
    color: "#9b59b6",
    style: "retro",
    inStock: true,
    stockCount: 3,
    isBestseller: true,
    image: require("@/assets/images/lamp-cosmic-purple.png"),
    amazonLink: "https://www.amazon.com/s?k=lava+lamp+grande+27+inch+floor",
  },
  {
    id: "8",
    name: "Colormax Shift",
    description: "Color-changing RGB LED with remote control",
    price: 44.99,
    rating: 4.4,
    reviews: 967,
    color: "#00bcd4",
    style: "modern",
    inStock: true,
    isNew: true,
    image: require("@/assets/images/lamp-ocean-dream.png"),
    amazonLink: "https://www.amazon.com/s?k=lava+lamp+color+changing+rgb+remote",
  },
];

const INITIAL_SHOW = 4;

type FilterStyle = "all" | "retro" | "modern";

function ProductCard({ product, onTap }: { product: LavaLampProduct; onTap: (p: LavaLampProduct) => void }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  return (
    <Pressable
      testID={`button-shop-${product.name.toLowerCase().replace(/\s+/g, "-")}`}
      onPress={() => onTap(product)}
      style={({ pressed }) => [styles.card, { borderColor: `${product.color}30`, opacity: pressed ? 0.9 : 1 }]}
    >
      <View style={[styles.cardImage, { backgroundColor: `${product.color}10` }]}>
        {!imgLoaded && (
          <ActivityIndicator
            size="small"
            color={product.color}
            style={StyleSheet.absoluteFillObject}
          />
        )}
        <Image
          source={product.image}
          style={[styles.productImage, { opacity: imgLoaded ? 1 : 0 }]}
          contentFit="cover"
          onLoad={() => setImgLoaded(true)}
        />

        {product.isBestseller ? (
          <View style={[styles.badge, styles.bestsellerBadge]}>
            <Ionicons name="flame" size={10} color="#fff" />
            <Text style={styles.badgeText}>BEST</Text>
          </View>
        ) : null}

        {product.isNew ? (
          <View style={[styles.badge, styles.newBadge]}>
            <Ionicons name="sparkles" size={10} color="#fff" />
            <Text style={styles.badgeText}>NEW</Text>
          </View>
        ) : null}

        <View style={[styles.styleBadge, product.style === "modern" ? styles.modernBadge : styles.retroBadge]}>
          <Text style={styles.styleBadgeText}>{product.style === "modern" ? "MODERN" : "RETRO"}</Text>
        </View>

        {product.originalPrice ? (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>
              -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
            </Text>
          </View>
        ) : null}

        <View style={styles.tapHint}>
          <Text style={styles.tapHintText}>Tap for details</Text>
        </View>
      </View>

      <View style={styles.cardInfo}>
        <View style={styles.nameRow}>
          <Text style={styles.productName} numberOfLines={1}>{product.name}</Text>
          <View style={[styles.colorDot, { backgroundColor: product.color }]} />
        </View>

        <View style={styles.ratingRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Ionicons
              key={star}
              name={star <= Math.floor(product.rating) ? "star" : star - 0.5 <= product.rating ? "star-half" : "star-outline"}
              size={13}
              color="#ffc107"
            />
          ))}
          <Text style={styles.reviewCount}>({product.reviews})</Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.price}>${product.price}</Text>
          {product.originalPrice ? (
            <Text style={styles.originalPrice}>${product.originalPrice}</Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function ShopScreen() {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<FilterStyle>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<LavaLampProduct | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { isSubscribed } = useSubscription();
  const { setShowPremiumGate, setPremiumGateFeature } = useFindPass();

  if (!isSubscribed) {
    return (
      <View style={[styles.container, { paddingTop: topPad }]}>
        <StatusBar style="light" />
        <View style={styles.lockedContainer}>
          <Ionicons name="lock-closed" size={48} color="#facc15" />
          <Text style={styles.lockedTitle}>Premium Feature</Text>
          <Text style={styles.lockedDesc}>The Lava Lamp Shop is available to Premium subscribers.</Text>
          <Pressable
            onPress={() => {
              setPremiumGateFeature(null);
              setShowPremiumGate(true);
            }}
            style={({ pressed }) => [styles.lockedButton, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Ionicons name="diamond" size={16} color="#fff" />
            <Text style={styles.lockedButtonText}>Unlock Premium</Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace("/(tabs)")}
            style={({ pressed }) => [styles.lockedReturn, { opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={styles.lockedReturnText}>Return to P</Text>
            <Text style={{ fontSize: 16 }}>💜</Text>
            <Text style={styles.lockedReturnText}>F </Text>
            <Text style={{ fontSize: 16 }}>🚦</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const filteredProducts = PRODUCTS.filter((p) => {
    const matchesFilter = filter === "all" || p.style === filter;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const displayedProducts = showAll ? filteredProducts : filteredProducts.slice(0, INITIAL_SHOW);
  const hasMore = filteredProducts.length > INITIAL_SHOW && !showAll;

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleAddToCart = (product: LavaLampProduct) => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setCartItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleRemoveFromCart = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const handleProductTap = (product: LavaLampProduct) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedProduct(product);
  };

  const handleCheckout = () => {
    Alert.alert("Checkout", `Total: $${cartTotal.toFixed(2)}\n\nThis would redirect to a payment processor in the full version.`);
  };

  const handleExitShop = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={[styles.topBar, { paddingTop: topPad + 8 }]}>
        <Text style={styles.shopHeading}>Lava Lamp Shop</Text>
        <View style={styles.topBarRight}>
          <Pressable
            testID="button-open-cart"
            onPress={() => setShowCart(true)}
            style={styles.cartButton}
          >
            <Ionicons name="cart" size={22} color={Colors.dark.purpleLight} />
            {cartCount > 0 ? (
              <View testID="cart-count" style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            testID="button-exit-shop"
            onPress={handleExitShop}
            style={styles.exitButton}
          >
            <Ionicons name="close" size={20} color={Colors.dark.textSecondary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text testID="text-shop-title" style={styles.shopTitle}>
          Shop <Text style={styles.shopTitleAccent}>Real Lava Lamps</Text>
        </Text>
        <Text style={styles.shopSubtitle}>
          Bring the Lava Lamp of Love into your home. Handpicked lava lamps curated for the PurpleFlirt community.
        </Text>

        <View style={styles.filterRow}>
          {(["all", "retro", "modern"] as FilterStyle[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => { setFilter(f); setShowAll(false); }}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                {f === "all" ? "All Styles" : f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.dark.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search lamps..."
              placeholderTextColor={Colors.dark.textMuted}
              value={searchQuery}
              onChangeText={(t) => { setSearchQuery(t); setShowAll(false); }}
            />
          </View>
        </View>

        <View style={styles.grid}>
          {displayedProducts.map((product) => (
            <ProductCard key={product.id} product={product} onTap={handleProductTap} />
          ))}
        </View>

        {hasMore ? (
          <Pressable
            onPress={() => setShowAll(true)}
            style={({ pressed }) => [styles.showMoreBtn, { opacity: pressed ? 0.8 : 1 }]}
          >
            <Ionicons name="grid-outline" size={18} color={Colors.dark.purpleLight} />
            <Text style={styles.showMoreText}>Show More Lamps ({filteredProducts.length - INITIAL_SHOW} more)</Text>
          </Pressable>
        ) : null}

        {filteredProducts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search" size={48} color={Colors.dark.textMuted} />
            <Text style={styles.emptyText}>No lamps found. Try a different search.</Text>
          </View>
        ) : null}

        <View style={styles.features}>
          <View style={styles.featureCard}>
            <Ionicons name="car" size={22} color={Colors.dark.purpleLight} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureTitle}>Free Shipping</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureDesc}>On orders over $75</Text>
          </View>
          <View style={styles.featureCard}>
            <Ionicons name="shield-checkmark" size={22} color={Colors.dark.purpleLight} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureTitle}>30-Day Returns</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureDesc}>Hassle-free returns</Text>
          </View>
          <View style={styles.featureCard}>
            <Ionicons name="cube" size={22} color={Colors.dark.purpleLight} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureTitle}>Secure Pack</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureDesc}>Bubble-wrapped</Text>
          </View>
          <View style={styles.featureCard}>
            <Ionicons name="pricetag" size={22} color={Colors.dark.purpleLight} />
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureTitle}>Best Price</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={styles.featureDesc}>Price match guarantee</Text>
          </View>
        </View>

        <Pressable
          testID="button-browse-shop"
          onPress={handleExitShop}
          style={({ pressed }) => [styles.backToHomeBtn, { opacity: pressed ? 0.8 : 1 }]}
        >
          <Ionicons name="arrow-back" size={16} color="#fff" />
          <Text style={styles.backToHomeText}>Return to Base</Text>
        </Pressable>

        <View style={{ height: bottomPad + 80 }} />
      </ScrollView>

      <Modal
        visible={!!selectedProduct}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedProduct(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {selectedProduct ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentContainerStyle={{ paddingBottom: 8 }}
              >
                <Image
                  testID="detail-product-image"
                  source={selectedProduct.image}
                  style={styles.modalImage}
                  contentFit="cover"
                />
                <View style={styles.modalInfo}>
                  <View style={styles.modalHeader}>
                    <Text testID="detail-product-name" style={styles.modalName}>{selectedProduct.name}</Text>
                    <View style={[styles.modalBadge, { backgroundColor: selectedProduct.style === "modern" ? "#00bcd4" : "#ff8c00" }]}>
                      <Text style={styles.modalBadgeText}>{selectedProduct.style.toUpperCase()}</Text>
                    </View>
                  </View>
                  <Text style={styles.modalDesc}>{selectedProduct.description}</Text>
                  <View style={styles.modalRatingRow}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Ionicons
                        key={star}
                        name={star <= Math.floor(selectedProduct.rating) ? "star" : star - 0.5 <= selectedProduct.rating ? "star-half" : "star-outline"}
                        size={16}
                        color="#ffc107"
                      />
                    ))}
                    <Text numberOfLines={1} style={styles.modalRatingText}>{selectedProduct.rating} ({selectedProduct.reviews} reviews)</Text>
                  </View>
                  <View style={styles.modalPriceRow}>
                    <Text testID="detail-product-price" style={styles.modalPrice}>${selectedProduct.price}</Text>
                    {selectedProduct.originalPrice ? (
                      <Text style={styles.modalOriginalPrice}>${selectedProduct.originalPrice}</Text>
                    ) : null}
                  </View>

                  {selectedProduct.inStock ? (
                    selectedProduct.stockCount && selectedProduct.stockCount <= 5 ? (
                      <View style={styles.stockRow}>
                        <Ionicons name="warning" size={12} color="#d4a017" />
                        <Text style={styles.lowStockText}>Only {selectedProduct.stockCount} left</Text>
                      </View>
                    ) : (
                      <View style={styles.stockRow}>
                        <Ionicons name="checkmark-circle" size={12} color="#4caf50" />
                        <Text style={styles.inStockText}>In Stock</Text>
                      </View>
                    )
                  ) : (
                    <View style={styles.stockRow}>
                      <Ionicons name="close-circle" size={12} color="#e74c3c" />
                      <Text style={styles.outStockText}>Out of Stock</Text>
                    </View>
                  )}

                  <Pressable
                    testID="button-detail-add-to-cart"
                    onPress={() => {
                      handleAddToCart(selectedProduct);
                      setSelectedProduct(null);
                    }}
                    disabled={!selectedProduct.inStock}
                    style={({ pressed }) => [
                      styles.modalCartBtn,
                      selectedProduct.inStock
                        ? { opacity: pressed ? 0.85 : 1 }
                        : { backgroundColor: "rgba(255,255,255,0.1)" },
                    ]}
                  >
                    <Ionicons name="cart" size={18} color={selectedProduct.inStock ? "#fff" : Colors.dark.textMuted} />
                    <Text style={[styles.modalCartText, !selectedProduct.inStock && { color: Colors.dark.textMuted }]}>
                      {selectedProduct.inStock ? "Add to Cart" : "Out of Stock"}
                    </Text>
                  </Pressable>

                  <Pressable
                    testID="button-back-to-shop"
                    onPress={() => setSelectedProduct(null)}
                    style={styles.backToShopBtn}
                  >
                    <Ionicons name="arrow-back" size={14} color={Colors.dark.textSecondary} />
                    <Text style={styles.backToShopText}>Back to Shop</Text>
                  </Pressable>
                </View>
              </ScrollView>
            ) : null}
            <Pressable onPress={() => setSelectedProduct(null)} style={styles.modalClose}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showCart}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCart(false)}
      >
        <View testID="cart-drawer" style={styles.cartOverlay}>
          <View style={[styles.cartDrawer, { paddingTop: topPad + 12 }]}>
            <View style={styles.cartHeader}>
              <View style={styles.cartHeaderLeft}>
                <Ionicons name="cart" size={22} color={Colors.dark.purpleLight} />
                <Text style={styles.cartTitle}>Cart</Text>
                {cartCount > 0 ? (
                  <View style={styles.cartCountBadge}>
                    <Text style={styles.cartCountText}>{cartCount}</Text>
                  </View>
                ) : null}
              </View>
              <Pressable
                testID="button-close-cart"
                onPress={() => setShowCart(false)}
                style={styles.cartCloseBtn}
              >
                <Ionicons name="close" size={22} color={Colors.dark.textSecondary} />
              </Pressable>
            </View>

            {cartItems.length === 0 ? (
              <View style={styles.cartEmpty}>
                <Ionicons name="cart-outline" size={64} color={Colors.dark.textMuted} />
                <Text style={styles.cartEmptyText}>Your cart is empty</Text>
                <Text style={styles.cartEmptySubtext}>Tap a lamp to add it to your cart</Text>
              </View>
            ) : (
              <>
                <ScrollView style={styles.cartList} showsVerticalScrollIndicator={false}>
                  {cartItems.map((item) => (
                    <View key={`cart-item-${item.product.id}`} style={styles.cartItem}>
                      <Image source={item.product.image} style={styles.cartItemImage} contentFit="cover" />
                      <View style={styles.cartItemInfo}>
                        <Text style={styles.cartItemName}>{item.product.name}</Text>
                        <Text style={styles.cartItemPrice}>${item.product.price} x {item.quantity}</Text>
                      </View>
                      <Pressable onPress={() => handleRemoveFromCart(item.product.id)} style={styles.cartRemoveBtn}>
                        <Ionicons name="trash-outline" size={18} color="#e74c3c" />
                      </Pressable>
                    </View>
                  ))}
                </ScrollView>

                <View style={[styles.cartFooter, { paddingBottom: bottomPad + 16 }]}>
                  <View testID="cart-total" style={styles.cartTotalRow}>
                    <Text style={styles.cartSubtotalLabel}>Subtotal</Text>
                    <Text style={styles.cartTotalPrice}>${cartTotal.toFixed(2)}</Text>
                  </View>
                  <Pressable
                    testID="button-checkout"
                    onPress={handleCheckout}
                    style={({ pressed }) => [styles.checkoutBtn, { opacity: pressed ? 0.85 : 1 }]}
                  >
                    <Text style={styles.checkoutText}>Checkout</Text>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  lockedContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
    gap: 16,
  },
  lockedTitle: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    color: "#facc15",
  },
  lockedDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center" as const,
    lineHeight: 20,
  },
  lockedButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    backgroundColor: Colors.dark.magenta,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  lockedButtonText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  lockedReturn: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    marginTop: 12,
  },
  lockedReturnText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  shopHeading: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  topBarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cartButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(192, 132, 252, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.3)",
  },
  cartBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.dark.magenta,
    alignItems: "center",
    justifyContent: "center",
  },
  cartBadgeText: {
    fontSize: 10,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  exitButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  shopTitle: {
    fontSize: 18,
    fontFamily: "Poppins_800ExtraBold",
    color: "#fff",
    marginBottom: 4,
  },
  shopTitleAccent: {
    color: Colors.dark.purpleLight,
  },
  shopSubtitle: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 17,
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
  },
  filterChip: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  filterChipActive: {
    backgroundColor: "rgba(192, 132, 252, 0.15)",
    borderColor: Colors.dark.purpleLight,
  },
  filterText: {
    fontSize: 11,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  filterTextActive: {
    color: Colors.dark.purpleLight,
    fontFamily: "Poppins_600SemiBold",
  },
  searchRow: {
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.dark.surfaceElevated,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 42,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: "#fff",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  card: {
    width: CARD_WIDTH,
    borderRadius: 16,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardImage: {
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  badge: {
    position: "absolute",
    top: 8,
    left: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  bestsellerBadge: {
    backgroundColor: "#ff4500",
  },
  newBadge: {
    backgroundColor: "#00bcd4",
  },
  badgeText: {
    fontSize: 9,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  styleBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  modernBadge: {
    backgroundColor: "rgba(0, 188, 212, 0.8)",
  },
  retroBadge: {
    backgroundColor: "rgba(255, 140, 0, 0.8)",
  },
  styleBadgeText: {
    fontSize: 8,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    letterSpacing: 0.5,
  },
  discountBadge: {
    position: "absolute",
    bottom: 8,
    right: 8,
    backgroundColor: "#e74c3c",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discountText: {
    fontSize: 10,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  tapHint: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tapHintText: {
    fontSize: 9,
    fontFamily: "Poppins_500Medium",
    color: "rgba(255,255,255,0.7)",
  },
  cardInfo: {
    padding: 10,
    gap: 4,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  productName: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    flex: 1,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: 6,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 1,
  },
  reviewCount: {
    fontSize: 10,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    marginLeft: 4,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  price: {
    fontSize: 16,
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.dark.purpleLight,
  },
  originalPrice: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textDecorationLine: "line-through",
  },
  showMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    marginTop: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(192, 132, 252, 0.4)",
    backgroundColor: "rgba(192, 132, 252, 0.08)",
  },
  showMoreText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.purpleLight,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textMuted,
  },
  features: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 24,
  },
  featureCard: {
    width: (SCREEN_WIDTH - 44) / 2,
    padding: 12,
    borderRadius: 16,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 4,
    alignItems: "center",
  },
  featureTitle: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    textAlign: "center",
  },
  featureDesc: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    textAlign: "center",
  },
  backToHomeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.dark.magenta,
  },
  backToHomeText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.85)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    maxHeight: "80%",
    borderRadius: 20,
    backgroundColor: Colors.dark.surface,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(192, 132, 252, 0.3)",
  },
  modalImage: {
    width: "100%",
    height: 150,
  },
  modalInfo: {
    padding: 12,
    paddingBottom: 16,
    gap: 6,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalName: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    flex: 1,
    marginRight: 8,
  },
  modalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginLeft: 8,
  },
  modalBadgeText: {
    fontSize: 10,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
    letterSpacing: 0.5,
  },
  modalDesc: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textSecondary,
    lineHeight: 16,
  },
  modalRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  modalRatingText: {
    fontSize: 12,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
    marginLeft: 4,
  },
  modalPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  modalPrice: {
    fontSize: 20,
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.dark.purpleLight,
  },
  modalOriginalPrice: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
    textDecorationLine: "line-through",
  },
  stockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  lowStockText: {
    fontSize: 11,
    fontFamily: "Poppins_500Medium",
    color: "#d4a017",
  },
  inStockText: {
    fontSize: 11,
    fontFamily: "Poppins_500Medium",
    color: "#4caf50",
  },
  outStockText: {
    fontSize: 11,
    fontFamily: "Poppins_500Medium",
    color: "#e74c3c",
  },
  modalCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.dark.magenta,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
  },
  modalCartText: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  backToShopBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    marginTop: 2,
  },
  backToShopText: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  modalClose: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  cartOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "flex-end",
  },
  cartDrawer: {
    backgroundColor: Colors.dark.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderBottomWidth: 0,
  },
  cartHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  cartHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cartTitle: {
    fontSize: 20,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  cartCountBadge: {
    backgroundColor: Colors.dark.magenta,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  cartCountText: {
    fontSize: 11,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  cartCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.dark.card,
  },
  cartEmpty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    gap: 12,
  },
  cartEmptyText: {
    fontSize: 18,
    fontFamily: "Poppins_600SemiBold",
    color: Colors.dark.textSecondary,
  },
  cartEmptySubtext: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: Colors.dark.textMuted,
  },
  cartList: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  cartItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  cartItemImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: Colors.dark.card,
  },
  cartItemInfo: {
    flex: 1,
    gap: 2,
  },
  cartItemName: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: "#fff",
  },
  cartItemPrice: {
    fontSize: 13,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.purpleLight,
  },
  cartRemoveBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(231, 76, 60, 0.1)",
  },
  cartFooter: {
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
    gap: 12,
  },
  cartTotalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cartSubtotalLabel: {
    fontSize: 15,
    fontFamily: "Poppins_500Medium",
    color: Colors.dark.textSecondary,
  },
  cartTotalPrice: {
    fontSize: 22,
    fontFamily: "Poppins_800ExtraBold",
    color: Colors.dark.purpleLight,
  },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.dark.magenta,
    paddingVertical: 16,
    borderRadius: 14,
  },
  checkoutText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
});
