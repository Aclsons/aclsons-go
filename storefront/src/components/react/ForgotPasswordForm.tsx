import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import { requestPasswordReset, confirmPasswordReset } from '@/lib/api';

const inputClass =
  'w-full border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary';

const ForgotPasswordForm: React.FC = () => {
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Coming from the account page's "reset password" link — skip
    // straight past the email step since we already know it.
    const params = new URLSearchParams(window.location.search);
    const prefilled = params.get('email');
    if (prefilled) {
      setEmail(prefilled);
      requestPasswordReset(prefilled).then(() => setStep('reset'));
    }
  }, []);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      await confirmPasswordReset(email, code, newPassword);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-[13px] py-12 lg:py-20">
      <div className="bg-ivory border border-border p-6 sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center border border-border bg-card text-gold mb-5">
          <KeyRound size={20} />
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Reset your password
        </h1>

        {error && (
          <div className="mt-5 flex items-start gap-2 border border-rust/30 bg-rust/5 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rust" />
            <p className="text-sm text-rust">{error}</p>
          </div>
        )}

        {step === 'email' && (
          <form onSubmit={handleRequest} className="mt-6 space-y-4">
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
                className={inputClass}
                placeholder="you@example.com"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="!mt-6 flex w-full items-center justify-center gap-2 bg-primary px-4 py-3 text-base font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-forest-deep disabled:cursor-not-allowed disabled:bg-muted-foreground"
            >
              {submitting ? 'Sending...' : 'Send reset code'}
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              If an account exists for <strong className="text-foreground">{email}</strong>, a code has been sent.
            </p>
            <div>
              <label htmlFor="code" className="mb-2 block text-sm font-medium text-foreground">
                Verification code
              </label>
              <input
                type="text"
                id="code"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
                className={`${inputClass} font-mono text-lg tracking-widest`}
                placeholder="000000"
              />
            </div>
            <div>
              <label htmlFor="newPassword" className="mb-2 block text-sm font-medium text-foreground">
                New password
              </label>
              <input
                type="password"
                id="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                className={inputClass}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-foreground">
                Confirm new password
              </label>
              <input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className={inputClass}
                placeholder="Re-enter password"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="!mt-6 flex w-full items-center justify-center gap-2 bg-primary px-4 py-3 text-base font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-forest-deep disabled:cursor-not-allowed disabled:bg-muted-foreground"
            >
              {submitting ? 'Resetting...' : 'Reset password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="mt-6 flex items-start gap-2 border border-primary/30 bg-primary/5 p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">Password reset successfully.</p>
              <a href="/login" className="text-sm text-primary hover:underline">
                Log in with your new password
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
