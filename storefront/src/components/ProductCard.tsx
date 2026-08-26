import { useStore } from "@nanostores/react";
import { $cart, addToCart, updateQty } from "../lib/cart";
import { formatRupees, imageUrl } from "../lib/api";
import type { Product } from "../lib/types";

export default function ProductCard({ product }: { product: Product }) {
  const cart = useStore($cart);
  const qty = cart.find((i) => i.id === product.id)?.qty ?? 0;
  const image = product.images[0]?.imageUrl ?? null;

  return (
    <div className="card overflow-hidden flex flex-col">
      <div className="aspect-square bg-gray-50 flex items-center justify-center overflow-hidden">
        <img src={imageUrl(image)} alt={product.title} className="w-full h-full object-contain p-4" loading="lazy" />
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-semibold text-gray-800 text-sm line-clamp-2 min-h-[2.5rem]">{product.title}</h3>
        {product.packetSize && <p className="text-xs text-gray-500 mt-1">{product.packetSize}</p>}
        <p className="text-lg font-bold text-green-600 mt-2">₹{formatRupees(product.price)}</p>

        <div className="mt-auto pt-3">
          {qty === 0 ? (
            <button
              onClick={() =>
                addToCart({
                  id: product.id,
                  title: product.title,
                  price: product.price,
                  packetSize: product.packetSize,
                  image,
                })
              }
              className="btn-primary w-full justify-center text-sm py-2.5"
            >
              Add to Cart
            </button>
          ) : (
            <div className="flex items-center justify-between bg-green-50 rounded-lg p-1">
              <button
                onClick={() => updateQty(product.id, qty - 1)}
                className="w-9 h-9 flex items-center justify-center hover:bg-white rounded-lg transition-colors"
                aria-label="Decrease quantity"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14" />
                </svg>
              </button>
              <span className="font-semibold text-green-700">{qty}</span>
              <button
                onClick={() => updateQty(product.id, qty + 1)}
                className="w-9 h-9 flex items-center justify-center hover:bg-white rounded-lg transition-colors"
                aria-label="Increase quantity"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
