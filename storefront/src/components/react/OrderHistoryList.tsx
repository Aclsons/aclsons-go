import React, { useEffect, useState } from 'react';
import { AlertCircle, Package, ChevronLeft, ChevronRight, Truck, Store } from 'lucide-react';
import { listMyOrders, type CustomerOrderSummary, type Customer } from '@/lib/api';
import { formatLedgerDate, rupees } from '@/lib/accountFormat';
import AccountShell from './AccountShell';
import StatusStamp from './StatusStamp';
import Perforation from './Perforation';

const OrderHistoryContent: React.FC<{ customer: Customer }> = () => {
  const [orders, setOrders] = useState<CustomerOrderSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (p: number) => {
    setLoading(true);
    try {
      const result = await listMyOrders(p);
      setOrders(result.items || []);
      setTotalPages(result.totalPages || 1);
      setPage(result.page || p);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
  }, []);

  if (loading) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Order History</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every order you've placed with us, in one ledger.</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 border border-rust/30 bg-rust/5 p-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rust" />
          <p className="text-sm text-rust">{error}</p>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="border border-border bg-card p-12 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="font-medium text-foreground">Your passbook is empty.</p>
          <p className="mt-1 text-sm text-muted-foreground">Place your first order and it'll show up here.</p>
          <a href="/products" className="mt-4 inline-block text-sm font-semibold text-primary hover:text-forest-deep">
            Start shopping →
          </a>
        </div>
      ) : (
        <div className="relative overflow-hidden border border-border bg-card">
          <Perforation className="absolute -top-[4px] left-0 right-0 z-10" />
          <div className="divide-y divide-dashed divide-border">
            {orders.map((order) => (
              <a
                key={order.id}
                href={`/account/orders/${order.orderNumber}`}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-secondary sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-primary/5">
                    {order.orderType === 'delivery' ? (
                      <Truck className="h-4 w-4 text-primary" />
                    ) : (
                      <Store className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-semibold text-foreground">{order.orderNumber}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatLedgerDate(order.orderDate)}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pl-12 sm:justify-end sm:gap-4 sm:pl-0">
                  <StatusStamp status={order.orderStatus} size="sm" />
                  <p className="shrink-0 text-right font-mono text-sm font-bold text-foreground sm:w-24">{rupees(order.total)}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => load(page - 1)}
            disabled={page <= 1}
            className="border border-border p-2 hover:border-primary disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => load(page + 1)}
            disabled={page >= totalPages}
            className="border border-border p-2 hover:border-primary disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

const OrderHistoryList: React.FC = () => (
  <AccountShell active="orders">{(customer) => <OrderHistoryContent customer={customer} />}</AccountShell>
);

export default OrderHistoryList;
