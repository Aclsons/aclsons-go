import React, { useState } from 'react';
import { AlertCircle, User } from 'lucide-react';
import { customerLogin } from '@/lib/api';
import { setCustomer } from '@/stores/customerStore';
import { syncCartNow } from '@/stores/cartStore';

const LoginForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { customer } = await customerLogin(email, password);
      setCustomer(customer);
      syncCartNow();
      window.location.href = '/account';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log in');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-[13px] py-12 lg:py-20">
      <div className="bg-ivory border border-border p-6 sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center border border-border bg-card text-gold mb-5">
          <User size={20} />
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">Log in</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Access your orders and saved addresses.</p>

        {error && (
          <div className="mt-5 flex items-start gap-2 border border-rust/30 bg-rust/5 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rust" />
            <p className="text-sm text-rust">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-medium text-foreground">
              Email
            </label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-medium text-foreground">
              Password
            </label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="••••••••"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="!mt-6 flex w-full items-center justify-center gap-2 bg-primary px-4 py-3 text-base font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-forest-deep disabled:cursor-not-allowed disabled:bg-muted-foreground"
          >
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <div className="mt-6 space-y-2 text-center text-sm text-muted-foreground">
          <p>
            <a href="/forgot-password" className="text-primary hover:underline">
              Forgot your password?
            </a>
          </p>
          <p>
            New here?{' '}
            <a href="/signup" className="font-medium text-primary hover:underline">
              Create an account
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
