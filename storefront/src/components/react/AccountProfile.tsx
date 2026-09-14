import React, { useEffect, useState } from 'react';
import { AlertCircle, MapPin, Package, ChevronRight } from 'lucide-react';
import {
  requestEmailChange,
  confirmEmailChange,
  updatePhone,
  updateName,
  listAddresses,
  listMyOrders,
  type Customer,
  type Address,
  type CustomerOrderSummary,
} from '@/lib/api';
import { setCustomer } from '@/stores/customerStore';
import { formatLedgerDate, rupees } from '@/lib/accountFormat';
import AccountShell from './AccountShell';
import StatusStamp from './StatusStamp';

const inlineInputClass =
  'flex-1 border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary';
const saveButtonClass = 'bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-forest-deep';
const cancelButtonClass = 'px-3 py-2 text-sm text-muted-foreground hover:text-foreground';

const LedgerRow: React.FC<{
  label: string;
  value: React.ReactNode;
  action?: React.ReactNode;
}> = ({ label, value, action }) => (
  <div className="flex items-center justify-between gap-4 border-b border-dashed border-border py-4 last:border-0">
    <div className="min-w-0">
      <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="truncate font-medium text-foreground">{value}</div>
    </div>
    {action}
  </div>
);

const FieldError: React.FC<{ message: string }> = ({ message }) => (
  <div className="-mt-2 flex items-center gap-1 pb-3 text-sm text-rust">
    <AlertCircle className="h-4 w-4" />
    <span>{message}</span>
  </div>
);

const ProfileContent: React.FC<{ customer: Customer }> = ({ customer: initialCustomer }) => {
  const [customer, setLocalCustomer] = useState(initialCustomer);
  const [primaryAddress, setPrimaryAddress] = useState<Address | null>(null);
  const [latestOrder, setLatestOrder] = useState<CustomerOrderSummary | null>(null);

  const [nameEditing, setNameEditing] = useState(false);
  const [nameValue, setNameValue] = useState(initialCustomer.name || '');
  const [nameError, setNameError] = useState('');

  const [emailStep, setEmailStep] = useState<'idle' | 'editing' | 'verify'>('idle');
  const [newEmail, setNewEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailInfo, setEmailInfo] = useState('');

  const [phoneEditing, setPhoneEditing] = useState(false);
  const [phoneValue, setPhoneValue] = useState(initialCustomer.phone || '');
  const [phoneError, setPhoneError] = useState('');

  useEffect(() => {
    listAddresses()
      .then((addresses) => setPrimaryAddress(addresses.find((a) => a.isDefault) || addresses[0] || null))
      .catch(() => {});
    listMyOrders(1, 1)
      .then((result) => setLatestOrder(result.items?.[0] || null))
      .catch(() => {});
  }, []);

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError('');
    try {
      const { customer: updated } = await updateName(nameValue.trim());
      setCustomer(updated);
      setLocalCustomer(updated);
      setNameEditing(false);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'Failed to update name');
    }
  };

  const handleRequestEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    try {
      await requestEmailChange(newEmail);
      setEmailStep('verify');
      setEmailInfo(`We sent a code to ${newEmail}.`);
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Failed to request change');
    }
  };

  const handleConfirmEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError('');
    try {
      const { customer: updated } = await confirmEmailChange(emailCode);
      setCustomer(updated);
      setLocalCustomer(updated);
      setEmailStep('idle');
      setEmailInfo('');
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Failed to confirm change');
    }
  };

  const handleUpdatePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError('');
    try {
      const { customer: updated } = await updatePhone(phoneValue);
      setCustomer(updated);
      setLocalCustomer(updated);
      setPhoneEditing(false);
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : 'Failed to update phone');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your details, kept on file for faster checkout.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Ledger card */}
        <div className="border border-border bg-card p-6 md:col-span-2">
          <LedgerRow
            label="Name"
            value={!nameEditing ? customer.name || <span className="font-normal text-muted-foreground">Not set</span> : null}
            action={
              !nameEditing && (
                <button onClick={() => setNameEditing(true)} className="shrink-0 text-sm font-semibold text-primary hover:text-forest-deep">
                  Change
                </button>
              )
            }
          />
          {nameEditing && (
            <div className="-mt-2 pb-4">
              <form onSubmit={handleUpdateName} className="flex gap-2">
                <input
                  type="text"
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  required
                  autoFocus
                  className={inlineInputClass}
                  placeholder="Your full name"
                />
                <button type="submit" className={saveButtonClass}>
                  Save
                </button>
                <button type="button" onClick={() => setNameEditing(false)} className={cancelButtonClass}>
                  Cancel
                </button>
              </form>
            </div>
          )}
          {nameError && <FieldError message={nameError} />}

          <LedgerRow
            label="Email"
            value={emailStep === 'idle' ? customer.email : null}
            action={
              emailStep === 'idle' && (
                <button
                  onClick={() => {
                    setEmailStep('editing');
                    setNewEmail('');
                    setEmailError('');
                  }}
                  className="shrink-0 text-sm font-semibold text-primary hover:text-forest-deep"
                >
                  Change
                </button>
              )
            }
          />
          {emailStep === 'editing' && (
            <div className="-mt-2 pb-4">
              <form onSubmit={handleRequestEmailChange} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  autoFocus
                  className={inlineInputClass}
                  placeholder="new-email@example.com"
                />
                <div className="flex gap-2">
                  <button type="submit" className={saveButtonClass}>
                    Send code
                  </button>
                  <button type="button" onClick={() => setEmailStep('idle')} className={cancelButtonClass}>
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
          {emailStep === 'verify' && (
            <div className="-mt-2 space-y-2 pb-4">
              {emailInfo && <p className="text-sm text-muted-foreground">{emailInfo}</p>}
              <form onSubmit={handleConfirmEmailChange} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ''))}
                  required
                  autoFocus
                  className={`${inlineInputClass} font-mono tracking-widest`}
                  placeholder="000000"
                />
                <button type="submit" className={saveButtonClass}>
                  Confirm
                </button>
              </form>
            </div>
          )}
          {emailError && <FieldError message={emailError} />}

          <LedgerRow
            label="Phone"
            value={!phoneEditing ? customer.phone || <span className="font-normal text-muted-foreground">Not set</span> : null}
            action={
              !phoneEditing && (
                <button onClick={() => setPhoneEditing(true)} className="shrink-0 text-sm font-semibold text-primary hover:text-forest-deep">
                  Change
                </button>
              )
            }
          />
          {phoneEditing && (
            <div className="-mt-2 pb-4">
              <form onSubmit={handleUpdatePhone} className="flex gap-2">
                <input
                  type="tel"
                  value={phoneValue}
                  onChange={(e) => setPhoneValue(e.target.value)}
                  maxLength={10}
                  required
                  autoFocus
                  className={inlineInputClass}
                  placeholder="10-digit mobile number"
                />
                <button type="submit" className={saveButtonClass}>
                  Save
                </button>
                <button type="button" onClick={() => setPhoneEditing(false)} className={cancelButtonClass}>
                  Cancel
                </button>
              </form>
            </div>
          )}
          {phoneError && <FieldError message={phoneError} />}

          <LedgerRow
            label="Password"
            value={<span className="tracking-widest">••••••••</span>}
            action={
              <a
                href={`/forgot-password?email=${encodeURIComponent(customer.email)}`}
                className="shrink-0 text-sm font-semibold text-primary hover:text-forest-deep"
              >
                Change
              </a>
            }
          />
        </div>

        {/* Quick glance: primary address */}
        <a href="/account/addresses" className="group border border-border bg-card p-6 transition-colors hover:border-primary">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center border border-border bg-primary/5">
              <MapPin className="h-4 w-4 text-primary" />
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Primary address</p>
          {primaryAddress ? (
            <div>
              <p className="text-sm font-semibold text-foreground">{primaryAddress.label || 'Delivery address'}</p>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">
                {primaryAddress.addressLine}, {primaryAddress.city}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No saved address yet — add one for faster checkout.</p>
          )}
        </a>

        {/* Quick glance: latest order */}
        <a href="/account/orders" className="group border border-border bg-card p-6 transition-colors hover:border-primary">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center border border-border bg-primary/5">
              <Package className="h-4 w-4 text-primary" />
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
          </div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Latest order</p>
          {latestOrder ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-mono text-sm font-semibold text-foreground">{latestOrder.orderNumber}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {formatLedgerDate(latestOrder.orderDate)} · {rupees(latestOrder.total)}
                </p>
              </div>
              <StatusStamp status={latestOrder.orderStatus} size="sm" />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No orders yet — your history will show up here.</p>
          )}
        </a>
      </div>
    </div>
  );
};

const AccountProfile: React.FC = () => (
  <AccountShell active="profile">{(customer) => <ProfileContent customer={customer} />}</AccountShell>
);

export default AccountProfile;
