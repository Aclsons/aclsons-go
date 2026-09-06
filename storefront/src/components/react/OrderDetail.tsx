import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Copy, Check } from 'lucide-react';
import { getMyOrder, type Customer } from '@/lib/api';
import { formatLedgerDate, rupees } from '@/lib/accountFormat';
import AccountShell from './AccountShell';
import StatusStamp from './StatusStamp';

const display = { fontFamily: "'Space Grotesk', sans-serif" };
const mono = { fontFamily: "'IBM Plex Mono', monospace" };

interface Props {
  orderNumber: string;
}

type OrderDetailData = Awaited<ReturnType<typeof getMyOrder>>;

const CopyableOrderNumber: React.FC<{ value: string }> = ({ value }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard access denied — nothing to fall back to, silently ignore
        }
      }}
      className="inline-flex items-center gap-1.5 font-bold text-lg text-gray-900 hover:text-green-700 transition-colors"
      style={mono}
      title="Copy order number"
    >
      {value}
      {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
    </button>
  );
};

const OrderDetailContent: React.FC<{ customer: Customer; orderNumber: string }> = ({ orderNumber }) => {
  const [data, setData] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyOrder(orderNumber)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Order not found'))
      .finally(() => setLoading(false));
  }, [orderNumber]);

  if (loading) return null;

  if (error || !data) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-red-700">{error || 'Order not found'}</p>
      </div>
    );
  }

  const { order, history } = data;

  return (
    <div className="space-y-6">
      <a href="/account/orders" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-green-700">
        <ArrowLeft className="w-4 h-4" />
        Back to orders
      </a>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <div className="flex flex-col-reverse sm:flex-row items-center sm:items-start justify-between gap-4 mb-6 text-center sm:text-left">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Order</p>
            <CopyableOrderNumber value={order.orderNumber} />
            <p className="text-gray-500 text-sm mt-1">{formatLedgerDate(order.orderDate)}</p>
          </div>
          <StatusStamp status={order.orderStatus} size="lg" />
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm mb-6">
          <div>
            <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Type</p>
            <p className="font-semibold text-gray-900 capitalize mt-0.5">{order.orderType}</p>
          </div>
          {order.address && (
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold">Delivery address</p>
              <p className="font-semibold text-gray-900 mt-0.5">
                {order.address}, {order.city}, {order.state} — {order.pincode}
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-gray-200 pt-4 space-y-1.5 text-sm">
          <div className="flex justify-between text-gray-600">
            <span>Subtotal</span>
            <span style={mono}>{rupees(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-gray-600">
            <span>Delivery Fee</span>
            <span style={mono}>{order.deliveryFee === 0 ? 'Free' : rupees(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-100 text-base">
            <span style={display}>Total</span>
            <span className="text-green-700" style={mono}>
              {rupees(order.total)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
        <h2 className="font-bold text-gray-900 mb-5" style={display}>
          Status History
        </h2>
        <ul className="space-y-0">
          {history.map((h, i) => (
            <li key={i} className="flex gap-4 pb-5 last:pb-0 relative">
              {i < history.length - 1 && (
                <span className="absolute left-[5px] top-3 bottom-0 w-px bg-gray-200" aria-hidden="true" />
              )}
              <span className="w-[11px] h-[11px] rounded-full bg-green-600 mt-1.5 shrink-0 z-10 ring-4 ring-green-50" />
              <div>
                <p className="text-sm font-semibold text-gray-900 capitalize">{h.toStatus}</p>
                {h.notes && <p className="text-xs text-gray-500 mt-0.5">{h.notes}</p>}
                <p className="text-xs text-gray-400 mt-0.5" style={mono}>
                  {formatLedgerDate(h.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

const OrderDetail: React.FC<Props> = ({ orderNumber }) => (
  <AccountShell active="orders">{(customer) => <OrderDetailContent customer={customer} orderNumber={orderNumber} />}</AccountShell>
);

export default OrderDetail;
