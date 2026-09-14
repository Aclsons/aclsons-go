import React, { useState, useEffect } from 'react';
import { X, Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';
import {
  getCart,
  updateQuantity,
  removeFromCart,
  clearCart,
  getCartTotal,
  subscribeToCart,
  type CartItem
} from '@/stores/cartStore';

interface CartSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const CartSidebar: React.FC<CartSidebarProps> = ({ isOpen, onClose }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  useEffect(() => {
    setCart(getCart());
    setCartTotal(getCartTotal());

    const unsubscribe = subscribeToCart(() => {
      setCart(getCart());
      setCartTotal(getCartTotal());
    });
    return unsubscribe;
  }, []);

  const handleClearCart = () => {
    clearCart();
    setShowClearConfirm(false);
    onClose();
  };

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-forest-deep/50 z-[300] transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[450px] bg-card border-l border-border z-[400] transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border bg-ivory">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl font-semibold text-foreground">Shopping Cart</h2>
            </div>
            <button
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center hover:bg-card transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-6">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <ShoppingBag className="w-20 h-20 mb-4 opacity-20" />
                <p className="text-lg">Your cart is empty</p>
                <p className="text-sm mt-2">Add some products to get started!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.name}
                    className="flex gap-4 p-4 border border-border bg-ivory/60 hover:bg-ivory transition-colors"
                  >
                    {/* Product Image */}
                    <div className="w-20 h-20 bg-card border border-border flex items-center justify-center flex-shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={(e) => { (e.target as HTMLImageElement).src = '/product-placeholder.webp'; }}
                        className="w-full h-full object-contain p-2"
                      />
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground truncate">
                        {item.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {item.quantity}g
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <div>
                          <p className="font-mono text-lg font-semibold text-forest-deep">
                            ₹{item.price * item.cartQuantity}
                          </p>
                          {item.cartQuantity > 1 && (
                            <p className="text-xs text-muted-foreground">₹{item.price} each</p>
                          )}
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              updateQuantity(item.name, item.cartQuantity - 1)
                            }
                            className="p-1 border border-border hover:bg-card transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-8 text-center font-mono font-semibold">
                            {item.cartQuantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(item.name, item.cartQuantity + 1)
                            }
                            className="p-1 border border-border hover:bg-card transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeFromCart(item.name)}
                            className="p-1 ml-2 hover:bg-rust/10 text-rust transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {cart.length > 0 && (
            <div
              className="border-t border-border p-6 bg-ivory space-y-4"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            >
              {/* Total */}
              <div className="flex items-center justify-between text-xl font-semibold">
                <span className="text-foreground">Total:</span>
                <span className="font-mono text-forest-deep">₹{cartTotal.toFixed(2)}</span>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  onClick={() => {
                    if (window.location.pathname === '/checkout') {
                      onClose();
                    } else {
                      window.location.href = '/checkout';
                    }
                  }}
                  className="w-full bg-primary hover:bg-forest-deep text-primary-foreground font-semibold py-3 px-4 transition-colors"
                >
                  Proceed to Checkout
                </button>
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="w-full bg-card border border-border hover:bg-secondary text-foreground font-semibold py-3 px-4 transition-colors"
                >
                  Clear Cart
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showClearConfirm && (
        <>
          <div
            className="fixed inset-0 bg-forest-deep/60 z-[450]"
            onClick={() => setShowClearConfirm(false)}
          />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[500] bg-card border border-border p-6 max-w-sm w-[90%]">
            <h3 className="font-display text-xl font-semibold text-foreground mb-2">
              Clear Cart?
            </h3>
            <p className="text-muted-foreground mb-6">
              Are you sure you want to remove all items from your cart? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 bg-secondary hover:bg-border text-foreground font-semibold py-2.5 px-4 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearCart}
                className="flex-1 bg-rust hover:bg-rust/90 text-ivory font-semibold py-2.5 px-4 transition-colors"
              >
                Clear Cart
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default CartSidebar;
