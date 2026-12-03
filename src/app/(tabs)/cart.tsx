import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CartItem } from "@/components/shop/cart-item";
import { EmptyState, PrimaryButton } from "@/components/shop/ui";
import { colors } from "@/constants/tokens";
import { cartItemCount, cartSubtotal, useShopStore } from "@/store/shop-store";
import { formatCurrency } from "@/utils/currency";
import { getCartItems } from "@/utils/cart";

export default function CartScreen() {
  const storedCart = useShopStore((state) => state.cart);
  const cart = getCartItems(storedCart);
  const updateQuantity = useShopStore((state) => state.updateQuantity);
  const removeFromCart = useShopStore((state) => state.removeFromCart);
  const subtotal = cartSubtotal(cart);
  const delivery = subtotal ? 5.95 : 0;
  const total = subtotal + delivery;
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Your bag</Text>
          {cart.length ? (
            <Text style={styles.count}>{cartItemCount(cart)} items</Text>
          ) : null}
        </View>
        {cart.length ? (
          <>
            <View style={styles.items}>
              {cart.map((item) => (
                <CartItem
                  key={item.id}
                  item={item}
                  onChangeQuantity={(change) => updateQuantity(item.id, change)}
                  onRemove={() => removeFromCart(item.id)}
                />
              ))}
            </View>
            <OrderSummary
              subtotal={subtotal}
              delivery={delivery}
              total={total}
            />
            <PrimaryButton
              label={`Checkout · ${formatCurrency(total)}`}
              onPress={() => router.push("/checkout")}
            />
          </>
        ) : (
          <EmptyState
            emoji="🛍️"
            title="Your bag is feeling light"
            message="Add a little joy whenever you are ready."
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
export function OrderSummary({
  subtotal,
  delivery,
  total,
}: {
  subtotal: number;
  delivery: number;
  total: number;
}) {
  return (
    <View style={styles.summary}>
      <Row label="Subtotal" value={formatCurrency(subtotal)} />
      <Row label="Delivery" value={formatCurrency(delivery)} />
      <View style={styles.rule} />
      <Row label="Total" value={formatCurrency(total)} bold />
    </View>
  );
}
function Row({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, bold && styles.total]}>{label}</Text>
      <Text style={[styles.value, bold && styles.total]}>{value}</Text>
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 20, paddingBottom: 32 },
  titleRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: { color: colors.ink, fontSize: 29, fontWeight: "900" },
  count: { color: colors.muted, fontSize: 13 },
  items: { gap: 12, marginTop: 24 },
  summary: {
    marginTop: 24,
    marginBottom: 16,
    padding: 17,
    backgroundColor: colors.soft,
    borderRadius: 18,
    gap: 12,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  label: { color: colors.muted },
  value: { color: colors.ink },
  rule: { height: 1, backgroundColor: colors.border },
  total: { color: colors.ink, fontSize: 16, fontWeight: "900" },
  action: { marginTop: 22, minWidth: 170 },
});
