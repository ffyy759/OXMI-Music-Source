import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  AtSign,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Music2,
  Phone,
  ShieldCheck,
  User,
  WifiOff,
} from 'lucide-react';
import { useOxmi } from '../context/OxmiContext';
import { Validators } from '../utils/helpers';
import { OxmiBrandLogo } from '../components/Common';

type AuthView = 'login' | 'register' | 'forgot';

export function AuthScreen({ onOpenOfflineMusic }: { onOpenOfflineMusic?: () => void }) {
  const [view, setView] = useState<AuthView>('login');
  if (view === 'register') return <RegisterForm onBack={() => setView('login')} />;
  if (view === 'forgot') return <ForgotForm onBack={() => setView('login')} />;
  return (
    <LoginForm
      onGoRegister={() => setView('register')}
      onGoForgot={() => setView('forgot')}
      onOpenOfflineMusic={onOpenOfflineMusic}
    />
  );
}

function LoginForm({
  onGoRegister,
  onGoForgot,
  onOpenOfflineMusic,
}: {
  onGoRegister: () => void;
  onGoForgot: () => void;
  onOpenOfflineMusic?: () => void;
}) {
  const { login, showToast } = useOxmi();
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = Validators.email(email);
    if (err) {
      showToast(err, 'error');
      return;
    }
    if (!password) {
      showToast('Password is required.', 'error');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-5 py-10 dark:bg-[#070A14]">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl dark:border-[#24304A] dark:bg-[#111827]">
        <div className="flex flex-col items-center text-center">
          <OxmiBrandLogo size={72} showWordmark axis="vertical" />
          <p className="mt-2.5 text-sm text-slate-600 dark:text-[#94A3B8]">
            Welcome back to your private circle
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
              Email Address
            </span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={loading}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] disabled:opacity-60 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
              Password
            </span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
              <input
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={loading}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none focus:border-[#7C3AED] disabled:opacity-60 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label="Toggle password"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#64748B]"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onGoForgot}
              disabled={loading}
              className="text-xs font-semibold text-[#2563EB] hover:underline disabled:opacity-60 dark:text-[#60A5FA]"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition hover:opacity-95 active:scale-[0.99] disabled:opacity-70"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? 'Logging In...' : 'Log In'}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-[#94A3B8]">
          New to OXMI CHAT?{' '}
          <button
            type="button"
            onClick={onGoRegister}
            disabled={loading}
            className="font-bold text-[#2563EB] hover:underline disabled:opacity-60 dark:text-[#60A5FA]"
          >
            Create Account
          </button>
        </p>

        {onOpenOfflineMusic && (
          <div className="mt-5 border-t border-slate-200 pt-5 dark:border-[#24304A]">
            {isOffline && (
              <p className="mb-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
                <WifiOff className="h-3.5 w-3.5" />
                No internet detected — play your saved songs offline
              </p>
            )}
            <button
              type="button"
              onClick={onOpenOfflineMusic}
              className={`inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl text-sm font-bold transition active:scale-[0.99] ${
                isOffline
                  ? 'oxmi-brand-gradient text-white shadow-lg shadow-[#7C3AED]/25'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]'
              }`}
            >
              <Music2 className="h-4 w-4" />
              <span>{isOffline ? 'Open Offline Music (No Internet)' : 'Open Offline Music'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function RegisterForm({ onBack }: { onBack: () => void }) {
  const { register, isUsernameAvailable, showToast } = useOxmi();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [dob, setDob] = useState('2000-01-15');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  const trimmedUsername = username.trim();
  const usernameValidFormat = trimmedUsername.length > 0 && Validators.isValidUsernameFormat(trimmedUsername);

  useEffect(() => {
    if (!usernameValidFormat) {
      setUsernameStatus('idle');
      return;
    }
    let cancelled = false;
    setUsernameStatus('checking');
    const timer = window.setTimeout(() => {
      isUsernameAvailable(trimmedUsername)
        .then((avail) => {
          if (!cancelled) setUsernameStatus(avail ? 'available' : 'taken');
        })
        .catch(() => {
          if (!cancelled) setUsernameStatus('idle');
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmedUsername, usernameValidFormat, isUsernameAvailable]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = [
      Validators.fullName(fullName),
      Validators.username(username),
      Validators.dateOfBirth(dob),
      Validators.phone(phone),
      Validators.email(email),
      Validators.password(password),
      password !== confirmPassword ? 'Passwords do not match.' : null,
      Validators.addressOptional(address),
    ].filter(Boolean);

    if (errs.length > 0) {
      showToast(errs[0]!, 'error');
      return;
    }
    if (usernameStatus === 'taken') {
      showToast('That username is already taken.', 'error');
      return;
    }

    setLoading(true);
    try {
      await register({ fullName, username, dateOfBirth: dob, phoneNumber: phone, email, password, address });
      showToast('Account created! Welcome to OXMI CHAT.', 'success');
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : 'Registration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-4 py-8 dark:bg-[#070A14]">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#24304A] dark:bg-[#111827] sm:p-8">
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-60 dark:text-[#94A3B8] dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Log In
        </button>

        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">
          Join OXMI CHAT
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-[#94A3B8]">
          Only your name, username, photo, and bio are visible to friends. Private details stay private.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <InputField
              icon={<User className="h-4 w-4" />}
              label="Full Name *"
              value={fullName}
              onChange={setFullName}
              placeholder="Your full name"
              disabled={loading}
            />
            <div>
              <InputField
                icon={<AtSign className="h-4 w-4" />}
                label="Username *"
                value={username}
                onChange={setUsername}
                placeholder="unique_username"
                disabled={loading}
              />
              {trimmedUsername.length > 0 && (
                <p
                  className={`mt-1 text-xs font-medium ${
                    !usernameValidFormat
                      ? 'text-[#EF4444]'
                      : usernameStatus === 'available'
                        ? 'text-[#22C55E]'
                        : usernameStatus === 'taken'
                          ? 'text-[#EF4444]'
                          : 'text-slate-500 dark:text-[#94A3B8]'
                  }`}
                >
                  {!usernameValidFormat
                    ? 'Use 3–24 lowercase letters, numbers, . or _'
                    : usernameStatus === 'checking'
                      ? 'Checking availability...'
                      : usernameStatus === 'available'
                        ? `@${trimmedUsername.toLowerCase()} is available`
                        : usernameStatus === 'taken'
                          ? 'Username already taken'
                          : ''}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <InputField
              icon={<Calendar className="h-4 w-4" />}
              label="Date of Birth * (Private)"
              type="date"
              value={dob}
              onChange={setDob}
              disabled={loading}
            />
            <InputField
              icon={<Phone className="h-4 w-4" />}
              label="Phone * (Private)"
              type="tel"
              value={phone}
              onChange={setPhone}
              placeholder="+91 98765 43210"
              disabled={loading}
            />
          </div>

          <InputField
            icon={<Mail className="h-4 w-4" />}
            label="Email Address * (Private)"
            type="email"
            value={email}
            onChange={setEmail}
            placeholder="you@example.com"
            disabled={loading}
          />

          <div className="grid gap-3.5 sm:grid-cols-2">
            <InputField
              icon={<Lock className="h-4 w-4" />}
              label="Password *"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="8+ chars, letters & numbers"
              disabled={loading}
            />
            <InputField
              icon={<Lock className="h-4 w-4" />}
              label="Confirm Password *"
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Re-enter password"
              disabled={loading}
            />
          </div>

          <InputField
            icon={<MapPin className="h-4 w-4" />}
            label="Address (Optional & Private)"
            value={address}
            onChange={setAddress}
            placeholder="City, State"
            disabled={loading}
          />

          <div className="flex items-start gap-2.5 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 p-3 text-xs text-slate-700 dark:text-[#CBD5E1]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#60A5FA]" />
            <span>Phone, email, date of birth, and address are never shown to other users.</span>
          </div>

          <button
            type="submit"
            disabled={loading || usernameStatus === 'checking'}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition hover:opacity-95 disabled:opacity-70"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

function ForgotForm({ onBack }: { onBack: () => void }) {
  const { resetPassword, showToast } = useOxmi();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = Validators.email(email);
    if (err) {
      showToast(err, 'error');
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : 'Unable to send reset link', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] px-5 py-10 dark:bg-[#070A14]">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl dark:border-[#24304A] dark:bg-[#111827]">
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 disabled:opacity-60 dark:text-[#94A3B8] dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Log In
        </button>

        {sent ? (
          <div className="py-6 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#22C55E]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[#F8FAFC]">
              Reset Link Sent
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-[#94A3B8]">
              Check {email.trim()} for instructions to reset your password.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="mt-6 w-full rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white"
            >
              Back to Log In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">
              Forgot your password?
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#94A3B8]">
              Enter your registered email address and we will send you a secure reset link.
            </p>
            <InputField
              icon={<Mail className="h-4 w-4" />}
              label="Email Address"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white disabled:opacity-70"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{loading ? 'Sending...' : 'Send Reset Link'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function InputField({
  icon,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
        {label}
      </span>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#64748B]">
          {icon}
        </span>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-[#7C3AED] disabled:opacity-60 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
        />
      </div>
    </label>
  );
}
