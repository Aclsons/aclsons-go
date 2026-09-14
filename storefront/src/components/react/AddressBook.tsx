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

const emptyForm: AddressInput = { label: '', addressLine: '', city: 'Kochi', state: 'Kerala', pincode: '' };
const fieldClass =
  'w-full border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary';
const labelClass = 'mb-1 block text-sm font-medium text-foreground';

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
    <form onSubmit={handleSubmit} className="space-y-4 border-2 border-dashed border-primary/30 bg-card p-6">
      {error && (
        <div className="flex items-start gap-2 border border-rust/30 bg-rust/5 p-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rust" />
          <p className="text-sm text-rust">{error}</p>
        </div>
      )}
      <div>
        <label className={labelClass}>Label (optional)</label>
        <input
          type="text"
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
          className={fieldClass}
          placeholder="Home, Work, ..."
        />
      </div>
      <div>
        <label className={labelClass}>Address *</label>
        <textarea
          value={form.addressLine}
          onChange={(e) => setForm({ ...form, addressLine: e.target.value })}
          required
          rows={2}
          className={`${fieldClass} resize-none`}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>City *</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            required
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass}>State *</label>
          <input
            type="text"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            required
            className={fieldClass}
          />
        </div>
      </div>
      <div>
        <label className={labelClass}>Pincode *</label>
        <input
          type="text"
          value={form.pincode}
          onChange={(e) => setForm({ ...form, pincode: e.target.value })}
          required
          maxLength={6}
          className={fieldClass}
        />
      </div>
      <div className="flex gap-2">
        <button type="submit" className="bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-forest-deep">
          Save
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground">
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
  <div className="relative flex flex-col border border-border bg-card p-5 transition-colors hover:border-primary">
    {address.isDefault && (
      <span className="absolute -top-2.5 -right-2.5 inline-flex items-center gap-1 border border-gold bg-ivory px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-gold">
        <Star className="h-3 w-3 fill-current" />
        Default
      </span>
    )}
    <div className="mb-3 flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center border border-border bg-primary/5">
        <MapPin className="h-4 w-4 text-primary" />
      </div>
      <div className="min-w-0">
        <p className="font-display font-semibold text-foreground">{address.label || 'Address'}</p>
      </div>
    </div>
    <p className="flex-1 text-sm leading-relaxed text-foreground">{address.addressLine}</p>
    <p className="mt-1 font-mono text-sm text-muted-foreground">
      {address.city}, {address.state} — {address.pincode}
    </p>
    <div className="mt-4 flex items-center justify-between border-t border-dashed border-border pt-3">
      {!address.isDefault ? (
        <button onClick={onSetDefault} className="text-xs font-semibold text-primary hover:text-forest-deep">
          Set as default
        </button>
      ) : (
        <span />
      )}
      <div className="flex gap-1">
        <button onClick={onEdit} className="p-2 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary" aria-label="Edit">
          <Pencil className="h-4 w-4" />
        </button>
        <button onClick={onDelete} className="p-2 text-muted-foreground transition-colors hover:bg-rust/10 hover:text-rust" aria-label="Delete">
          <Trash2 className="h-4 w-4" />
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
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Saved Addresses</h1>
        <p className="mt-1 text-sm text-muted-foreground">Where we deliver — add as many as you like.</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 border border-rust/30 bg-rust/5 p-3">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rust" />
          <p className="text-sm text-rust">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            className="flex min-h-[160px] flex-col items-center justify-center gap-2 border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary"
          >
            <Plus className="h-6 w-6" />
            <span className="text-sm font-semibold">Add a new address</span>
          </button>
        )}
      </div>

      {addresses.length === 0 && editingId === null && (
        <p className="text-sm text-muted-foreground">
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
