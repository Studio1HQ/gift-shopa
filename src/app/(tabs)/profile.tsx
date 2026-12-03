import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { colors } from "@/constants/tokens";

const options = [
  "Orders & gifting",
  "Saved addresses",
  "Payment methods",
  "Notifications",
];
export default function ProfileScreen() {
  return (
    <SafeAreaView style={styles.page} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Your space</Text>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.initial}>M</Text>
          </View>
          <View>
            <Text style={styles.name}>Maya Carter</Text>
            <Text style={styles.member}>Gift Shopa member</Text>
          </View>
        </View>
        <View style={styles.perk}>
          <Text style={styles.perkEmoji}>🎂</Text>
          <View>
            <Text style={styles.perkTitle}>A little gift for you</Text>
            <Text style={styles.perkText}>Your birthday treat is waiting.</Text>
          </View>
        </View>
        <View style={styles.menu}>
          {options.map((option) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={option}
              key={option}
              onPress={() =>
                Alert.alert(
                  option,
                  "This demo keeps your account details private and on this device.",
                )
              }
              style={styles.menuRow}
            >
              <Text style={styles.menuText}>{option}</Text>
              <SymbolView
                name={{
                  ios: "chevron.right",
                  android: "chevron_right",
                  web: "chevron_right",
                }}
                size={18}
                tintColor={colors.muted}
              />
            </Pressable>
          ))}
        </View>
        <Text style={styles.footer}>Made for the moments that matter.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 20 },
  title: { color: colors.ink, fontSize: 29, fontWeight: "900", marginTop: 8 },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 28,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "#EBC8C2",
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { color: "#844D47", fontSize: 22, fontWeight: "900" },
  name: { color: colors.ink, fontSize: 17, fontWeight: "800" },
  member: { color: colors.muted, fontSize: 13, marginTop: 3 },
  perk: {
    marginTop: 28,
    padding: 17,
    gap: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8E7E1",
    borderRadius: 18,
  },
  perkEmoji: { fontSize: 25 },
  perkTitle: { color: colors.ink, fontSize: 14, fontWeight: "800" },
  perkText: { color: colors.muted, fontSize: 12, marginTop: 3 },
  menu: { marginTop: 22, borderTopWidth: 1, borderColor: colors.border },
  menuRow: {
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  menuText: { color: colors.ink, fontWeight: "700" },
  footer: {
    color: colors.muted,
    textAlign: "center",
    fontSize: 12,
    marginTop: 36,
  },
});
