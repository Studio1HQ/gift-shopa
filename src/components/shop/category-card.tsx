import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Category } from "@/types/product";
import { colors } from "@/constants/tokens";

export function CategoryCard({
  category,
  onPress,
}: {
  category: Category;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Browse ${category.name} gifts`}
      onPress={onPress}
      style={styles.card}
    >
      <View style={[styles.circle, { backgroundColor: category.color }]}>
        <Text style={styles.emoji}>{category.emoji}</Text>
      </View>
      <Text numberOfLines={1} style={styles.name}>
        {category.name}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  card: { width: 76, alignItems: "center", gap: 7 },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: { fontSize: 28 },
  name: { color: colors.ink, fontSize: 11, fontWeight: "700" },
});
