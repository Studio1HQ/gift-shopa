import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState, PrimaryButton } from "@/components/shop/ui";
import { ProductCard } from "@/components/shop/product-card";
import { colors } from "@/constants/tokens";
import { products } from "@/data/products";
import { useShopStore } from "@/store/shop-store";

export default function WishlistScreen() {
  const wishlistIds = useShopStore((state) => state.wishlistIds);
  const saved = products.filter((product) => wishlistIds.includes(product.id));
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Your wishlist</Text>
        <Text style={styles.sub}>Keep the thoughtful ones close.</Text>
        {saved.length ? (
          <View style={styles.list}>
            {saved.map((product) => (
              <ProductCard compact product={product} key={product.id} />
            ))}
          </View>
        ) : (
          <EmptyState
            emoji="♡"
            title="Your list is waiting"
            message="Save gifts you love, then come back when the moment is right."
            action={
              <PrimaryButton
                label="Explore gifts"
                onPress={() => router.push("/discover")}
                style={styles.action}
              />
            }
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 20, paddingBottom: 32 },
  title: { color: colors.ink, fontSize: 29, fontWeight: "900", marginTop: 8 },
  sub: { color: colors.muted, fontSize: 14, marginTop: 6 },
  list: { gap: 12, marginTop: 24 },
  action: { marginTop: 22, minWidth: 170 },
});
