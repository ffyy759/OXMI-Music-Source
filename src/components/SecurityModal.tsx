import React, { useState } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { Validators } from '../utils/helpers';

export function PasswordModal({
  open,
  mode,
  title,
  subtitle,
  confirmLabel,
  onClose,
  onConfirm,
  verifyFn,
}: {
  open: boolean;
  mode: 'set' | 'verify';
  title: string;
  subtitle: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: (password: string) => void;
  verifyFn?: (password: string) => boolean;
}) {
  const [value, setValue] = useState('');
  const [confirmVal, setConfirmVal] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const resetAndClose = () => {
    setValue('');
    setConfirmVal('');
    setError(null);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (mode === 'set') {
      const err = Validators.chatPassword(trimmed);
      if (err) {
        setError(err);
        return;
      }
      if (trimmed !== confirmVal.trim()) {
        setError('Passwords do not match.');
        return;
      }
      setValue('');
      setConfirmVal('');
      setError(null);
      onConfirm(trimmed);
    } else {
      if (!trimmed) {
        setError('Enter your password.');
        return;
      }
      if (verifyFn && !verifyFn(trimmed)) {
        setError('Incorrect password. Try again.');
        return;
      }
      setValue('');
      setError(null);
      onConfirm(trimmed);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#24304A] dark:bg-[#111827]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#60A5FA]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
                {title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1B253D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-[#94A3B8]">
          {subtitle}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              autoFocus
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setError(null);
              }}
              placeholder={mode === 'set' ? 'Enter secret password (4+ chars)' : 'Enter password'}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 dark:text-[#94A3B8]"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {mode === 'set' && (
            <input
              type={show ? 'text' : 'password'}
              value={confirmVal}
              onChange={(e) => {
                setConfirmVal(e.target.value);
                setError(null);
              }}
              placeholder="Confirm secret password"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            />
          )}

          {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1B253D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl oxmi-brand-gradient px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
