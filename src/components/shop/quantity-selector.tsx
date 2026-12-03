import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";

import { colors } from "@/constants/tokens";

export function QuantitySelector({
  quantity,
  onDecrease,
  onIncrease,
}: {
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <View style={styles.control}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Decrease quantity"
        hitSlop={8}
        onPress={onDecrease}
      >
        <SymbolView
          name={{ ios: "minus", android: "remove", web: "remove" }}
          size={16}
          tintColor={colors.ink}
        />
      </Pressable>
      <Text style={styles.quantity}>{quantity}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Increase quantity"
        hitSlop={8}
        onPress={onIncrease}
      >
        <SymbolView
          name={{ ios: "plus", android: "add", web: "add" }}
          size={16}
          tintColor={colors.ink}
        />
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  control: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quantity: {
    minWidth: 11,
    textAlign: "center",
    color: colors.ink,
    fontWeight: "800",
  },
});
