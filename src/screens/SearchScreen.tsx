import React, { useState } from 'react';
import { ArrowLeft, ChevronRight, Search, UserSearch, X } from 'lucide-react';
import { useOxmi } from '../context/OxmiContext';
import { EmptyState, OxmiAvatar } from '../components/Common';

export function SearchScreen({
  onBack,
  onOpenProfile,
  onOpenHiddenProfile,
}: {
  onBack: () => void;
  onOpenProfile: (uid: string) => void;
  onOpenHiddenProfile: (uid: string) => void;
}) {
  const { db, searchUsers, matchingHiddenUserIds } = useOxmi();
  const [query, setQuery] = useState('');

  const handleChange = (val: string) => {
    const trimmed = val.trim();
    if (trimmed.length >= 4) {
      const matched = matchingHiddenUserIds(trimmed);
      if (matched.length > 0) {
        setQuery('');
        onOpenHiddenProfile(matched[0]);
        return;
      }
    }
    setQuery(val);
  };

  const results = searchUsers(query);

  return (
    <div className="flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="flex items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5 dark:border-[#24304A] dark:bg-[#0B0F1B]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Search @username or name..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-4 pb-24">
        {results.length === 0 ? (
          <EmptyState
            icon={<UserSearch className="h-6 w-6" />}
            title={query ? 'No matching users' : 'No users yet'}
            subtitle={
              query
                ? 'Try another name or username.'
                : 'Invite your friends to create an OXMI CHAT account.'
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
            {results.map((user, idx) => {
              const online = db.presence[user.uid]?.isOnline ?? false;
              return (
                <button
                  key={user.uid}
                  type="button"
                  onClick={() => onOpenProfile(user.uid)}
                  className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${
                    idx > 0 ? 'border-t border-slate-100 dark:border-[#24304A]' : ''
                  }`}
                >
                  <OxmiAvatar
                    name={user.fullName}
                    imageUrl={user.photoUrl}
                    size={48}
                    showStatus
                    isOnline={online}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900 dark:text-[#F8FAFC]">
                      {user.fullName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                      @{user.username} ·{' '}
                      <span className={online ? 'text-[#22C55E]' : 'text-slate-400 dark:text-[#64748B]'}>
                        {online ? 'Online' : 'Offline'}
                      </span>
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400 dark:text-[#64748B]" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
