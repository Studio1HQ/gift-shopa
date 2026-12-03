import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PrimaryButton } from "@/components/shop/ui";
import { colors } from "@/constants/tokens";

export default function OrderConfirmationScreen() {
  const { reference } = useLocalSearchParams<{ reference?: string }>();
  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.content}>
        <View style={styles.check}>
          <Text style={styles.checkText}>✓</Text>
        </View>
        <Text style={styles.title}>Order confirmed</Text>
        <Text style={styles.message}>
          Your thoughtful gift is being prepared. We sent the details to your
          inbox.
        </Text>
        <Text style={styles.reference}>Reference {reference ?? "GS-DEMO"}</Text>
        <PrimaryButton
          label="Keep browsing"
          onPress={() => router.replace("/")}
          style={styles.button}
        />
      </View>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.cream },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 34,
  },
  check: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.success,
  },
  checkText: { color: "#fff", fontSize: 37, fontWeight: "900" },
  title: { color: colors.ink, fontSize: 27, fontWeight: "900", marginTop: 22 },
  message: {
    color: colors.muted,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 10,
  },
  reference: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 18,
  },
  button: { alignSelf: "stretch", marginTop: 28 },
});
