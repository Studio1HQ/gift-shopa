import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { CartItem, Product } from "@/types/product";

type ShopState = {
  cart: CartItem[];
  wishlistIds: string[];
  addToCart: (product: Product) => void;
  updateQuantity: (productId: string, change: number) => void;
  removeFromCart: (productId: string) => void;
  toggleWishlist: (productId: string) => void;
  clearCart: () => void;
};

export const useShopStore = create<ShopState>()(
  persist(
    (set) => ({
      cart: [],
      wishlistIds: [],
      addToCart: (product) =>
        set((state) => {
          const present = state.cart.find((item) => item.id === product.id);
          return {
            cart: present
              ? state.cart.map((item) =>
                  item.id === product.id
                    ? { ...item, quantity: item.quantity + 1 }
                    : item,
                )
              : [...state.cart, { ...product, quantity: 1 }],
          };
        }),
      updateQuantity: (productId, change) =>
        set((state) => ({
          cart: state.cart.flatMap((item) =>
            item.id !== productId
              ? [item]
              : item.quantity + change > 0
                ? [{ ...item, quantity: item.quantity + change }]
                : [],
          ),
        })),
      removeFromCart: (productId) =>
        set((state) => ({
          cart: state.cart.filter((item) => item.id !== productId),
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
    },
  ),
);

export const cartItemCount = (cart: CartItem[]) =>
  cart.reduce((total, item) => total + item.quantity, 0);
export const cartSubtotal = (cart: CartItem[]) =>
  cart.reduce((total, item) => total + item.price * item.quantity, 0);
