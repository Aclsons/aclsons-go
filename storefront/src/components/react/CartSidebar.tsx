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
          className="fixed inset-0 bg-black/50 z-[300] transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[450px] bg-white shadow-2xl z-[400] transform transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b bg-green-50">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-green-600" />
              <h2 className="text-2xl font-bold text-gray-800">Shopping Cart</h2>
            </div>
            <button
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center hover:bg-white rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-6">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-500">
                <ShoppingBag className="w-20 h-20 mb-4 opacity-20" />
                <p className="text-lg">Your cart is empty</p>
                <p className="text-sm mt-2">Add some products to get started!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div
                    key={item.name}
                    className="flex gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    {/* Product Image */}
                    <div className="w-20 h-20 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-product.svg'; }}
                        className="w-full h-full object-contain p-2"
                      />
                    </div>

                    {/* Product Details */}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-800 truncate">
                        {item.name}
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        {item.quantity}g
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <div>
                          <p className="text-lg font-bold text-green-600">
                            ₹{item.price * item.cartQuantity}
                          </p>
                          {item.cartQuantity > 1 && (
                            <p className="text-xs text-gray-400">₹{item.price} each</p>
                          )}
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              updateQuantity(item.name, item.cartQuantity - 1)
                            }
                            className="p-1 hover:bg-white rounded transition-colors"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-8 text-center font-semibold">
                            {item.cartQuantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(item.name, item.cartQuantity + 1)
                            }
                            className="p-1 hover:bg-white rounded transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => removeFromCart(item.name)}
                            className="p-1 ml-2 hover:bg-red-50 text-red-500 rounded transition-colors"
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
              className="border-t p-6 bg-gray-50 space-y-4"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
            >
              {/* Total */}
              <div className="flex items-center justify-between text-xl font-bold">
                <span>Total:</span>
                <span className="text-green-600">₹{cartTotal.toFixed(2)}</span>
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
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
                >
                  Proceed to Checkout
                </button>
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-3 px-4 rounded-lg transition-colors"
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
            className="fixed inset-0 bg-black/60 z-[450]"
            onClick={() => setShowClearConfirm(false)}
          />
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[500] bg-white rounded-xl shadow-2xl p-6 max-w-sm w-[90%]">
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              Clear Cart?
            </h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to remove all items from your cart? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2.5 px-4 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearCart}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors"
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
