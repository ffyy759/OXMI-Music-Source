import React from 'react';
import { APP_CONSTANTS } from '../types/models';

export function OxmiBrandLogo({
  size = 32,
  showWordmark = false,
  axis = 'horizontal',
}: {
  size?: number;
  showWordmark?: boolean;
  axis?: 'horizontal' | 'vertical';
}) {
  const emblem = (
    <div
      className="shrink-0 overflow-hidden shadow-lg shadow-[#7C3AED]/30 ring-1 ring-white/10"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }}
    >
      <img
        src={APP_CONSTANTS.logoUrl}
        alt="OXMI CHAT"
        className="h-full w-full object-cover"
        referrerPolicy="no-referrer"
        onError={(e) => {
          const el = e.currentTarget;
          el.style.display = 'none';
          const parent = el.parentElement;
          if (parent && !parent.querySelector('.oxmi-fallback-mark')) {
            const div = document.createElement('div');
            div.className =
              'oxmi-fallback-mark flex h-full w-full items-center justify-center oxmi-brand-gradient text-white font-display font-extrabold';
            div.style.fontSize = `${Math.round(size * 0.44)}px`;
            div.textContent = 'O';
            parent.appendChild(div);
          }
        }}
      />
    </div>
  );

  if (!showWordmark) return emblem;

  return (
    <div
      className={
        axis === 'horizontal'
          ? 'inline-flex items-center gap-2.5'
          : 'inline-flex flex-col items-center gap-3'
      }
    >
      {emblem}
      <span
        className={`oxmi-accent-text font-display font-extrabold tracking-wide whitespace-nowrap ${
          axis === 'horizontal' ? 'text-lg' : 'text-2xl'
        }`}
      >
        {APP_CONSTANTS.appName}
      </span>
    </div>
  );
}

const AVATAR_GRADIENTS = [
  'from-[#7C3AED] to-[#2563EB]',
  'from-[#6D28D9] to-[#0EA5E9]',
  'from-[#4F46E5] to-[#EC4899]',
  'from-[#2563EB] to-[#06B6D4]',
  'from-[#9333EA] to-[#3B82F6]',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'O';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function colorIndex(name: string): number {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return sum % AVATAR_GRADIENTS.length;
}

export function OxmiAvatar({
  name,
  imageUrl,
  size = 44,
  showStatus = false,
  isOnline = false,
  showGradientRing = false,
}: {
  name: string;
  imageUrl?: string;
  size?: number;
  showStatus?: boolean;
  isOnline?: boolean;
  showGradientRing?: boolean;
}) {
  const initials = getInitials(name);
  const grad = AVATAR_GRADIENTS[colorIndex(name)];
  const dotSize = Math.max(10, Math.round(size * 0.24));

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <div
        className={`h-full w-full rounded-full ${
          showGradientRing ? 'p-[2px] oxmi-brand-gradient' : ''
        }`}
      >
        <div
          className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-br ${grad} font-display font-bold text-white select-none`}
          style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            initials
          )}
        </div>
      </div>
      {showStatus && (
        <span
          aria-label={isOnline ? 'Online' : 'Offline'}
          className={`absolute bottom-0 right-0 rounded-full border-2 border-white dark:border-[#070A14] ${
            isOnline ? 'bg-[#22C55E]' : 'bg-[#64748B]'
          }`}
          style={{ width: dotSize, height: dotSize }}
        />
      )}
    </div>
  );
}

export function TypingIndicator({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#60A5FA]">
      {!compact && <span>typing</span>}
      <span className="inline-flex items-center gap-0.5">
        <span className="oxmi-typing-dot h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
        <span className="oxmi-typing-dot h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
        <span className="oxmi-typing-dot h-1.5 w-1.5 rounded-full bg-[#60A5FA]" />
      </span>
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#60A5FA] dark:bg-[#151D30]">
        {icon}
      </div>
      <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-xs text-sm text-slate-600 dark:text-[#94A3B8]">{subtitle}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center rounded-xl oxmi-brand-gradient px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#7C3AED]/25 transition hover:opacity-95 active:scale-[0.98]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
