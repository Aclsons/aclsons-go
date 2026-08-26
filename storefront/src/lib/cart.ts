import { persistentAtom } from "@nanostores/persistent";
import { atom, computed } from "nanostores";

export interface CartItem {
  id: number;
  title: string;
  price: number; // paise
  packetSize: string | null;
  image: string | null;
  qty: number;
}

export const $cart = persistentAtom<CartItem[]>("aclsons-cart", [], {
  encode: JSON.stringify,
  decode: JSON.parse,
});

export const $cartOpen = atom(false);

export function toggleCart() {
  $cartOpen.set(!$cartOpen.get());
}

export function closeCart() {
  $cartOpen.set(false);
}

export function addToCart(item: Omit<CartItem, "qty">, qty = 1) {
  const cart = $cart.get();
  const existing = cart.find((i) => i.id === item.id);
  if (existing) {
    updateQty(item.id, existing.qty + qty);
    return;
  }
  $cart.set([...cart, { ...item, qty }]);
}

export function removeFromCart(id: number) {
  $cart.set($cart.get().filter((i) => i.id !== id));
}

export function updateQty(id: number, qty: number) {
  if (qty <= 0) {
    removeFromCart(id);
    return;
  }
  $cart.set($cart.get().map((i) => (i.id === id ? { ...i, qty } : i)));
}

export function clearCart() {
  $cart.set([]);
}

export function getItemQty(id: number): number {
  return $cart.get().find((i) => i.id === id)?.qty ?? 0;
}

export const $cartCount = computed($cart, (cart) => cart.reduce((sum, i) => sum + i.qty, 0));

export const $cartSubtotalPaise = computed($cart, (cart) =>
  cart.reduce((sum, i) => sum + i.price * i.qty, 0)
);
