import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { PrimaryButton } from "@/components/shop/ui";
import { ProductImage } from "@/components/shop/product-image";
import { colors } from "@/constants/tokens";
import { getProductById } from "@/data/products";
import { useShopStore } from "@/store/shop-store";
import { formatCurrency } from "@/utils/currency";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = getProductById(id);
  const addToCart = useShopStore((state) => state.addToCart);
  const wishlistIds = useShopStore((state) => state.wishlistIds);
  const toggleWishlist = useShopStore((state) => state.toggleWishlist);
  const [added, setAdded] = useState(false);
  if (!product)
    return (
      <SafeAreaView style={styles.page}>
        <View style={styles.missing}>
          <Text style={styles.missingTitle}>This gift is no longer here.</Text>
          <PrimaryButton
            label="Browse gifts"
            onPress={() => router.replace("/discover")}
          />
        </View>
      </SafeAreaView>
    );
  const saved = wishlistIds.includes(product.id);
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.imageWrap}>
          <ProductImage
            uri={product.imageUrl}
            emoji={product.emoji}
            style={styles.image}
          />
        </View>
        <View style={styles.body}>
          <View style={styles.categoryRow}>
            <Text style={styles.category}>{product.category}</Text>
            <Text style={styles.rating}>
              ★ {product.rating}{" "}
              <Text style={styles.reviews}>
                ({product.reviewCount} reviews)
              </Text>
            </Text>
          </View>
          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.price}>{formatCurrency(product.price)}</Text>
          <Text style={styles.description}>{product.description}</Text>
          <View style={styles.note}>
            <SymbolView
              name={{
                ios: "gift",
                android: "featured_seasonal_and_gifts",
                web: "featured_seasonal_and_gifts",
              }}
              size={20}
              tintColor={colors.rose}
            />
            <Text style={styles.noteText}>
              Gift wrapping included with every order.
            </Text>
          </View>
          <PrimaryButton
            label={added ? "Added to bag ✓" : "Add to bag"}
            onPress={() => {
              addToCart(product);
              setAdded(true);
            }}
          />
          <PrimaryButton
            label={saved ? "Remove from wishlist" : "Save to wishlist"}
            onPress={() => toggleWishlist(product.id)}
            style={styles.secondary}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { paddingBottom: 36 },
  imageWrap: { height: 370, backgroundColor: colors.blush },
  image: { width: "100%", height: "100%" },
  body: { padding: 20 },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  category: {
    color: colors.rose,
    fontSize: 12,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  rating: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  reviews: { color: colors.muted, fontWeight: "500" },
  title: {
    color: colors.ink,
    fontSize: 29,
    lineHeight: 34,
    fontWeight: "900",
    marginTop: 9,
  },
  price: { color: colors.ink, fontSize: 19, fontWeight: "800", marginTop: 8 },
  description: { color: colors.muted, lineHeight: 22, marginTop: 17 },
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 15,
    backgroundColor: "#F8E7E1",
    marginVertical: 24,
  },
  noteText: { color: colors.ink, flex: 1, fontSize: 13, fontWeight: "700" },
  secondary: { marginTop: 11, backgroundColor: colors.ink },
  missing: { flex: 1, justifyContent: "center", padding: 24, gap: 18 },
  missingTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
  },
});
