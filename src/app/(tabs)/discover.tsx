import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { ProductCard } from "@/components/shop/product-card";
import { SearchBar } from "@/components/shop/search-bar";
import { EmptyState } from "@/components/shop/ui";
import { colors } from "@/constants/tokens";
import { categories, products } from "@/data/products";

export default function DiscoverScreen() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(params.category ?? "All");
  const filtered = useMemo(
    () =>
      products.filter(
        (product) =>
          (selected === "All" || product.category === selected) &&
          `${product.name} ${product.description} ${product.category}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [query, selected],
  );
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Text style={styles.title}>Explore gifts</Text>
        <Text style={styles.sub}>
          Find a little something for every kind of moment.
        </Text>
        <View style={styles.search}>
          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Search the collection"
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {["All", ...categories.map((category) => category.name)].map(
            (category) => (
              <Pressable
                key={category}
                onPress={() => setSelected(category)}
                style={[
                  styles.filter,
                  selected === category && styles.filterSelected,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    selected === category && styles.filterTextSelected,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            ),
          )}
        </ScrollView>
        <Text style={styles.count}>
          {filtered.length} {filtered.length === 1 ? "gift" : "gifts"} to
          discover
        </Text>
        {filtered.length ? (
          <View style={styles.grid}>
            {filtered.map((product) => (
              <ProductCard product={product} key={product.id} />
            ))}
          </View>
        ) : (
          <EmptyState
            emoji="🔎"
            title="No gifts found"
            message="Try a different word or browse another moment."
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: { padding: 16, paddingBottom: 30 },
  title: { color: colors.ink, fontSize: 29, fontWeight: "900", marginTop: 8 },
  sub: { color: colors.muted, fontSize: 14, marginTop: 6 },
  search: { marginTop: 22 },
  filters: { gap: 9, paddingVertical: 20 },
  filter: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  filterSelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  filterText: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  filterTextSelected: { color: "#fff" },
  count: { color: colors.muted, fontSize: 13, marginBottom: 14 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 14,
  },
});
