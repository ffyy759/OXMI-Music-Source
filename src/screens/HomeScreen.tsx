import React, { useState } from 'react';
import { Bell, Lock, MessageSquare, Music2, Search } from 'lucide-react';
import { useOxmi } from '../context/OxmiContext';
import type { ChatConversation } from '../types/models';
import { DateFormatter } from '../utils/helpers';
import { EmptyState, OxmiAvatar, OxmiBrandLogo, TypingIndicator } from '../components/Common';
import { PasswordModal } from '../components/SecurityModal';

export function HomeScreen({
  onOpenChat,
  onOpenProfile,
  onOpenSearch,
  onOpenNotifications,
  onGoChats,
  onGoMusic,
}: {
  onOpenChat: (chatId: string, peerUid: string, unlocked?: boolean) => void;
  onOpenProfile: (uid: string) => void;
  onOpenSearch: () => void;
  onOpenNotifications: () => void;
  onGoChats: () => void;
  onGoMusic: () => void;
}) {
  const {
    db,
    currentUid,
    suggestedUsers,
    visibleConversations,
    unreadNotifsCount,
    isChatLocked,
    verifyChatLockPassword,
    typingPeers,
  } = useOxmi();

  const [unlockTarget, setUnlockTarget] = useState<{ chatId: string; peerUid: string; peerName: string } | null>(null);

  const handleChatClick = (chat: ChatConversation) => {
    const peerUid = chat.participants.find((id) => id !== currentUid) ?? '';
    const peer = chat.participantMeta[peerUid] ?? { fullName: 'OXMI User' };
    if (isChatLocked(chat.chatId)) {
      setUnlockTarget({ chatId: chat.chatId, peerUid, peerName: peer.fullName });
    } else {
      onOpenChat(chat.chatId, peerUid, true);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      {/* Compact top app bar on mobile / clean header on desktop */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A]/80 dark:bg-[#070A14]/85 md:px-6">
        <div className="md:hidden">
          <OxmiBrandLogo size={30} showWordmark axis="horizontal" />
        </div>
        <h1 className="hidden font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC] md:block">
          Home
        </h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onGoMusic}
            title="OXMI Music"
            aria-label="Open OXMI Music"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <Music2 className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            title="Notifications"
            aria-label="Open Notifications"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <Bell className="h-5 w-5" />
            {unreadNotifsCount > 0 && (
              <span className="tabular-nums absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[10px] font-bold text-white">
                {unreadNotifsCount > 99 ? '99+' : unreadNotifsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenSearch}
            title="Search users"
            aria-label="Search users"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <Search className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-5 pb-28 md:px-6 md:pb-10">
        {/* Search shortcut bar */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm text-slate-500 transition hover:border-[#7C3AED]/50 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#64748B]"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span>Search @username or name...</span>
        </button>

        {/* Suggested Friends strip */}
        <section>
          <h2 className="mb-3 px-0.5 font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
            Suggested Friends
          </h2>
          {suggestedUsers.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#94A3B8]">
              Invite friends to OXMI CHAT to see them here.
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2">
              {suggestedUsers.map((user) => {
                const online = db.presence[user.uid]?.isOnline ?? false;
                return (
                  <button
                    key={user.uid}
                    type="button"
                    onClick={() => onOpenProfile(user.uid)}
                    className="flex w-32 shrink-0 flex-col items-center rounded-2xl border border-slate-200 bg-white px-3 py-4 text-center transition hover:border-[#7C3AED]/50 dark:border-[#24304A] dark:bg-[#151D30]"
                  >
                    <OxmiAvatar
                      name={user.fullName}
                      imageUrl={user.photoUrl}
                      size={56}
                      showStatus
                      isOnline={online}
                      showGradientRing={online}
                    />
                    <span className="mt-2.5 w-full truncate text-[13px] font-semibold text-slate-900 dark:text-[#F8FAFC]">
                      {user.fullName}
                    </span>
                    <span className="w-full truncate text-[11px] text-slate-500 dark:text-[#64748B]">
                      @{user.username}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Conversations */}
        <section>
          <div className="mb-2.5 flex items-center justify-between px-0.5">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
              Recent Conversations
            </h2>
            <button
              type="button"
              onClick={onGoChats}
              className="text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
            >
              See all
            </button>
          </div>

          {visibleConversations.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
              <EmptyState
                icon={<MessageSquare className="h-6 w-6" />}
                title="No conversations yet"
                subtitle="Search for a friend and tap Message to start chatting instantly."
                actionLabel="Find Friends"
                onAction={onOpenSearch}
              />
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
              {visibleConversations.slice(0, 6).map((chat, idx) => {
                const peerUid = chat.participants.find((id) => id !== currentUid) ?? '';
                const peer = chat.participantMeta[peerUid] ?? {
                  uid: peerUid,
                  fullName: 'OXMI User',
                  username: 'user',
                  photoUrl: '',
                };
                const locked = isChatLocked(chat.chatId);
                const online = db.presence[peerUid]?.isOnline ?? false;
                const unread = chat.unreadCounts[currentUid ?? ''] ?? 0;
                const typing = !locked && Boolean(typingPeers[`${chat.chatId}:${peerUid}`]);

                return (
                  <button
                    key={chat.chatId}
                    type="button"
                    onClick={() => handleChatClick(chat)}
                    className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${
                      idx > 0 ? 'border-t border-slate-100 dark:border-[#24304A]' : ''
                    }`}
                  >
                    <OxmiAvatar
                      name={peer.fullName}
                      imageUrl={peer.photoUrl}
                      size={48}
                      showStatus
                      isOnline={online}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[15px] font-semibold text-slate-900 dark:text-[#F8FAFC]">
                          {peer.fullName}
                        </span>
                        {locked && <Lock className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />}
                      </div>
                      <div className="mt-0.5 truncate text-[13px]">
                        {locked ? (
                          <span className="italic text-[#60A5FA]">Locked chat · tap to unlock</span>
                        ) : typing ? (
                          <TypingIndicator compact />
                        ) : (
                          <span
                            className={
                              unread > 0
                                ? 'font-semibold text-slate-900 dark:text-[#F8FAFC]'
                                : 'text-slate-500 dark:text-[#94A3B8]'
                            }
                          >
                            {chat.lastMessage || 'Tap to say hello'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span
                        className={`tabular-nums text-[11px] ${
                          unread > 0 ? 'font-semibold text-[#60A5FA]' : 'text-slate-400 dark:text-[#64748B]'
                        }`}
                      >
                        {DateFormatter.formatChatListTime(chat.lastMessageAt)}
                      </span>
                      {unread > 0 && (
                        <span className="tabular-nums rounded-full oxmi-brand-gradient px-2 py-0.5 text-[10px] font-bold text-white">
                          {unread > 99 ? '99+' : unread}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <PasswordModal
        open={Boolean(unlockTarget)}
        mode="verify"
        title={unlockTarget ? `Unlock ${unlockTarget.peerName}` : 'Unlock Chat'}
        subtitle="Enter your chat lock password to open this conversation."
        confirmLabel="Unlock"
        verifyFn={(pw) => (unlockTarget ? verifyChatLockPassword(unlockTarget.chatId, pw) : false)}
        onClose={() => setUnlockTarget(null)}
        onConfirm={() => {
          if (unlockTarget) {
            onOpenChat(unlockTarget.chatId, unlockTarget.peerUid, true);
            setUnlockTarget(null);
          }
        }}
      />
    </div>
  );
}
