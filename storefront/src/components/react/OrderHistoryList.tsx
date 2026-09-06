import React, { useEffect, useState } from 'react';
import { AlertCircle, Package, ChevronLeft, ChevronRight, Truck, Store } from 'lucide-react';
import { listMyOrders, type CustomerOrderSummary, type Customer } from '@/lib/api';
import { formatLedgerDate, rupees } from '@/lib/accountFormat';
import AccountShell from './AccountShell';
import StatusStamp from './StatusStamp';
import Perforation from './Perforation';

const display = { fontFamily: "'Space Grotesk', sans-serif" };
const mono = { fontFamily: "'IBM Plex Mono', monospace" };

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
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900" style={display}>
          Order History
        </h1>
        <p className="text-gray-500 text-sm mt-1">Every order you've placed with us, in one ledger.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Your passbook is empty.</p>
          <p className="text-gray-500 text-sm mt-1">Place your first order and it'll show up here.</p>
          <a
            href="/products"
            className="inline-block mt-4 text-sm font-semibold text-green-700 hover:text-green-800"
          >
            Start shopping →
          </a>
        </div>
      ) : (
        <div className="relative bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <Perforation className="absolute -top-[4px] left-0 right-0 z-10" />
          <div className="divide-y divide-dashed divide-gray-200">
            {orders.map((order) => (
              <a
                key={order.id}
                href={`/account/orders/${order.orderNumber}`}
                className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-5 py-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center shrink-0">
                    {order.orderType === 'delivery' ? (
                      <Truck className="w-4 h-4 text-green-600" />
                    ) : (
                      <Store className="w-4 h-4 text-green-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 text-sm truncate" style={mono}>
                      {order.orderNumber}
                    </p>
                    <p className="text-gray-500 text-xs mt-0.5">{formatLedgerDate(order.orderDate)}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pl-12 sm:pl-0">
                  <StatusStamp status={order.orderStatus} size="sm" />
                  <p className="font-bold text-gray-900 text-sm sm:w-24 text-right shrink-0" style={mono}>
                    {rupees(order.total)}
                  </p>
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
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-40 hover:border-green-500"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm text-gray-600" style={mono}>
            {page} / {totalPages}
          </span>
          <button
            onClick={() => load(page + 1)}
            disabled={page >= totalPages}
            className="p-2 rounded-lg border border-gray-300 disabled:opacity-40 hover:border-green-500"
          >
            <ChevronRight className="w-4 h-4" />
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
