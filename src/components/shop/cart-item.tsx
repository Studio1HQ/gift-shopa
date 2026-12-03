import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import type { CartItem as CartLine } from "@/types/product";
import { colors } from "@/constants/tokens";
import { formatCurrency } from "@/utils/currency";
import { ProductImage } from "./product-image";
import { QuantitySelector } from "./quantity-selector";

export function CartItem({
  item,
  onChangeQuantity,
  onRemove,
}: {
  item: CartLine;
  onChangeQuantity: (change: number) => void;
  onRemove: () => void;
}) {
  return (
    <View style={styles.item}>
      <ProductImage
        uri={item.imageUrl}
        emoji={item.emoji}
        style={styles.image}
      />
      <View style={styles.info}>
        <View style={styles.top}>
          <View style={styles.copy}>
            <Text numberOfLines={1} style={styles.name}>
              {item.name}
            </Text>
            <Text style={styles.price}>{formatCurrency(item.price)}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.name} from cart`}
            onPress={onRemove}
          >
            <SymbolView
              name={{
                ios: "trash",
                android: "delete_outline",
                web: "delete_outline",
              }}
              size={19}
              tintColor={colors.muted}
            />
          </Pressable>
        </View>
        <QuantitySelector
          quantity={item.quantity}
          onDecrease={() => onChangeQuantity(-1)}
          onIncrease={() => onChangeQuantity(1)}
        />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  item: {
    flexDirection: "row",
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    backgroundColor: colors.surface,
  },
  image: { width: 82, height: 82, borderRadius: 12, overflow: "hidden" },
  info: { flex: 1, justifyContent: "space-between" },
  top: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  copy: { flex: 1 },
  name: { color: colors.ink, fontWeight: "800" },
  price: { color: colors.muted, marginTop: 4, fontSize: 13 },
});
