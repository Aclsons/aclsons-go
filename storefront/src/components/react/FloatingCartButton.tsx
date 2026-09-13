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
          className="fixed bottom-6 right-6 z-[250] hidden bg-green-600 hover:bg-green-700 text-white rounded-full p-4 shadow-2xl hover:shadow-green-500/50 transition-all duration-300 hover:scale-110 sm:block"
          style={{
            animation: 'gentle-bounce 1.5s ease-in-out 4s infinite'
          }}
          aria-label="Open cart"
        >
          <ShoppingCart className="w-6 h-6" />
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-sm font-bold rounded-full h-7 w-7 flex items-center justify-center shadow-lg">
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
