import { Menu, X, ShoppingCart, User } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { getCartCount, subscribeToCart } from '@/stores/cartStore';
import { ensureCustomerLoaded, subscribeToCustomer } from '@/stores/customerStore';
import CartSidebar from './CartSidebar';

interface NavBarProps {
  currentPath?: string;
}

const NavBar = ({ currentPath = '/' }: NavBarProps) => {
  const [open, setOpen] = useState<boolean>(false);
  const [showCart, setShowCart] = useState<boolean>(false);
  const [cartCount, setCartCount] = useState(0);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navbarRef = useRef<HTMLDivElement | null>(null);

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
    { name: 'Contact', path: '/contact', cls: 'sm:hidden' },
  ];

  const handleClickOutside = (event: MouseEvent): void => {
    if (navbarRef.current && !navbarRef.current.contains(event.target as Node)) {
      setOpen(false);
    }
  };

  useEffect(() => {
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <nav ref={navbarRef} className="h-[90px] bg-neutral-50 px-[13px] sticky top-0 text-gray-800 shadow z-[200]">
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

        {/* Mobile: Account + Cart + Menu buttons */}
        <div className="flex items-center gap-3 sm:hidden">
          <a
            href={isLoggedIn ? '/account' : '/login'}
            className="hover:bg-white p-2 rounded-lg text-gray-800 hover:border-green-500 border border-transparent transition-all duration-300"
          >
            <User className="w-6 h-6" />
          </a>
          <button
            onClick={() => setShowCart(true)}
            className="relative hover:bg-white p-2 rounded-lg text-gray-800 hover:border-green-500 border border-transparent transition-all duration-300"
          >
            <ShoppingCart className="w-6 h-6" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
          <button onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>

        {/* Desktop + Mobile Menu */}
        <div
          className={`${open ? 'h-[260px]' : 'h-0'} absolute sm:h-auto top-[90px] sm:static bg-neutral-50 shadow sm:shadow-none left-0 w-full sm:w-fit overflow-clip transition-all duration-500`}
        >
          <ul className="flex flex-col sm:flex-row bg-neutral-50 px-5 sm:px-1 items-end sm:items-center gap-5 md:gap-10 font-medium text-xl sm:text-lg pt-5 pb-5 w-full sm:w-auto md:text-xl">
            {navItems.map((item, index) => (
              <NavItem
                link={item.path}
                title={item.name}
                cls={item.cls || ""}
                active={currentPath === item.path}
                onClick={() => setOpen(false)}
                key={index}
              />
            ))}

            {/* Desktop Account */}
            <li className="hidden sm:block">
              <a
                href={isLoggedIn ? '/account' : '/login'}
                className="hover:bg-white py-1 px-2 rounded-lg text-gray-800 hover:border-green-500 border border-transparent transition-all duration-300 inline-flex items-center gap-2"
              >
                <User className="w-5 h-5" />
              </a>
            </li>

            {/* Desktop Cart */}
            <li className="hidden sm:block">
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

            <li className="hidden sm:block">
              <a href="/contact">
                <button className="rounded px-5 py-2.5 !overflow-clip group bg-green-500 relative hover:bg-gradient-to-r hover:from-green-500 hover:to-green-400 text-white hover:ring-2 hover:ring-offset-2 hover:ring-green-400 transition-all ease-out duration-300">
                  <span className="absolute right-0 w-8 h-32 -mt-12 transition-all duration-1000 transform translate-x-12 bg-white opacity-10 rotate-12 group-hover:-translate-x-40 ease"></span>
                  <span className="relative">Contact</span>
                </button>
              </a>
            </li>
          </ul>
        </div>
      </div>

      <CartSidebar isOpen={showCart} onClose={() => setShowCart(false)} />
    </nav>
  );
};

const NavItem: React.FC<{
  title: string;
  link: string;
  cls?: string;
  active: boolean;
  onClick: () => void;
}> = ({ title, link, cls = "", active, onClick }) => (
  <li className={`${cls} w-full text-right`}>
    <a
      href={link}
      className={`${
        active ? 'border-green-500' : 'border-transparent'
      } hover:bg-white py-1 px-2 rounded-lg text-gray-800 hover:border-green-500 border transition-all duration-300 cursor-pointer block sm:inline`}
      onClick={onClick}
    >
      {title}
    </a>
  </li>
);

export default NavBar;
