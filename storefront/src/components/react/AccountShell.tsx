import React, { useEffect, useState } from 'react';
import { MapPin, Package, User as UserIcon, LogOut } from 'lucide-react';
import { listMyOrders, type Customer } from '@/lib/api';
import { ensureCustomerLoaded, logout as doLogout, subscribeToCustomer } from '@/stores/customerStore';
import { memberNumber, formatMemberSince, rupees } from '@/lib/accountFormat';
import Perforation from './Perforation';
import Avatar from './Avatar';

type Tab = 'profile' | 'addresses' | 'orders';

const TABS: { id: Tab; label: string; href: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'profile', label: 'Profile', href: '/account', icon: UserIcon },
  { id: 'addresses', label: 'Addresses', href: '/account/addresses', icon: MapPin },
  { id: 'orders', label: 'Orders', href: '/account/orders', icon: Package },
];

interface Stats {
  orderCount: number;
  totalSpent: number;
}

interface Props {
  active: Tab;
  children: (customer: Customer) => React.ReactNode;
}

// The shared shell for every /account/* page: a "member passbook" card
// (name, member number, member-since date, lifetime stats) plus tab
// navigation, both persistent across pages so moving between
// profile/addresses/orders reads like flipping pages in the same
// passbook rather than jumping between disconnected screens. Owns
// loading the customer once and redirecting guests to /login, so the
// four content components below don't each duplicate that.
const AccountShell: React.FC<Props> = ({ active, children }) => {
  const [customer, setCustomerState] = useState<Customer | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ensureCustomerLoaded().then((c) => {
      if (!c) {
        window.location.href = '/login';
        return;
      }
      setCustomerState(c);
      setLoading(false);
    });

    // Profile edits (name/email/phone) update the shared customerStore from
    // wherever the edit happened (e.g. AccountProfile) — subscribe so the
    // passbook card reflects them immediately instead of showing stale data
    // until the next full page load.
    return subscribeToCustomer((c) => {
      if (c) setCustomerState(c);
    });
  }, []);

  useEffect(() => {
    if (!customer) return;
    listMyOrders(1, 100)
      .then((result) => {
        const totalSpent = (result.items || []).reduce((sum, o) => sum + o.total, 0);
        setStats({ orderCount: result.total, totalSpent });
      })
      .catch(() => setStats({ orderCount: 0, totalSpent: 0 }));
  }, [customer]);

  const handleLogout = async () => {
    await doLogout();
    window.location.href = '/';
  };

  if (loading || !customer) return null;

  const memberNo = memberNumber(customer.id);
  const since = formatMemberSince(customer.memberSince);
  const mono = { fontFamily: "'IBM Plex Mono', monospace" };
  const display = { fontFamily: "'Space Grotesk', sans-serif" };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 lg:py-12">
      <div className="lg:grid lg:grid-cols-[300px_1fr] lg:gap-10">
        <aside className="mb-6 lg:mb-0">
          <div className="lg:sticky lg:top-24">
            {/* Passbook card */}
            <div className="relative bg-[#faf6ec] border border-[#e4dcc4] rounded-2xl shadow-sm overflow-visible">
              <Perforation className="absolute -top-[4px] left-0 right-0 z-10" />
              <div
                className="absolute inset-0 rounded-2xl opacity-70 pointer-events-none"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(135deg, rgba(21,128,61,0.035) 0px, rgba(21,128,61,0.035) 1px, transparent 1px, transparent 6px)',
                }}
              />
              <div className="relative p-5 sm:p-6">
                <p className="absolute top-4 right-5 sm:right-6 text-[9px] uppercase tracking-wide text-[#a9762f]/70 font-semibold">
                  Est. 1935
                </p>
                <div className="flex items-center gap-3 mb-4">
                  <div className="rounded-full border-2 border-double border-[#a9762f] p-0.5 shrink-0">
                    <Avatar name={customer.name} email={customer.email} size="md" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-widest text-[#6b6350] font-semibold">Member Passbook</p>
                    <h2 className="font-bold text-lg text-[#1c2b22] truncate" style={display}>
                      {customer.name || 'Valued Customer'}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-[#d8cfb8] pt-3 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-[#6b6350]">Member No.</p>
                    <p className="font-semibold text-[#1c2b22]" style={mono}>
                      {memberNo}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wide text-[#6b6350]">Since</p>
                    <p className="font-semibold text-[#1c2b22]" style={mono}>
                      {since}
                    </p>
                  </div>
                </div>

                {stats && (
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <div className="bg-white/70 rounded-lg px-3 py-2 border border-[#e4dcc4]">
                      <p className="text-[10px] uppercase tracking-wide text-[#6b6350]">Orders</p>
                      <p className="font-bold text-[#15803d]" style={mono}>
                        {stats.orderCount}
                      </p>
                    </div>
                    <div className="bg-white/70 rounded-lg px-3 py-2 border border-[#e4dcc4]">
                      <p className="text-[10px] uppercase tracking-wide text-[#6b6350]">Spent</p>
                      <p className="font-bold text-[#15803d]" style={mono}>
                        {rupees(stats.totalSpent)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tab nav */}
            <nav className="mt-4 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible -mx-1 px-1 lg:mx-0 lg:px-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.id === active;
                return (
                  <a
                    key={tab.id}
                    href={tab.href}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap border-l-[3px] transition-colors ${
                      isActive
                        ? 'bg-green-50 border-green-600 text-green-800'
                        : 'border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {tab.label}
                  </a>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-700 border-l-[3px] border-transparent transition-colors whitespace-nowrap"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                Log out
              </button>
            </nav>
          </div>
        </aside>

        <main className="min-w-0">{children(customer)}</main>
      </div>
    </div>
  );
};

export default AccountShell;
