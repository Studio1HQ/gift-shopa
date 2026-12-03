import { NativeTabs } from "expo-router/native-tabs";

import { colors } from "@/constants/tokens";
import { cartItemCount, useShopStore } from "@/store/shop-store";

export default function AppTabs() {
  const count = useShopStore((state) => cartItemCount(state.cart));
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      indicatorColor={colors.blush}
      iconColor={{ default: colors.muted, selected: colors.rose }}
      labelStyle={{ selected: { color: colors.ink, fontWeight: "700" } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
          md={{ default: "home", selected: "home" }}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="discover">
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "safari", selected: "safari.fill" }}
          md={{ default: "explore", selected: "explore" }}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="wishlist">
        <NativeTabs.Trigger.Label>Wishlist</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "heart", selected: "heart.fill" }}
          md={{ default: "favorite_border", selected: "favorite" }}
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cart">
        <NativeTabs.Trigger.Label>Cart</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "bag", selected: "bag.fill" }}
          md={{ default: "shopping_bag", selected: "shopping_bag" }}
        />
        <NativeTabs.Trigger.Badge hidden={count === 0}>
          {count > 99 ? "99+" : String(count)}
        </NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person", selected: "person.fill" }}
          md={{ default: "person_outline", selected: "person" }}
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
