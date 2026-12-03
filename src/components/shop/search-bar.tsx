import { TextInput, View, StyleSheet } from "react-native";
import { SymbolView } from "expo-symbols";

import { colors } from "@/constants/tokens";

export function SearchBar({
  value,
  onChangeText,
  placeholder = "Search gifts",
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={styles.container}>
      <SymbolView
        name={{ ios: "magnifyingglass", android: "search", web: "search" }}
        size={19}
        tintColor={colors.muted}
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        style={styles.input}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    height: 52,
    backgroundColor: "#F2EFEB",
    borderRadius: 16,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: { flex: 1, color: colors.ink, fontSize: 15, height: "100%" },
});
