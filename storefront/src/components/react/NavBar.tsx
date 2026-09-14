import { ShoppingCart, User } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { getCartCount, subscribeToCart } from '@/stores/cartStore';
import { ensureCustomerLoaded, subscribeToCustomer } from '@/stores/customerStore';
import BottomTabBar from './BottomTabBar';
import CartSidebar from './CartSidebar';

interface NavBarProps {
  currentPath?: string;
}

const NavBar = ({ currentPath = '/' }: NavBarProps) => {
  const [showCart, setShowCart] = useState<boolean>(false);
  const [cartCount, setCartCount] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setCartCount(getCartCount());
    const unsubscribe = subscribeToCart(() => {
      setCartCount(getCartCount());
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    ensureCustomerLoaded().then((c) => setIsLoggedIn(!!c));
    const unsubscribe = subscribeToCustomer((c) => setIsLoggedIn(!!c));
    return unsubscribe;
  }, []);

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Products', path: '/products' },
    { name: 'About', path: '/about' },
  ];

  return (
    <nav className="h-16 sm:h-20 bg-background px-[13px] sticky top-0 text-foreground border-b border-border z-[200]">
      <div className="max-w-screen-2xl mx-auto h-full py-2 flex items-center justify-between">
        <a href="/" className="h-full shrink-0">
          <img
            src="/primary-logo.png"
            height="80"
            width="200"
            alt="AC Lonappan Sons Logo"
            className="h-full object-contain w-fit"
          />
        </a>

        {/* Mobile: primary nav lives in the bottom tab bar now, so this top
            row only needs the secondary links that don't fit down there. */}
        <ul className="flex items-center gap-1 sm:hidden">
          <li>
            <a
              href="/about"
              className={`flex min-h-11 items-center px-3 text-sm font-medium transition-colors duration-200 hover:text-primary ${
                currentPath === '/about' ? 'text-primary' : 'text-foreground'
              }`}
            >
              About
            </a>
          </li>
          <li>
            <a
              href="/contact"
              className={`flex min-h-11 items-center px-3 text-sm font-medium transition-colors duration-200 hover:text-primary ${
                currentPath === '/contact' ? 'text-primary' : 'text-foreground'
              }`}
            >
              Contact
            </a>
          </li>
        </ul>

        {/* Desktop nav */}
        <ul className="hidden sm:flex items-center gap-8 md:gap-10 font-medium text-sm tracking-wide uppercase">
          {navItems.map((item, index) => (
            <NavItem link={item.path} title={item.name} active={currentPath === item.path} key={index} />
          ))}

          <li className="flex items-center gap-1 normal-case tracking-normal">
            <a
              href={isLoggedIn ? '/account' : '/login'}
              className="flex h-10 w-10 items-center justify-center text-foreground transition-colors duration-200 hover:text-primary"
              aria-label="Account"
            >
              <User className="w-5 h-5" />
            </a>

            <button
              onClick={() => setShowCart(true)}
              className="relative flex h-10 w-10 items-center justify-center text-foreground transition-colors duration-200 hover:text-primary cursor-pointer"
              aria-label="Cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center bg-rust px-1 text-[10px] font-bold text-background">
                  {cartCount}
                </span>
              )}
            </button>
          </li>

          <li className="normal-case tracking-normal">
            <a
              href="/contact"
              className="inline-block bg-gold px-5 py-2.5 text-sm font-semibold text-forest-deep transition-colors duration-200 hover:bg-gold/90"
            >
              Contact
            </a>
          </li>
        </ul>
      </div>

      <CartSidebar isOpen={showCart} onClose={() => setShowCart(false)} />
      <BottomTabBar currentPath={currentPath} cartCount={cartCount} isLoggedIn={isLoggedIn} onCartClick={() => setShowCart(true)} />
    </nav>
  );
};

const NavItem: React.FC<{
  title: string;
  link: string;
  active: boolean;
}> = ({ title, link, active }) => (
  <li>
    <a
      href={link}
      className={`relative py-1 transition-colors duration-200 hover:text-primary after:absolute after:-bottom-1 after:left-0 after:h-px after:bg-gold after:transition-all after:duration-200 ${
        active ? 'text-primary after:w-full' : 'text-foreground after:w-0 hover:after:w-full'
      }`}
    >
      {title}
    </a>
  </li>
);

export default NavBar;
