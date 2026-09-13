import { Home, Package, ShoppingCart, User } from 'lucide-react';
import React from 'react';

interface BottomTabBarProps {
  currentPath: string;
  cartCount: number;
  isLoggedIn: boolean;
  onCartClick: () => void;
}

/** App-style bottom tab bar shown on mobile only — the storefront's four
 * real destinations (Home, Products, Cart, Account) are exactly the ≤5-item
 * case bottom bars are built for, and it's the standard pattern for
 * grocery/shopping PWAs (thumb-reachable, always visible, no menu to open).
 * Cart opens the same CartSidebar the desktop cart button does rather than
 * navigating to a page. */
const BottomTabBar: React.FC<BottomTabBarProps> = ({ currentPath, cartCount, isLoggedIn, onCartClick }) => {
  const tabs = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Products', path: '/products', icon: Package },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-[200] flex border-t border-border bg-card sm:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {tabs.map((tab) => {
        const active = currentPath === tab.path;
        const Icon = tab.icon;
        return (
          <a
            key={tab.path}
            href={tab.path}
            className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 ${
              active ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="text-[11px] font-medium">{tab.name}</span>
          </a>
        );
      })}

      <button
        type="button"
        onClick={onCartClick}
        className="relative flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 text-muted-foreground"
      >
        <span className="relative">
          <ShoppingCart className="h-5 w-5" />
          {cartCount > 0 && (
            <span className="absolute -right-2 -top-2 flex h-4 w-4 items-center justify-center bg-rust text-[10px] font-bold text-ivory">
              {cartCount}
            </span>
          )}
        </span>
        <span className="text-[11px] font-medium">Cart</span>
      </button>

      <a
        href={isLoggedIn ? '/account' : '/login'}
        className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 ${
          currentPath === '/account' || currentPath === '/login' ? 'text-primary' : 'text-muted-foreground'
        }`}
      >
        <User className="h-5 w-5" />
        <span className="text-[11px] font-medium">Account</span>
      </a>
    </nav>
  );
};

export default BottomTabBar;
