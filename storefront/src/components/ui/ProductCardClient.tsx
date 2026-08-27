import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Minus } from 'lucide-react';
import {
  addToCart as addToCartStore,
  getCart,
  updateQuantity,
  subscribeToCart,
  type Product
} from '@/stores/cartStore';

interface ProductCardProps {
  product: Product;
}

const ProductCardClient: React.FC<ProductCardProps> = ({ product }) => {
  const [cartQuantity, setCartQuantity] = useState(0);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const updateCartQuantity = () => {
      const cart = getCart();
      const item = cart.find((i) => i.name === product.name);
      setCartQuantity(item ? item.cartQuantity : 0);
    };

    updateCartQuantity();
    const unsubscribe = subscribeToCart(updateCartQuantity);
    return unsubscribe;
  }, [product.name]);

  const handleAddToCart = () => {
    addToCartStore(product);
  };

  const handleIncrement = () => {
    updateQuantity(product.name, cartQuantity + 1);
  };

  const handleDecrement = () => {
    updateQuantity(product.name, cartQuantity - 1);
  };

  return (
    <div className="bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group border border-gray-100">
      {/* Product Image */}
      <div className="aspect-square bg-gradient-to-br from-green-50 to-green-100/50 p-6 flex items-center justify-center relative">
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 bg-gradient-to-br from-gray-200 via-gray-100 to-gray-200 animate-shimmer" />
        )}
        <img
          src={imageError ? '/placeholder-product.svg' : product.image}
          alt={product.name}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          className={`object-contain w-full h-full group-hover:scale-105 transition-all duration-300 ${
            imageLoaded || imageError ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Product Details */}
      <div className="p-4 space-y-3">
        {/* Product Name */}
        <h3 className="text-lg font-semibold text-gray-800 line-clamp-2 min-h-[3.5rem]">
          {product.name}
        </h3>

        {/* Weight and Price */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600 font-medium">
            {product.quantity}g
          </span>
          <span className="text-2xl font-bold text-green-600">
            ₹{product.price}
          </span>
        </div>

        {/* Add to Cart Button or Quantity Controls */}
        {cartQuantity === 0 ? (
          <button
            onClick={handleAddToCart}
            className="w-full py-2 px-3 sm:py-3 sm:px-4 rounded-lg font-semibold text-white transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 bg-primary hover:bg-primary/90 hover:shadow-lg text-sm sm:text-base"
          >
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="whitespace-nowrap">Add to Cart</span>
          </button>
        ) : (
          <div className="w-full flex items-center justify-between bg-green-50 rounded-lg p-1.5 sm:p-2 border-2 border-green-500">
            <button
              onClick={handleDecrement}
              className="p-1.5 sm:p-2 hover:bg-green-100 rounded-lg transition-colors"
            >
              <Minus className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
            </button>
            <span className="font-bold text-base sm:text-lg text-green-700">
              {cartQuantity}
            </span>
            <button
              onClick={handleIncrement}
              className="p-1.5 sm:p-2 hover:bg-green-100 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductCardClient;
