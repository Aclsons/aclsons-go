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
    <div className="group overflow-hidden border border-border bg-card transition-colors duration-200 hover:border-primary/50">
      {/* Product Image */}
      <div className="aspect-square bg-ivory p-6 flex items-center justify-center relative overflow-hidden">
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 bg-gradient-to-br from-border via-secondary to-border animate-shimmer" />
        )}
        <img
          src={imageError ? '/product-placeholder.webp' : product.image}
          alt={product.name}
          loading="lazy"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          className={`object-contain w-full h-full transition-transform duration-300 group-hover:scale-105 ${
            imageLoaded || imageError ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Product Details */}
      <div className="p-4 space-y-3">
        {/* Product Name */}
        <h3 className="text-base font-semibold text-foreground line-clamp-2 min-h-[2.75rem]">
          {product.name}
        </h3>

        {/* Weight and Price */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground font-medium">
            {product.quantity}g
          </span>
          <span className="font-mono text-lg font-semibold text-forest-deep">
            ₹{product.price}
          </span>
        </div>

        {/* Add to Cart Button or Quantity Controls */}
        {cartQuantity === 0 ? (
          <button
            onClick={handleAddToCart}
            className="w-full py-2.5 px-3 sm:py-3 sm:px-4 font-semibold text-primary-foreground transition-colors duration-200 flex items-center justify-center gap-1.5 sm:gap-2 bg-primary hover:bg-forest-deep text-sm sm:text-base"
          >
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="whitespace-nowrap">Add to Cart</span>
          </button>
        ) : (
          <div className="w-full flex items-center justify-between bg-secondary p-1.5 sm:p-2 border border-primary">
            <button
              onClick={handleDecrement}
              className="p-1.5 sm:p-2 hover:bg-ivory transition-colors"
            >
              <Minus className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </button>
            <span className="font-mono font-semibold text-base sm:text-lg text-forest-deep">
              {cartQuantity}
            </span>
            <button
              onClick={handleIncrement}
              className="p-1.5 sm:p-2 hover:bg-ivory transition-colors"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductCardClient;
