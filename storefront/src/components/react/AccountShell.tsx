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

  return (
    <div className="mx-auto max-w-6xl px-[13px] py-8 lg:py-12">
      <div className="lg:grid lg:grid-cols-[300px_1fr] lg:gap-10">
        <aside className="mb-6 lg:mb-0">
          <div className="lg:sticky lg:top-24">
            {/* Passbook card */}
            <div className="relative overflow-visible border border-border bg-ivory">
              <Perforation className="absolute -top-[4px] left-0 right-0 z-10" />
              <div
                className="pointer-events-none absolute inset-0 opacity-70"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(135deg, hsl(var(--forest-deep) / 0.035) 0px, hsl(var(--forest-deep) / 0.035) 1px, transparent 1px, transparent 6px)',
                }}
              />
              <div className="relative p-5 sm:p-6">
                <p className="absolute top-4 right-5 sm:right-6 text-[9px] font-semibold uppercase tracking-wide text-gold/80">
                  Est. 1935
                </p>
                <div className="mb-4 flex items-center gap-3">
                  <div className="shrink-0 rounded-full border-2 border-double border-gold p-0.5">
                    <Avatar name={customer.name} email={customer.email} size="md" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                      Member Passbook
                    </p>
                    <h2 className="font-display truncate text-lg font-semibold text-forest-deep">
                      {customer.name || 'Valued Customer'}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-border pt-3 text-xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Member No.</p>
                    <p className="font-mono font-semibold text-foreground">{memberNo}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Since</p>
                    <p className="font-mono font-semibold text-foreground">{since}</p>
                  </div>
                </div>

                {stats && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="border border-border bg-card px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Orders</p>
                      <p className="font-mono font-bold text-primary">{stats.orderCount}</p>
                    </div>
                    <div className="border border-border bg-card px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Spent</p>
                      <p className="font-mono font-bold text-primary">{rupees(stats.totalSpent)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tab nav */}
            <nav className="-mx-1 mt-4 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.id === active;
                return (
                  <a
                    key={tab.id}
                    href={tab.href}
                    className={`flex items-center gap-2.5 whitespace-nowrap border-l-[3px] px-4 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-transparent text-muted-foreground hover:bg-secondary hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {tab.label}
                  </a>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center gap-2.5 whitespace-nowrap border-l-[3px] border-transparent px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-rust/10 hover:text-rust"
              >
                <LogOut className="h-4 w-4 shrink-0" />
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
