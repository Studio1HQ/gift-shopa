import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";

import { colors } from "@/constants/tokens";
import { useShopStore } from "@/store/shop-store";
import type { Product } from "@/types/product";
import { formatCurrency } from "@/utils/currency";
import { ProductImage } from "./product-image";

export function ProductCard({
  product,
  compact = false,
  onAdded,
}: {
  product: Product;
  compact?: boolean;
  onAdded?: () => void;
}) {
  const addToCart = useShopStore((state) => state.addToCart);
  const wishlistIds = useShopStore((state) => state.wishlistIds);
  const toggleWishlist = useShopStore((state) => state.toggleWishlist);
  const saved = wishlistIds.includes(product.id);
  const [added, setAdded] = useState(false);
  const goToProduct = () =>
    router.push({ pathname: "/product/[id]", params: { id: product.id } });
  const handleAdd = () => {
    addToCart(product);
    onAdded?.();
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };
  return (
    <View style={[styles.card, compact && styles.compactCard]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${product.name}`}
        onPress={goToProduct}
        style={[styles.visual, compact && styles.compactVisual]}
      >
        <ProductImage
          uri={product.imageUrl}
          emoji={product.emoji}
          style={styles.image}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            saved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name}`
          }
          onPress={() => toggleWishlist(product.id)}
          style={styles.heart}
        >
          <SymbolView
            name={{
              ios: saved ? "heart.fill" : "heart",
              android: saved ? "favorite" : "favorite_border",
              web: saved ? "favorite" : "favorite_border",
            }}
            size={18}
            tintColor={saved ? colors.rose : colors.ink}
          />
        </Pressable>
      </Pressable>
      <View style={styles.info}>
        <Pressable onPress={goToProduct}>
          <Text numberOfLines={1} style={styles.name}>
            {product.name}
          </Text>
        </Pressable>
        {!compact && (
          <Text numberOfLines={1} style={styles.category}>
            {product.category}
          </Text>
        )}
        <View style={styles.footer}>
          <Text style={styles.price}>{formatCurrency(product.price)}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name} to cart`}
            onPress={handleAdd}
            style={styles.add}
          >
            <SymbolView
              name={{ ios: "plus", android: "add", web: "add" }}
              size={16}
              tintColor="#fff"
            />
          </Pressable>
        </View>
        {added ? (
          <Text accessibilityLiveRegion="polite" style={styles.added}>
            Added to bag
          </Text>
        ) : null}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  card: {
    width: 172,
    backgroundColor: colors.surface,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  compactCard: {
    width: "100%",
    flexDirection: "row",
    padding: 10,
    alignItems: "center",
  },
  visual: { height: 150, position: "relative" },
  compactVisual: {
    height: 88,
    width: 88,
    borderRadius: 13,
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
  heart: {
    position: "absolute",
    top: 9,
    right: 9,
    width: 33,
    height: 33,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  info: { flex: 1, padding: 11, gap: 4 },
  name: { color: colors.ink, fontSize: 14, fontWeight: "800" },
  category: { color: colors.muted, fontSize: 11 },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  price: { color: colors.ink, fontWeight: "800" },
  add: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.ink,
  },
  added: { color: colors.success, fontSize: 10, fontWeight: "800" },
});
