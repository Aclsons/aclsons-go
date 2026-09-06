import type { CartItem } from '@/stores/cartStore';

export interface FormData {
  name: string;
  phone: string;
  email: string;
  deliveryType: 'pickup' | 'delivery';
  address?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export const VALID_PINCODES = ['682030', '682031', '682032', '682033'];

export const calculateDeliveryFee = (deliveryType: string): number => {
  return deliveryType === 'delivery' ? 50 : 0;
};

export const validateForm = (data: FormData): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!data.name || data.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  }

  const phoneRegex = /^[6-9]\d{9}$/;
  if (!phoneRegex.test(data.phone)) {
    errors.phone = 'Enter valid 10-digit mobile number';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(data.email || '')) {
    errors.email = 'Enter a valid email address';
  }

  if (data.deliveryType === 'delivery') {
    if (!data.address?.street || data.address.street.trim().length === 0) {
      errors.street = 'Street address is required';
    }
    if (!data.address?.city || data.address.city.trim().length === 0) {
      errors.city = 'City is required';
    }
    if (!data.address?.state || data.address.state.trim().length === 0) {
      errors.state = 'State is required';
    }
    if (!data.address?.pincode) {
      errors.pincode = 'Pincode is required';
    } else if (!VALID_PINCODES.includes(data.address.pincode)) {
      errors.pincode = `We only deliver to pincodes: ${VALID_PINCODES.join(', ')}`;
    }
  }

  return errors;
};

// Maps checkout form + cart into our Go API's POST /api/checkout body shape
// (internal/handlers/api/public/checkout.go's checkoutRequest — camelCase).
export const formatOrderForBackendAPI = (formData: FormData, cart: CartItem[]) => {
  const orderData: {
    orderType: 'pickup' | 'delivery';
    shopperName: string;
    phoneNumber: string;
    email: string;
    address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    items: Array<{ productId: number; quantity: number }>;
    notes?: string;
  } = {
    orderType: formData.deliveryType,
    shopperName: formData.name,
    phoneNumber: formData.phone,
    email: formData.email,
    items: cart.map((item) => ({
      productId: item.id,
      quantity: item.cartQuantity,
    })),
  };

  if (formData.deliveryType === 'delivery' && formData.address) {
    orderData.address = formData.address.street;
    orderData.city = formData.address.city;
    orderData.state = formData.address.state;
    orderData.pincode = formData.address.pincode;
  }

  return orderData;
};
