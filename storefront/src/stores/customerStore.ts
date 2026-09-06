import { getMe, customerLogout, type Customer } from '@/lib/api';

const CUSTOMER_EVENT = 'customer-updated';

// In-memory only — unlike the cart, session state lives in an httpOnly
// cookie the JS can't read directly, so there's nothing useful to persist
// in localStorage here. null = "not checked yet", undefined-ish falsy
// after a checked-and-logged-out state is represented as null too; use
// `checked` to distinguish "still loading" from "checked, logged out".
let customer: Customer | null = null;
let checked = false;
let pending: Promise<Customer | null> | null = null;

const notify = () => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CUSTOMER_EVENT, { detail: customer }));
};

// Fetches /auth/me once and caches the result for the rest of the page's
// lifetime; call refreshCustomer() after login/signup/logout/profile
// edits to force a re-fetch. Also mints the csrf_token cookie (any GET
// through the customer route group does, per internal/middleware/csrf.go)
// before the shopper can hit any mutating endpoint.
export const ensureCustomerLoaded = async (): Promise<Customer | null> => {
  if (checked) return customer;
  if (pending) return pending;

  pending = getMe()
    .then(({ customer: c }) => {
      customer = c;
      checked = true;
      notify();
      return customer;
    })
    .catch(() => {
      customer = null;
      checked = true;
      notify();
      return null;
    })
    .finally(() => {
      pending = null;
    });

  return pending;
};

export const getCustomer = (): Customer | null => customer;

export const isChecked = (): boolean => checked;

export const setCustomer = (c: Customer | null) => {
  customer = c;
  checked = true;
  notify();
};

export const refreshCustomer = async (): Promise<Customer | null> => {
  checked = false;
  return ensureCustomerLoaded();
};

export const logout = async () => {
  try {
    await customerLogout();
  } finally {
    setCustomer(null);
  }
};

export const subscribeToCustomer = (callback: (customer: Customer | null) => void) => {
  const handler = ((event: CustomEvent<Customer | null>) => {
    callback(event.detail);
  }) as EventListener;

  window.addEventListener(CUSTOMER_EVENT, handler);
  return () => window.removeEventListener(CUSTOMER_EVENT, handler);
};
