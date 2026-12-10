import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { CartItem, Product } from "@/types/product";
import { getCartItems } from "@/utils/cart";

type ShopState = {
  cart: CartItem[];
  wishlistIds: string[];
  addToCart: (product: Product) => void;
  updateQuantity: (productId: string, change: number) => void;
  removeFromCart: (productId: string) => void;
  toggleWishlist: (productId: string) => void;
  clearCart: () => void;
};

let cartAtHydrationStart: CartItem[];

export const useShopStore = create<ShopState>()(
  persist(
    (set) => ({
      cart: [],
      wishlistIds: [],
      addToCart: (product) =>
        set((state) => {
          const cart = getCartItems(state.cart);
          const present = cart.find((item) => item.id === product.id);
          return {
            cart: present
              ? cart.map((item) =>
                  item.id === product.id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item,
                )
              : [...cart, { ...product, quantity: 1 }],
          };
        }),
      updateQuantity: (productId, change) =>
        set((state) => ({
          cart: getCartItems(state.cart).flatMap((item) =>
            item.id !== productId
              ? [item]
              : item.quantity + change > 0
                ? [{ ...item, quantity: item.quantity + change }]
                : [],
          ),
        })),
      removeFromCart: (productId) =>
        set((state) => ({
          cart: getCartItems(state.cart).filter((item) => item.id !== productId),
        })),
      toggleWishlist: (productId) =>
        set((state) => ({
          wishlistIds: state.wishlistIds.includes(productId)
            ? state.wishlistIds.filter((id) => id !== productId)
            : [...state.wishlistIds, productId],
        })),
      clearCart: () => set({ cart: [] }),
    }),
    {
      name: "gift-shopa-store",
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: (state) => {
        cartAtHydrationStart = state.cart;
      },
      merge: (persistedState, currentState) => {
        const merged = {
          ...currentState,
          ...(persistedState as Partial<ShopState>),
        };
        // Cart actions replace the array. Keep those newer changes when a
        // pending storage read returns an older cart snapshot.
        if (currentState.cart !== cartAtHydrationStart) {
          merged.cart = currentState.cart;
        }
        // Keep every string ID exactly; discard only invalid stored types.
        merged.wishlistIds = Array.isArray(merged.wishlistIds)
          ? merged.wishlistIds.filter((id) => typeof id === "string")
          : [];
        return merged;
      },
    },
  ),
);

export const cartItemCount = (cart: unknown) =>
  getCartItems(cart).reduce((total, item) => total + item.quantity, 0);
export const cartSubtotal = (cart: unknown) =>
  getCartItems(cart).reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
