import type { FrontendProduct } from '@/lib/api';

export type Product = FrontendProduct;

export interface CartItem extends Product {
  cartQuantity: number;
}

const CART_KEY = 'aclsons-cart';
const CART_EVENT = 'cart-updated';

// Get cart from localStorage
export const getCart = (): CartItem[] => {
  if (typeof window === 'undefined') return [];
  try {
    const cart = localStorage.getItem(CART_KEY);
    return cart ? JSON.parse(cart) : [];
  } catch {
    return [];
  }
};

// Save cart to localStorage and dispatch event
const saveCart = (cart: CartItem[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: cart }));
};

// Add product to cart
export const addToCart = (product: Product) => {
  const cart = getCart();
  const existingItem = cart.find((item) => item.name === product.name);

  if (existingItem) {
    const updatedCart = cart.map((item) =>
      item.name === product.name
        ? { ...item, cartQuantity: item.cartQuantity + 1 }
        : item
    );
    saveCart(updatedCart);
  } else {
    saveCart([...cart, { ...product, cartQuantity: 1 }]);
  }
};

// Remove product from cart
export const removeFromCart = (productName: string) => {
  const cart = getCart();
  saveCart(cart.filter((item) => item.name !== productName));
};

// Update product quantity
export const updateQuantity = (productName: string, quantity: number) => {
  if (quantity <= 0) {
    removeFromCart(productName);
    return;
  }

  const cart = getCart();
  const updatedCart = cart.map((item) =>
    item.name === productName ? { ...item, cartQuantity: quantity } : item
  );
  saveCart(updatedCart);
};

// Clear cart
export const clearCart = () => {
  saveCart([]);
};

// Get cart count
export const getCartCount = (): number => {
  const cart = getCart();
  return cart.reduce((total, item) => total + item.cartQuantity, 0);
};

// Get cart total
export const getCartTotal = (): number => {
  const cart = getCart();
  return cart.reduce((total, item) => total + item.price * item.cartQuantity, 0);
};

// Subscribe to cart updates
export const subscribeToCart = (callback: (cart: CartItem[]) => void) => {
  const handler = ((event: CustomEvent<CartItem[]>) => {
    callback(event.detail);
  }) as EventListener;

  window.addEventListener(CART_EVENT, handler);
  return () => window.removeEventListener(CART_EVENT, handler);
};
