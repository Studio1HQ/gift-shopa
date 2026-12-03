import { Image } from "expo-image";
import { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
} from "react-native";

import { colors } from "@/constants/tokens";

export function ProductImage({
  uri,
  emoji,
  style,
}: {
  uri?: string;
  emoji: string;
  style?: StyleProp<ImageStyle>;
}) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed)
    return (
      <View
        accessibilityLabel="Product image unavailable"
        style={[styles.fallback, style]}
      >
        <Text style={styles.emoji}>{emoji}</Text>
      </View>
    );
  return (
    <Image
      source={{ uri }}
      contentFit="cover"
      transition={180}
      onError={() => setFailed(true)}
      style={style}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.blush,
  },
  emoji: { fontSize: 42 },
});
