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

const display = { fontFamily: "'Space Grotesk', sans-serif" };

const LedgerRow: React.FC<{
  label: string;
  value: React.ReactNode;
  action?: React.ReactNode;
}> = ({ label, value, action }) => (
  <div className="flex items-center justify-between gap-4 py-4 border-b border-dashed border-gray-200 last:border-0">
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-0.5">{label}</p>
      <div className="text-gray-900 font-medium truncate">{value}</div>
    </div>
    {action}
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
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900" style={display}>
          Profile
        </h1>
        <p className="text-gray-500 text-sm mt-1">Your details, kept on file for faster checkout.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Ledger card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:col-span-2">
          <LedgerRow
            label="Name"
            value={!nameEditing ? customer.name || <span className="text-gray-400 font-normal">Not set</span> : null}
            action={
              !nameEditing && (
                <button onClick={() => setNameEditing(true)} className="text-sm font-semibold text-green-700 hover:text-green-800 shrink-0">
                  Change
                </button>
              )
            }
          />
          {nameEditing && (
            <div className="pb-4 -mt-2">
              <form onSubmit={handleUpdateName} className="flex gap-2">
                <input
                  type="text"
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  required
                  autoFocus
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm"
                  placeholder="Your full name"
                />
                <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setNameEditing(false)}
                  className="px-3 py-2 text-gray-500 hover:text-gray-700 text-sm"
                >
                  Cancel
                </button>
              </form>
            </div>
          )}
          {nameError && (
            <div className="flex items-center gap-1 -mt-2 pb-3 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>{nameError}</span>
            </div>
          )}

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
                  className="text-sm font-semibold text-green-700 hover:text-green-800 shrink-0"
                >
                  Change
                </button>
              )
            }
          />
          {emailStep === 'editing' && (
            <div className="pb-4 -mt-2">
              <form onSubmit={handleRequestEmailChange} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  autoFocus
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm"
                  placeholder="new-email@example.com"
                />
                <div className="flex gap-2">
                  <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium">
                    Send code
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailStep('idle')}
                    className="px-3 py-2 text-gray-500 hover:text-gray-700 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
          {emailStep === 'verify' && (
            <div className="pb-4 -mt-2 space-y-2">
              {emailInfo && <p className="text-sm text-gray-500">{emailInfo}</p>}
              <form onSubmit={handleConfirmEmailChange} className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ''))}
                  required
                  autoFocus
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none font-mono tracking-widest text-sm"
                  placeholder="000000"
                />
                <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium">
                  Confirm
                </button>
              </form>
            </div>
          )}
          {emailError && (
            <div className="flex items-center gap-1 -mt-2 pb-3 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>{emailError}</span>
            </div>
          )}

          <LedgerRow
            label="Phone"
            value={!phoneEditing ? customer.phone || <span className="text-gray-400 font-normal">Not set</span> : null}
            action={
              !phoneEditing && (
                <button onClick={() => setPhoneEditing(true)} className="text-sm font-semibold text-green-700 hover:text-green-800 shrink-0">
                  Change
                </button>
              )
            }
          />
          {phoneEditing && (
            <div className="pb-4 -mt-2">
              <form onSubmit={handleUpdatePhone} className="flex gap-2">
                <input
                  type="tel"
                  value={phoneValue}
                  onChange={(e) => setPhoneValue(e.target.value)}
                  maxLength={10}
                  required
                  autoFocus
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm"
                  placeholder="10-digit mobile number"
                />
                <button type="submit" className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium">
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setPhoneEditing(false)}
                  className="px-3 py-2 text-gray-500 hover:text-gray-700 text-sm"
                >
                  Cancel
                </button>
              </form>
            </div>
          )}
          {phoneError && (
            <div className="flex items-center gap-1 -mt-2 pb-3 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>{phoneError}</span>
            </div>
          )}

          <LedgerRow
            label="Password"
            value={<span className="tracking-widest">••••••••</span>}
            action={
              <a
                href={`/forgot-password?email=${encodeURIComponent(customer.email)}`}
                className="text-sm font-semibold text-green-700 hover:text-green-800 shrink-0"
              >
                Change
              </a>
            }
          />
        </div>

        {/* Quick glance: primary address */}
        <a
          href="/account/addresses"
          className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:border-green-200 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center">
              <MapPin className="w-4 h-4 text-green-600" />
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-green-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Primary address</p>
          {primaryAddress ? (
            <div>
              <p className="font-semibold text-gray-900 text-sm">{primaryAddress.label || 'Delivery address'}</p>
              <p className="text-gray-500 text-sm mt-0.5 truncate">
                {primaryAddress.addressLine}, {primaryAddress.city}
              </p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No saved address yet — add one for faster checkout.</p>
          )}
        </a>

        {/* Quick glance: latest order */}
        <a
          href="/account/orders"
          className="group bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:border-green-200 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center">
              <Package className="w-4 h-4 text-green-600" />
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-green-600 group-hover:translate-x-0.5 transition-all" />
          </div>
          <p className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">Latest order</p>
          {latestOrder ? (
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 text-sm font-mono truncate">{latestOrder.orderNumber}</p>
                <p className="text-gray-500 text-sm mt-0.5">
                  {formatLedgerDate(latestOrder.orderDate)} · {rupees(latestOrder.total)}
                </p>
              </div>
              <StatusStamp status={latestOrder.orderStatus} size="sm" />
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No orders yet — your history will show up here.</p>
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
