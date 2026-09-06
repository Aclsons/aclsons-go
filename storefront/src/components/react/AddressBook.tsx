import React, { useEffect, useState } from 'react';
import { AlertCircle, Plus, Pencil, Trash2, Star, MapPin } from 'lucide-react';
import {
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  type Address,
  type AddressInput,
  type Customer,
} from '@/lib/api';
import AccountShell from './AccountShell';

const display = { fontFamily: "'Space Grotesk', sans-serif" };
const emptyForm: AddressInput = { label: '', addressLine: '', city: 'Kochi', state: 'Kerala', pincode: '' };

const AddressForm: React.FC<{
  initial: AddressInput;
  onCancel: () => void;
  onSaved: () => void;
  save: (input: AddressInput) => Promise<unknown>;
}> = ({ initial, onCancel, onSaved, save }) => {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await save(form);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save address');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl shadow-sm border-2 border-dashed border-green-200 p-6 space-y-4"
    >
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Label (optional)</label>
        <input
          type="text"
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
          placeholder="Home, Work, ..."
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Address *</label>
        <textarea
          value={form.addressLine}
          onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
          required
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none resize-none"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">City *</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">State *</label>
          <input
            type="text"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Pincode *</label>
        <input
          type="text"
          value={form.pincode}
          onChange={(e) => setForm({ ...form, pincode: e.target.value })}
          required
          maxLength={6}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-6 rounded-lg text-sm">
          Save
        </button>
        <button type="button" onClick={onCancel} className="text-gray-500 hover:text-gray-700 text-sm px-4">
          Cancel
        </button>
      </div>
    </form>
  );
};

const AddressCard: React.FC<{
  address: Address;
  onEdit: () => void;
  onDelete: () => void;
  onSetDefault: () => void;
}> = ({ address, onEdit, onDelete, onSetDefault }) => (
  <div className="relative bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col hover:shadow-md transition-shadow">
    {address.isDefault && (
      <span className="absolute -top-2 -right-2 inline-flex items-center gap-1 bg-[#a9762f] text-white text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full shadow-sm rotate-3">
        <Star className="w-3 h-3 fill-current" />
        Default
      </span>
    )}
    <div className="flex items-start gap-3 mb-3">
      <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center shrink-0">
        <MapPin className="w-4 h-4 text-green-600" />
      </div>
      <div className="min-w-0">
        <p className="font-bold text-gray-900" style={display}>
          {address.label || 'Address'}
        </p>
      </div>
    </div>
    <p className="text-gray-700 text-sm leading-relaxed flex-1">{address.addressLine}</p>
    <p className="text-gray-500 text-sm mt-1 font-mono">
      {address.city}, {address.state} — {address.pincode}
    </p>
    <div className="flex items-center justify-between mt-4 pt-3 border-t border-dashed border-gray-200">
      {!address.isDefault ? (
        <button onClick={onSetDefault} className="text-xs font-semibold text-green-700 hover:text-green-800">
          Set as default
        </button>
      ) : (
        <span />
      )}
      <div className="flex gap-1">
        <button onClick={onEdit} className="p-2 text-gray-400 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors" aria-label="Edit">
          <Pencil className="w-4 h-4" />
        </button>
        <button onClick={onDelete} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" aria-label="Delete">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
);

const AddressBookContent: React.FC<{ customer: Customer }> = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<number | 'new' | null>(null);

  const load = async () => {
    try {
      setAddresses(await listAddresses());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load addresses');
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number) => {
    setError('');
    try {
      await deleteAddress(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete address');
    }
  };

  const handleSetDefault = async (id: number) => {
    setError('');
    try {
      await setDefaultAddress(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set default address');
    }
  };

  if (!loaded) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900" style={display}>
          Saved Addresses
        </h1>
        <p className="text-gray-500 text-sm mt-1">Where we deliver — add as many as you like.</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {addresses.map((address) =>
          editingId === address.id ? (
            <AddressForm
              key={address.id}
              initial={{
                label: address.label || '',
                addressLine: address.addressLine,
                city: address.city,
                state: address.state,
                pincode: address.pincode,
              }}
              onCancel={() => setEditingId(null)}
              onSaved={() => {
                setEditingId(null);
                load();
              }}
              save={(input) => updateAddress(address.id, input)}
            />
          ) : (
            <AddressCard
              key={address.id}
              address={address}
              onEdit={() => setEditingId(address.id)}
              onDelete={() => handleDelete(address.id)}
              onSetDefault={() => handleSetDefault(address.id)}
            />
          )
        )}

        {editingId === 'new' ? (
          <AddressForm
            initial={emptyForm}
            onCancel={() => setEditingId(null)}
            onSaved={() => {
              setEditingId(null);
              load();
            }}
            save={(input) => createAddress(input)}
          />
        ) : (
          <button
            onClick={() => setEditingId('new')}
            className="flex flex-col items-center justify-center gap-2 min-h-[160px] border-2 border-dashed border-gray-300 rounded-2xl text-gray-400 hover:border-green-400 hover:text-green-600 hover:bg-green-50/50 transition-colors"
          >
            <Plus className="w-6 h-6" />
            <span className="text-sm font-semibold">Add a new address</span>
          </button>
        )}
      </div>

      {addresses.length === 0 && editingId === null && (
        <p className="text-gray-500 text-sm">
          Your passbook has no addresses yet — add one to speed up delivery next time.
        </p>
      )}
    </div>
  );
};

const AddressBook: React.FC = () => (
  <AccountShell active="addresses">{(customer) => <AddressBookContent customer={customer} />}</AccountShell>
);

export default AddressBook;
