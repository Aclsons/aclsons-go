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
    <nav className="h-16 sm:h-[90px] bg-neutral-50 px-[13px] sticky top-0 text-gray-800 shadow z-[200]">
      <div className="max-w-screen-2xl mx-auto h-full py-[5px] flex items-center justify-between">
        <a href="/" className="h-full">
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
              className={`flex min-h-11 items-center rounded-lg border border-transparent px-3 text-sm font-medium transition-all duration-300 hover:border-green-500 hover:bg-white ${
                currentPath === '/about' ? 'text-green-600' : 'text-gray-800'
              }`}
            >
              About
            </a>
          </li>
          <li>
            <a
              href="/contact"
              className={`flex min-h-11 items-center rounded-lg border border-transparent px-3 text-sm font-medium transition-all duration-300 hover:border-green-500 hover:bg-white ${
                currentPath === '/contact' ? 'text-green-600' : 'text-gray-800'
              }`}
            >
              Contact
            </a>
          </li>
        </ul>

        {/* Desktop nav */}
        <ul className="hidden sm:flex bg-neutral-50 px-1 items-center gap-5 md:gap-10 font-medium text-lg md:text-xl">
          {navItems.map((item, index) => (
            <NavItem link={item.path} title={item.name} active={currentPath === item.path} key={index} />
          ))}

          <li>
            <a
              href={isLoggedIn ? '/account' : '/login'}
              className="hover:bg-white py-1 px-2 rounded-lg text-gray-800 hover:border-green-500 border border-transparent transition-all duration-300 inline-flex items-center gap-2"
            >
              <User className="w-5 h-5" />
            </a>
          </li>

          <li>
            <button
              onClick={() => setShowCart(true)}
              className="relative hover:bg-white py-1 px-2 rounded-lg text-gray-800 hover:border-green-500 border border-transparent transition-all duration-300 cursor-pointer inline-flex items-center gap-2"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </li>

          <li>
            <a href="/contact">
              <button className="rounded px-5 py-2.5 !overflow-clip group bg-green-500 relative hover:bg-gradient-to-r hover:from-green-500 hover:to-green-400 text-white hover:ring-2 hover:ring-offset-2 hover:ring-green-400 transition-all ease-out duration-300">
                <span className="absolute right-0 w-8 h-32 -mt-12 transition-all duration-1000 transform translate-x-12 bg-white opacity-10 rotate-12 group-hover:-translate-x-40 ease"></span>
                <span className="relative">Contact</span>
              </button>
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
      className={`${
        active ? 'border-green-500' : 'border-transparent'
      } hover:bg-white py-1 px-2 rounded-lg text-gray-800 hover:border-green-500 border transition-all duration-300 cursor-pointer`}
    >
      {title}
    </a>
  </li>
);

export default NavBar;
