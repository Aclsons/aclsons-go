import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, Copy, Check } from 'lucide-react';
import { getMyOrder, type Customer } from '@/lib/api';
import { formatLedgerDate, rupees } from '@/lib/accountFormat';
import AccountShell from './AccountShell';
import StatusStamp from './StatusStamp';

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
      className="inline-flex items-center gap-1.5 font-mono text-lg font-bold text-foreground transition-colors hover:text-primary"
      title="Copy order number"
    >
      {value}
      {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}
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
      <div className="flex items-start gap-2 border border-rust/30 bg-rust/5 p-4">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rust" />
        <p className="text-sm text-rust">{error || 'Order not found'}</p>
      </div>
    );
  }

  const { order, history } = data;

  return (
    <div className="space-y-6">
      <a href="/account/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to orders
      </a>

      <div className="border border-border bg-card p-6 sm:p-8">
        <div className="mb-6 flex flex-col-reverse items-center justify-between gap-4 text-center sm:flex-row sm:items-start sm:text-left">
          <div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Order</p>
            <CopyableOrderNumber value={order.orderNumber} />
            <p className="mt-1 text-sm text-muted-foreground">{formatLedgerDate(order.orderDate)}</p>
          </div>
          <StatusStamp status={order.orderStatus} size="lg" />
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Type</p>
            <p className="mt-0.5 font-semibold capitalize text-foreground">{order.orderType}</p>
          </div>
          {order.address && (
            <div className="col-span-2 sm:col-span-1">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Delivery address</p>
              <p className="mt-0.5 font-semibold text-foreground">
                {order.address}, {order.city}, {order.state} — {order.pincode}
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-dashed border-border pt-4">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Items Ordered
          </p>
          <div className="divide-y divide-dashed divide-border">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{item.productTitle}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {item.packetSize ? `${item.packetSize} · ` : ''}
                    {item.quantity} × {rupees(item.price)}
                  </p>
                </div>
                <p className="shrink-0 font-mono text-sm font-semibold text-foreground">{rupees(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-dashed border-border pt-4 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="font-mono">{rupees(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Delivery Fee</span>
            <span className="font-mono">{order.deliveryFee === 0 ? 'Free' : rupees(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-foreground">
            <span className="font-display">Total</span>
            <span className="font-mono text-primary">{rupees(order.total)}</span>
          </div>
        </div>
      </div>

      <div className="border border-border bg-card p-6 sm:p-8">
        <h2 className="font-display mb-5 font-semibold text-foreground">Status History</h2>
        <ul className="space-y-0">
          {history.map((h, i) => (
            <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
              {i < history.length - 1 && (
                <span className="absolute left-[5px] top-3 bottom-0 w-px bg-border" aria-hidden="true" />
              )}
              <span className="z-10 mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full bg-primary ring-4 ring-primary/10" />
              <div>
                <p className="text-sm font-semibold capitalize text-foreground">{h.toStatus}</p>
                {h.notes && <p className="mt-0.5 text-xs text-muted-foreground">{h.notes}</p>}
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">{formatLedgerDate(h.createdAt)}</p>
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
