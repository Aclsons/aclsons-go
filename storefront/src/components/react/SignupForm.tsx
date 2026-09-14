import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import { signupRequestOtp, signupVerify, updateName } from '@/lib/api';
import { setCustomer } from '@/stores/customerStore';
import { syncCartNow } from '@/stores/cartStore';

const inputClass =
  'w-full border border-input bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary';

const SignupForm: React.FC = () => {
  const [step, setStep] = useState<'email' | 'verify'>('email');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signupRequestOtp(email);
      setStep('verify');
      setInfo(`We sent a 6-digit code to ${email}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send code');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      await signupRequestOtp(email);
      setInfo('A new code has been sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resend code');
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    try {
      const { customer } = await signupVerify(email, code, password);
      if (name.trim()) {
        try {
          const { customer: renamed } = await updateName(name.trim());
          setCustomer(renamed);
        } catch {
          // Non-critical — account is already created either way.
          setCustomer(customer);
        }
      } else {
        setCustomer(customer);
      }
      syncCartNow();
      window.location.href = '/account';
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify code');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-[13px] py-12 lg:py-20">
      <div className="bg-ivory border border-border p-6 sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center border border-border bg-card text-gold mb-5">
          <UserPlus size={20} />
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Create an account
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {step === 'email'
            ? 'Track orders and save addresses for next time.'
            : 'Enter the code we sent, then choose a password.'}
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2 border border-rust/30 bg-rust/5 p-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rust" />
            <p className="text-sm text-rust">{error}</p>
          </div>
        )}
        {info && !error && (
          <div className="mt-5 flex items-start gap-2 border border-primary/30 bg-primary/5 p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p className="text-sm text-primary">{info}</p>
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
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
              <p className="mt-1.5 text-xs text-muted-foreground">
                If you've ordered with us before under this email, your past orders will show up here automatically.
              </p>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="!mt-6 flex w-full items-center justify-center gap-2 bg-primary px-4 py-3 text-base font-semibold tracking-wide text-primary-foreground transition-colors hover:bg-forest-deep disabled:cursor-not-allowed disabled:bg-muted-foreground"
            >
              {submitting ? 'Sending code...' : 'Send verification code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="mt-6 space-y-4">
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
              <button type="button" onClick={handleResend} className="mt-1.5 text-xs text-primary hover:underline">
                Resend code
              </button>
            </div>
            <div>
              <label htmlFor="name" className="mb-2 block text-sm font-medium text-foreground">
                Full name <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <input type="text" id="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Your name" />
            </div>
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-foreground">
                Choose a password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                className={inputClass}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-foreground">
                Confirm password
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
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <a href="/login" className="font-medium text-primary hover:underline">
            Log in
          </a>
        </p>
      </div>
    </div>
  );
};

export default SignupForm;
