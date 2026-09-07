import React, { useState, useEffect } from 'react';
import { ShoppingBag, Truck, Store, AlertCircle } from 'lucide-react';
import {
  getCart,
  getCartTotal,
  clearCart,
  subscribeToCart,
  type CartItem
} from '@/stores/cartStore';
import {
  validateForm,
  formatOrderForBackendAPI,
  calculateDeliveryFee,
  VALID_PINCODES,
  type FormData
} from '@/lib/orderUtils';
import { createOrder } from '@/lib/api';
import { ensureCustomerLoaded } from '@/stores/customerStore';

const CheckoutForm: React.FC = () => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string>('');

  const [formData, setFormData] = useState<FormData>({
    name: '',
    phone: '',
    email: '',
    deliveryType: 'pickup',
    address: {
      street: '',
      city: 'Kochi',
      state: 'Kerala',
      pincode: ''
    }
  });

  useEffect(() => {
    // Prefill from the logged-in customer's saved profile, if any — the
    // shopper can still edit these before submitting.
    ensureCustomerLoaded().then((customer) => {
      if (!customer) return;
      setFormData((prev) => ({
        ...prev,
        name: prev.name || customer.name || '',
        email: prev.email || customer.email || '',
        phone: prev.phone || customer.phone || '',
      }));
    });
  }, []);

  useEffect(() => {
    const currentCart = getCart();

    if (currentCart.length === 0) {
      window.location.href = '/';
      return;
    }

    setCart(currentCart);
    setCartTotal(getCartTotal());

    const unsubscribe = subscribeToCart(() => {
      const updatedCart = getCart();
      if (updatedCart.length === 0) {
        window.location.href = '/';
        return;
      }
      setCart(updatedCart);
      setCartTotal(getCartTotal());
    });

    return unsubscribe;
  }, []);

  const deliveryFee = calculateDeliveryFee(formData.deliveryType);
  const total = cartTotal + deliveryFee;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    if (name.startsWith('address.')) {
      const addressField = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        address: {
          ...prev.address!,
          [addressField]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }

    if (formErrors[name] || formErrors[name.split('.')[1]]) {
      setFormErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        delete newErrors[name.split('.')[1]];
        return newErrors;
      });
    }
  };

  const handleDeliveryTypeChange = (type: 'pickup' | 'delivery') => {
    setFormData(prev => ({
      ...prev,
      deliveryType: type
    }));
    setFormErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setApiError('');

    const errors = validateForm(formData);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      const firstErrorElement = document.querySelector('.error-field');
      firstErrorElement?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsSubmitting(true);

    try {
      const backendOrderData = formatOrderForBackendAPI(formData, cart);
      const orderResponse = await createOrder(backendOrderData);

      clearCart();

      window.location.href = `/checkout/success?orderId=${orderResponse.orderNumber}`;
    } catch (error) {
      console.error('Error placing order:', error);

      const errorMessage = error instanceof Error
        ? error.message
        : 'Failed to place order. Please check your connection and try again.';

      setApiError(errorMessage);
      setIsSubmitting(false);

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (cart.length === 0) {
    return null;
  }

  return (
    <div className="max-w-7xl mx-auto px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Checkout</h1>
        <p className="text-gray-600 mt-2">Complete your order details</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Cart Summary - Left Column */}
        <div className="order-2 lg:order-1">
          <div className="bg-white rounded-xl shadow-md p-6 sticky top-24">
            <div className="flex items-center gap-2 mb-6">
              <ShoppingBag className="w-6 h-6 text-green-600" />
              <h2 className="text-xl font-bold text-gray-800">Order Summary</h2>
            </div>

            <div className="space-y-4 mb-6">
              {cart.map((item) => (
                <div key={item.name} className="flex gap-4 p-3 bg-gray-50 rounded-lg">
                  <div className="w-16 h-16 bg-white rounded-lg flex items-center justify-center flex-shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-800 text-sm truncate">
                      {item.name}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {item.quantity}g × {item.cartQuantity}
                    </p>
                    <p className="text-sm font-bold text-green-600 mt-1">
                      ₹{item.price * item.cartQuantity}
                      {item.cartQuantity > 1 && (
                        <span className="text-xs font-normal text-gray-400"> (₹{item.price} each)</span>
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between text-gray-700">
                <span>Subtotal</span>
                <span className="font-semibold">₹{cartTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-700">
                <span>Delivery Fee</span>
                <span className="font-semibold">
                  {deliveryFee === 0 ? 'Free' : `₹${deliveryFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-xl font-bold text-gray-800 pt-2 border-t">
                <span>Total</span>
                <span className="text-green-600">₹{total.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800 font-medium">
                Cash on Delivery
              </p>
              <p className="text-xs text-green-700 mt-1">
                Pay when you receive your order
              </p>
            </div>
          </div>
        </div>

        {/* Customer Details Form - Right Column */}
        <div className="order-1 lg:order-2">
          <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6 space-y-6">
            <h2 className="text-xl font-bold text-gray-800">Customer Details</h2>

            {apiError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-red-800">Error placing order</h3>
                    <p className="text-sm text-red-700 mt-1">{apiError}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all ${
                  formErrors.name ? 'border-red-500 error-field' : 'border-gray-300'
                }`}
                placeholder="Enter your full name"
              />
              {formErrors.name && (
                <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>{formErrors.name}</span>
                </div>
              )}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 mb-2">
                WhatsApp Phone Number *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all ${
                  formErrors.phone ? 'border-red-500 error-field' : 'border-gray-300'
                }`}
                placeholder="10-digit mobile number"
                maxLength={10}
              />
              {formErrors.phone && (
                <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>{formErrors.phone}</span>
                </div>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                Email *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all ${
                  formErrors.email ? 'border-red-500 error-field' : 'border-gray-300'
                }`}
                placeholder="you@example.com"
              />
              <p className="text-xs text-gray-500 mt-1">
                We'll use this to send your order updates, and let you track your order history.
              </p>
              {formErrors.email && (
                <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4" />
                  <span>{formErrors.email}</span>
                </div>
              )}
            </div>

            {/* Delivery Type */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Delivery Option *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleDeliveryTypeChange('pickup')}
                  className={`p-4 border-2 rounded-lg transition-all flex items-center gap-3 ${
                    formData.deliveryType === 'pickup'
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-300 hover:border-green-300'
                  }`}
                >
                  <Store className={`w-6 h-6 ${formData.deliveryType === 'pickup' ? 'text-green-600' : 'text-gray-400'}`} />
                  <div className="text-left">
                    <div className="font-semibold text-gray-800">Shop Pickup</div>
                    <div className="text-xs text-gray-600">Free</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleDeliveryTypeChange('delivery')}
                  className={`p-4 border-2 rounded-lg transition-all flex items-center gap-3 ${
                    formData.deliveryType === 'delivery'
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-300 hover:border-green-300'
                  }`}
                >
                  <Truck className={`w-6 h-6 ${formData.deliveryType === 'delivery' ? 'text-green-600' : 'text-gray-400'}`} />
                  <div className="text-left">
                    <div className="font-semibold text-gray-800">Home Delivery</div>
                    <div className="text-xs text-gray-600">₹50</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Address Fields - Only for Home Delivery */}
            {formData.deliveryType === 'delivery' && (
              <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-800">Delivery Address</h3>

                <div>
                  <label htmlFor="address.street" className="block text-sm font-semibold text-gray-700 mb-2">
                    Street Address *
                  </label>
                  <textarea
                    id="address.street"
                    name="address.street"
                    value={formData.address?.street || ''}
                    onChange={handleInputChange}
                    rows={3}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all resize-none ${
                      formErrors.street ? 'border-red-500 error-field' : 'border-gray-300'
                    }`}
                    placeholder="House/Building number, Street name"
                  />
                  {formErrors.street && (
                    <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>{formErrors.street}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="address.city" className="block text-sm font-semibold text-gray-700 mb-2">
                      City *
                    </label>
                    <input
                      type="text"
                      id="address.city"
                      name="address.city"
                      value={formData.address?.city || 'Kochi'}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all ${
                        formErrors.city ? 'border-red-500 error-field' : 'border-gray-300'
                      }`}
                    />
                    {formErrors.city && (
                      <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                        <AlertCircle className="w-4 h-4" />
                        <span>{formErrors.city}</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="address.state" className="block text-sm font-semibold text-gray-700 mb-2">
                      State *
                    </label>
                    <input
                      type="text"
                      id="address.state"
                      name="address.state"
                      value={formData.address?.state || 'Kerala'}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all ${
                        formErrors.state ? 'border-red-500 error-field' : 'border-gray-300'
                      }`}
                    />
                    {formErrors.state && (
                      <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                        <AlertCircle className="w-4 h-4" />
                        <span>{formErrors.state}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="address.pincode" className="block text-sm font-semibold text-gray-700 mb-2">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    id="address.pincode"
                    name="address.pincode"
                    value={formData.address?.pincode || ''}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none transition-all ${
                      formErrors.pincode ? 'border-red-500 error-field' : 'border-gray-300'
                    }`}
                    placeholder="6-digit pincode"
                    maxLength={6}
                  />
                  {formErrors.pincode && (
                    <div className="flex items-center gap-1 mt-1 text-red-600 text-sm">
                      <AlertCircle className="w-4 h-4" />
                      <span>{formErrors.pincode}</span>
                    </div>
                  )}
                  <p className="text-xs text-gray-600 mt-1">
                    We deliver to: {VALID_PINCODES.join(', ')}
                  </p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold py-4 px-6 rounded-lg transition-colors text-lg"
            >
              {isSubmitting ? 'Placing Order...' : 'Place Order'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CheckoutForm;
