import React, { useState, useEffect } from 'react';
import { ShoppingCart } from 'lucide-react';
import { getCartCount, subscribeToCart } from '@/stores/cartStore';
import CartSidebar from './CartSidebar';

const FloatingCartButton: React.FC = () => {
  const [cartCount, setCartCount] = useState(0);
  const [showCart, setShowCart] = useState(false);

  useEffect(() => {
    setCartCount(getCartCount());
    const unsubscribe = subscribeToCart(() => {
      setCartCount(getCartCount());
    });
    return unsubscribe;
  }, []);

  // Don't show if cart is empty
  if (cartCount === 0) return null;

  return (
    <>
      {/* Hidden below sm: the bottom tab bar's Cart tab (see BottomTabBar)
          covers this on mobile — two overlapping cart affordances would be
          redundant and the floating button would sit awkwardly above the
          fixed tab bar. */}
      {!showCart && (
        <button
          onClick={() => setShowCart(true)}
          className="fixed bottom-6 right-6 z-[250] hidden bg-forest-deep hover:bg-primary text-ivory p-4 shadow-lg transition-colors duration-300 sm:block"
          style={{
            animation: 'gentle-bounce 1.5s ease-in-out 4s infinite'
          }}
          aria-label="Open cart"
        >
          <ShoppingCart className="w-6 h-6" />
          <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center bg-gold text-sm font-bold text-forest-deep">
            {cartCount}
          </span>
        </button>
      )}

      <CartSidebar isOpen={showCart} onClose={() => setShowCart(false)} />

      <style>{`
        @keyframes gentle-bounce {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-12px);
          }
        }
      `}</style>
    </>
  );
};

export default FloatingCartButton;
