import { useState } from "react";
import { useStore } from "@nanostores/react";
import { $cart, $cartSubtotalPaise, clearCart } from "../lib/cart";
import { formatRupees, imageUrl, submitCheckout, ApiError } from "../lib/api";

const DELIVERY_FEE_PAISE = 5000;
const VALID_PINCODES = ["682030", "682031", "682032", "682033"];

interface FormState {
  shopperName: string;
  phoneNumber: string;
  deliveryType: "pickup" | "delivery";
  address: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
}

const initialForm: FormState = {
  shopperName: "",
  phoneNumber: "",
  deliveryType: "pickup",
  address: "",
  city: "Kochi",
  state: "Kerala",
  pincode: "",
  notes: "",
};

export default function CheckoutForm() {
  const cart = useStore($cart);
  const subtotal = useStore($cartSubtotalPaise);
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [apiError, setApiError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const deliveryFee = form.deliveryType === "delivery" ? DELIVERY_FEE_PAISE : 0;
  const total = subtotal + deliveryFee;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (!form.shopperName.trim()) next.shopperName = "Name is required";
    if (!/^[6-9]\d{9}$/.test(form.phoneNumber.trim())) next.phoneNumber = "Enter a valid 10-digit mobile number";
    if (form.deliveryType === "delivery") {
      if (!form.address.trim()) next.address = "Address is required";
      if (!form.city.trim()) next.city = "City is required";
      if (!VALID_PINCODES.includes(form.pincode.trim())) {
        next.pincode = "Delivery only available for pincodes 682030–682033";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;
    if (cart.length === 0) {
      setApiError("Your cart is empty");
      return;
    }

    setSubmitting(true);
    try {
      const { orderNumber } = await submitCheckout({
        orderType: form.deliveryType,
        shopperName: form.shopperName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        address: form.deliveryType === "delivery" ? form.address.trim() : undefined,
        city: form.deliveryType === "delivery" ? form.city.trim() : undefined,
        state: form.deliveryType === "delivery" ? form.state.trim() : undefined,
        pincode: form.deliveryType === "delivery" ? form.pincode.trim() : undefined,
        notes: form.notes.trim() || undefined,
        items: cart.map((item) => ({ productId: item.id, quantity: item.qty })),
      });
      clearCart();
      window.location.href = `/checkout/success?order=${encodeURIComponent(orderNumber)}`;
    } catch (err) {
      setApiError(err instanceof ApiError ? err.message : "Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
      <form onSubmit={handleSubmit} className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-100 p-5 sm:p-6 space-y-5">
        {apiError && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{apiError}</div>}

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name *</label>
          <input
            type="text"
            value={form.shopperName}
            onChange={(e) => set("shopperName", e.target.value)}
            className={`input-field ${errors.shopperName ? "input-error" : ""}`}
            placeholder="Your name"
          />
          {errors.shopperName && <p className="text-xs text-red-600 mt-1">{errors.shopperName}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">WhatsApp Phone *</label>
          <input
            type="tel"
            maxLength={10}
            value={form.phoneNumber}
            onChange={(e) => set("phoneNumber", e.target.value.replace(/\D/g, ""))}
            className={`input-field ${errors.phoneNumber ? "input-error" : ""}`}
            placeholder="10-digit mobile number"
          />
          {errors.phoneNumber && <p className="text-xs text-red-600 mt-1">{errors.phoneNumber}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Delivery Option</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => set("deliveryType", "pickup")}
              className={`p-3 rounded-lg border-2 text-sm font-semibold transition-colors ${
                form.deliveryType === "pickup" ? "border-green-600 bg-green-50 text-green-700" : "border-gray-200 text-gray-600"
              }`}
            >
              Pickup <span className="block text-xs font-normal">Free</span>
            </button>
            <button
              type="button"
              onClick={() => set("deliveryType", "delivery")}
              className={`p-3 rounded-lg border-2 text-sm font-semibold transition-colors ${
                form.deliveryType === "delivery" ? "border-green-600 bg-green-50 text-green-700" : "border-gray-200 text-gray-600"
              }`}
            >
              Delivery <span className="block text-xs font-normal">₹50</span>
            </button>
          </div>
        </div>

        {form.deliveryType === "delivery" && (
          <div className="space-y-4 animate-fade-up">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Address *</label>
              <textarea
                value={form.address}
                onChange={(e) => set("address", e.target.value)}
                rows={2}
                className={`input-field resize-none ${errors.address ? "input-error" : ""}`}
                placeholder="Street address"
              />
              {errors.address && <p className="text-xs text-red-600 mt-1">{errors.address}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">City *</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => set("city", e.target.value)}
                  className={`input-field ${errors.city ? "input-error" : ""}`}
                />
                {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">State</label>
                <input type="text" value={form.state} onChange={(e) => set("state", e.target.value)} className="input-field" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Pincode *</label>
              <input
                type="text"
                maxLength={6}
                value={form.pincode}
                onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))}
                className={`input-field ${errors.pincode ? "input-error" : ""}`}
                placeholder="6-digit pincode"
              />
              <p className="text-xs text-gray-400 mt-1">Delivery available for pincodes 682030–682033</p>
              {errors.pincode && <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>}
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Notes (optional)</label>
          <textarea
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
            rows={2}
            className="input-field resize-none"
            placeholder="Anything else we should know?"
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full justify-center disabled:opacity-60">
          {submitting ? "Placing Order…" : "Place Order"}
        </button>
      </form>

      <div className="lg:col-span-2">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 sm:p-6 sticky top-24 space-y-4">
          <h2 className="font-bold text-gray-800">Order Summary</h2>

          {cart.length === 0 ? (
            <p className="text-sm text-gray-400">Your cart is empty</p>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-3 text-sm">
                  <div className="w-12 h-12 bg-gray-50 rounded-lg flex items-center justify-center flex-shrink-0 border border-gray-100">
                    <img src={imageUrl(item.image)} alt={item.title} className="w-full h-full object-contain p-1" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-800 truncate">{item.title}</p>
                    <p className="text-xs text-gray-500">
                      {item.packetSize} × {item.qty}
                    </p>
                  </div>
                  <p className="font-semibold text-gray-700">₹{formatRupees(item.price * item.qty)}</p>
                </div>
              ))}
            </div>
          )}

          <div className="border-t pt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{formatRupees(subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery fee</span>
              <span>{deliveryFee > 0 ? `₹${formatRupees(deliveryFee)}` : "Free"}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-800 text-base pt-1.5 border-t">
              <span>Total</span>
              <span className="text-green-600">₹{formatRupees(total)}</span>
            </div>
          </div>

          <p className="text-xs text-gray-400 bg-gray-50 rounded-lg p-3">Cash on Delivery — pay when your order arrives or when you pick it up.</p>
        </div>
      </div>
    </div>
  );
}
