import type { CartItem } from "@/types/product";

/** Reject the whole cart rather than place an order with only some of its items. */
export function getCartItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];

  let subtotal = 0;
  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      !["id", "name", "description", "category", "imageUrl", "emoji"].every(
        (key) => typeof item[key] === "string",
      ) ||
      !item.id.trim() ||
      !Number.isFinite(item.price) ||
      item.price < 0 ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity <= 0 ||
      !Number.isFinite(item.rating) ||
      !Number.isSafeInteger(item.reviewCount) ||
      item.reviewCount < 0 ||
      typeof item.featured !== "boolean"
    ) {
      return [];
    }
    subtotal += item.price * item.quantity;
    if (!Number.isFinite(subtotal)) return [];
  }

  return value;
}
