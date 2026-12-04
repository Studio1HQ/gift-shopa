import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState, PrimaryButton } from "@/components/shop/ui";
import { OrderSummary } from "@/app/(tabs)/cart";
import { colors } from "@/constants/tokens";
import { cartSubtotal, useShopStore } from "@/store/shop-store";
import { getCartItems } from "@/utils/cart";
import { demoCheckoutTelemetry } from "@/utils/demo-checkout-telemetry";

export default function CheckoutScreen() {
  const storedCart = useShopStore((state) => state.cart);
  const cart = getCartItems(storedCart);
  const clearCart = useShopStore((state) => state.clearCart);
  const [fields, setFields] = useState({ name: "", email: "", address: "" });
  const [error, setError] = useState("");
  const subtotal = cartSubtotal(cart);
  const delivery = subtotal ? 5.95 : 0;
  const total = subtotal + delivery;
  const placeOrder = () => {
    demoCheckoutTelemetry.attempted();
    if (!getCartItems(useShopStore.getState().cart).length) {
      demoCheckoutTelemetry.rejected("empty_or_invalid_cart");
      setError("Your bag is empty. Add a gift before checking out.");
      return;
    }
    if (
      !fields.name.trim() ||
      !fields.email.includes("@") ||
      !fields.address.trim()
    ) {
      demoCheckoutTelemetry.rejected("invalid_delivery_fields");
      setError("Please enter your name, email, and delivery address.");
      return;
    }
    const reference = `GS-${Math.floor(100000 + Math.random() * 900000)}`;
    clearCart();
    router.replace({ pathname: "/order-confirmation", params: { reference } });
    demoCheckoutTelemetry.completed();
  };
  if (!cart.length)
    return (
      <SafeAreaView style={styles.page}>
        <EmptyState
          emoji="🛍️"
          title="Your bag is empty"
          message="Add something lovely before checking out."
          action={
            <PrimaryButton
              label="Explore gifts"
              onPress={() => router.replace("/discover")}
              style={styles.emptyAction}
            />
          }
        />
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
        >
          <Text style={styles.title}>Checkout</Text>
          <Text style={styles.sub}>Where should we send your gift?</Text>
          <View style={styles.form}>
            {(["name", "email", "address"] as const).map((field) => (
              <TextInput
                key={field}
                value={fields[field]}
                onChangeText={(value) =>
                  setFields((current) => ({ ...current, [field]: value }))
                }
                placeholder={
                  {
                    name: "Full name",
                    email: "Email address",
                    address: "Delivery address",
                  }[field]
                }
                placeholderTextColor={colors.muted}
                autoCapitalize={field === "email" ? "none" : "words"}
                keyboardType={field === "email" ? "email-address" : "default"}
                multiline={field === "address"}
                textContentType={
                  field === "email"
                    ? "emailAddress"
                    : field === "name"
                      ? "name"
                      : "fullStreetAddress"
                }
                style={[styles.input, field === "address" && styles.address]}
              />
            ))}
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <OrderSummary subtotal={subtotal} delivery={delivery} total={total} />
          <PrimaryButton
            label={`Place demo order · $${total.toFixed(2)}`}
            onPress={placeOrder}
          />
          <Text style={styles.note}>
            Demo checkout only. No payment details are collected.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 20, paddingBottom: 32 },
  title: { color: colors.ink, fontSize: 29, fontWeight: "900", marginTop: 8 },
  sub: { color: colors.muted, marginTop: 6 },
  form: { gap: 12, marginTop: 24 },
  input: {
    minHeight: 52,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    paddingHorizontal: 14,
    color: colors.ink,
  },
  address: { height: 96, paddingTop: 14, textAlignVertical: "top" },
  error: { color: "#B6453B", marginTop: 12, fontSize: 13 },
  note: {
    color: colors.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 11,
  },
  emptyAction: { marginTop: 22, minWidth: 170 },
});
