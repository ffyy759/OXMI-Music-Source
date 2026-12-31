import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  Ban,
  Check,
  CheckCheck,
  Clock,
  Copy,
  Edit3,
  EyeOff,
  Lock,
  LockOpen,
  MessageSquare,
  MoreVertical,
  Pin,
  Reply,
  Search,
  Send,
  Smile,
  SquarePen,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useOxmi } from '../context/OxmiContext';
import {
  APP_CONSTANTS,
  type ChatConversation,
  type ChatMessage,
  DISAPPEARING_MODES,
  type DisappearingMode,
} from '../types/models';
import { DateFormatter, extractPeerUidFromChatId } from '../utils/helpers';
import { EmptyState, OxmiAvatar, TypingIndicator } from '../components/Common';
import { PasswordModal } from '../components/SecurityModal';

const COMPOSER_EMOJIS = ['😀', '😂', '😍', '🥰', '😎', '🔥', '❤️', '🙏', '👍', '🎉', '😮', '😢', '💯', '✨'];

function renderTextWithMentions(text: string, isMine: boolean) {
  const parts = text.split(/(@[a-zA-Z0-9._]+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('@') && part.length > 1) {
      return (
        <span
          key={i}
          className={`font-semibold ${
            isMine ? 'text-white underline decoration-white/60' : 'text-[#2563EB] dark:text-[#60A5FA]'
          }`}
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function ChatsScreen({
  activeChat,
  onSelectChat,
  onCloseChat,
  onOpenSearch,
  onOpenProfile,
  onOpenHiddenProfile,
}: {
  activeChat: { chatId: string; peerUid: string; unlocked: boolean } | null;
  onSelectChat: (chatId: string, peerUid: string, unlocked?: boolean) => void;
  onCloseChat: () => void;
  onOpenSearch: () => void;
  onOpenProfile: (uid: string) => void;
  onOpenHiddenProfile: (uid: string) => void;
}) {
  const {
    db,
    currentUid,
    visibleConversations,
    isChatLocked,
    isBlockedByMe,
    verifyChatLockPassword,
    matchingHiddenUserIds,
    lockChat,
    unlockChat,
    hideProfile,
    blockUser,
    unblockUser,
    clearChatForMe,
    typingPeers,
    showToast,
  } = useOxmi();

  const [query, setQuery] = useState('');
  const [menuChat, setMenuChat] = useState<ChatConversation | null>(null);
  const [pwModal, setPwModal] = useState<
    | null
    | { type: 'unlock_open'; chatId: string; peerUid: string; peerName: string }
    | { type: 'lock_set'; chatId: string; peerName: string }
    | { type: 'lock_remove'; chatId: string; peerName: string }
    | { type: 'hide_set'; peerUid: string; peerName: string }
  >(null);

  const handleQueryChange = (val: string) => {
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleConversations.filter((c) => {
      if (!q) return true;
      const peerUid =
        c.participants.find((id) => id !== currentUid) ||
        extractPeerUidFromChatId(c.chatId, currentUid ?? '') ||
        '';
      const peer = c.participantMeta[peerUid];
      const locked = isChatLocked(c.chatId);
      return (
        peer?.fullName.toLowerCase().includes(q) ||
        peer?.username.toLowerCase().includes(q) ||
        (!locked && c.lastMessage.toLowerCase().includes(q))
      );
    });
  }, [visibleConversations, query, currentUid, isChatLocked]);

  const handleRowClick = (chat: ChatConversation) => {
    const peerUid =
      chat.participants.find((id) => id !== currentUid) ||
      extractPeerUidFromChatId(chat.chatId, currentUid ?? '') ||
      '';
    const peerName = chat.participantMeta[peerUid]?.fullName ?? 'OXMI User';
    if (isChatLocked(chat.chatId)) {
      setPwModal({ type: 'unlock_open', chatId: chat.chatId, peerUid, peerName });
    } else {
      onSelectChat(chat.chatId, peerUid, true);
    }
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left pane: conversations list */}
      <div
        className={`flex h-full w-full flex-col border-r border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#0B0F1B] md:w-80 lg:w-96 ${
          activeChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-[#24304A]">
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            Chats
          </h1>
          <button
            type="button"
            onClick={onOpenSearch}
            title="New chat"
            aria-label="Start new chat"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <SquarePen className="h-5 w-5" />
          </button>
        </header>

        <div className="p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pb-24 md:pb-4">
          {filtered.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-6 w-6" />}
              title={query ? 'No matching chats' : 'Start a conversation'}
              subtitle={
                query
                  ? 'Try searching a friend’s name or @username.'
                  : 'Find a friend and send your first real-time message.'
              }
              actionLabel={query ? undefined : 'Search Users'}
              onAction={query ? undefined : onOpenSearch}
            />
          ) : (
            filtered.map((chat) => {
              const peerUid =
                chat.participants.find((id) => id !== currentUid) ||
                extractPeerUidFromChatId(chat.chatId, currentUid ?? '') ||
                '';
              const peer = chat.participantMeta[peerUid] ?? {
                uid: peerUid,
                fullName: 'OXMI User',
                username: 'user',
                photoUrl: '',
              };
              const locked = isChatLocked(chat.chatId);
              const blocked = isBlockedByMe(peerUid);
              const online = !blocked && (db.presence[peerUid]?.isOnline ?? false);
              const unread = blocked ? 0 : chat.unreadCounts[currentUid ?? ''] ?? 0;
              const typing = !blocked && !locked && Boolean(typingPeers[`${chat.chatId}:${peerUid}`]);
              const isActive = activeChat?.chatId === chat.chatId;
              const isMine = chat.lastMessageSenderId === currentUid;

              return (
                <div
                  key={chat.chatId}
                  className={`group flex items-center gap-3 border-b border-slate-100 px-3.5 py-3 transition dark:border-[#24304A]/60 ${
                    isActive
                      ? 'bg-[#7C3AED]/10 dark:bg-[#151D30]'
                      : 'hover:bg-slate-50 dark:hover:bg-[#151D30]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleRowClick(chat)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <OxmiAvatar
                      name={peer.fullName}
                      imageUrl={peer.photoUrl}
                      size={48}
                      showStatus={!blocked}
                      isOnline={online}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate text-[14.5px] font-semibold text-slate-900 dark:text-[#F8FAFC]">
                            {peer.fullName}
                          </span>
                          {locked && <Lock className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />}
                          {blocked && (
                            <span className="shrink-0 text-[11px] font-semibold text-[#EF4444]">
                              · Blocked
                            </span>
                          )}
                        </div>
                        <span
                          className={`tabular-nums shrink-0 text-[11px] ${
                            unread > 0 ? 'font-semibold text-[#60A5FA]' : 'text-slate-400 dark:text-[#64748B]'
                          }`}
                        >
                          {DateFormatter.formatChatListTime(chat.lastMessageAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1 truncate text-[13px]">
                          {blocked ? (
                            <span className="italic text-[#EF4444]">Blocked · tap menu to manage</span>
                          ) : locked ? (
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
                              {chat.lastMessage
                                ? isMine
                                  ? `You: ${chat.lastMessage}`
                                  : chat.lastMessage
                                : 'New conversation'}
                            </span>
                          )}
                        </div>
                        {unread > 0 && (
                          <span className="tabular-nums shrink-0 rounded-full oxmi-brand-gradient px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuChat(chat)}
                    aria-label={`Options for ${peer.fullName}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-[#1B253D] dark:hover:text-white"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right pane: active chat room */}
      <div className={`min-w-0 flex-1 ${activeChat ? 'flex' : 'hidden md:flex'}`}>
        {activeChat ? (
          <ChatRoom
            key={activeChat.chatId}
            chatId={activeChat.chatId}
            peerUid={activeChat.peerUid}
            initiallyUnlocked={activeChat.unlocked}
            onBack={onCloseChat}
            onOpenProfile={onOpenProfile}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#F8FAFC] dark:bg-[#070A14]">
            <EmptyState
              icon={<MessageSquare className="h-7 w-7" />}
              title="Select a conversation"
              subtitle="Choose a chat from the left or search for a friend to start messaging."
              actionLabel="Find Friends"
              onAction={onOpenSearch}
            />
          </div>
        )}
      </div>

      {/* Chat Options Sheet */}
      {menuChat && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setMenuChat(null)}
        >
          <div
            className="w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const peerUid = menuChat.participants.find((id) => id !== currentUid) ?? '';
              const peerName = menuChat.participantMeta[peerUid]?.fullName ?? 'User';
              const locked = isChatLocked(menuChat.chatId);
              const blocked = isBlockedByMe(peerUid);
              return (
                <div className="space-y-1">
                  <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-slate-300 dark:bg-[#24304A] sm:hidden" />
                  <h3 className="px-3 py-2 font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
                    {peerName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuChat(null);
                      setPwModal(
                        locked
                          ? { type: 'lock_remove', chatId: menuChat.chatId, peerName }
                          : { type: 'lock_set', chatId: menuChat.chatId, peerName }
                      );
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                  >
                    {locked ? (
                      <LockOpen className="h-4 w-4 text-[#60A5FA]" />
                    ) : (
                      <Lock className="h-4 w-4 text-[#60A5FA]" />
                    )}
                    <span>{locked ? 'Unlock / Remove Lock' : 'Lock Chat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuChat(null);
                      setPwModal({ type: 'hide_set', peerUid, peerName });
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                  >
                    <EyeOff className="h-4 w-4 text-[#7C3AED]" />
                    <span>Hide Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = menuChat.chatId;
                      setMenuChat(null);
                      void clearChatForMe(targetId)
                        .then(() => showToast('Chat cleared for you', 'success'))
                        .catch((err) =>
                          showToast(err instanceof Error ? err.message : 'Unable to clear chat', 'error')
                        );
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                  >
                    <Trash2 className="h-4 w-4 text-[#F59E0B]" />
                    <span>Clear Chat for Me</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuChat(null);
                      if (blocked) {
                        void unblockUser(peerUid)
                          .then(() => showToast(`${peerName} has been unblocked`, 'success'))
                          .catch((err) =>
                            showToast(err instanceof Error ? err.message : 'Unable to unblock user', 'error')
                          );
                      } else {
                        void blockUser(peerUid)
                          .then(() => showToast(`${peerName} has been blocked`, 'info'))
                          .catch((err) =>
                            showToast(err instanceof Error ? err.message : 'Unable to block user', 'error')
                          );
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-slate-100 dark:hover:bg-[#1B253D] ${
                      blocked ? 'text-[#60A5FA]' : 'text-[#EF4444]'
                    }`}
                  >
                    {blocked ? <LockOpen className="h-4 w-4" /> : <Ban className="h-4 w-4" />}
                    <span>{blocked ? 'Unblock User' : 'Block User'}</span>
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Password Modals */}
      <PasswordModal
        open={pwModal?.type === 'unlock_open'}
        mode="verify"
        title={pwModal ? `Unlock ${pwModal.peerName}` : 'Unlock Chat'}
        subtitle="Enter your chat lock password to open this conversation."
        confirmLabel="Unlock"
        verifyFn={(pw) => (pwModal?.type === 'unlock_open' ? verifyChatLockPassword(pwModal.chatId, pw) : false)}
        onClose={() => setPwModal(null)}
        onConfirm={() => {
          if (pwModal?.type === 'unlock_open') {
            onSelectChat(pwModal.chatId, pwModal.peerUid, true);
          }
          setPwModal(null);
        }}
      />
      <PasswordModal
        open={pwModal?.type === 'lock_set'}
        mode="set"
        title="Lock Chat"
        subtitle="Set a password required to open this chat and hide message previews."
        confirmLabel="Lock Chat"
        onClose={() => setPwModal(null)}
        onConfirm={(pw) => {
          if (pwModal?.type === 'lock_set') {
            const targetChatId = pwModal.chatId;
            void lockChat(targetChatId, pw)
              .then(() => showToast('Chat locked successfully', 'success'))
              .catch((err) =>
                showToast(err instanceof Error ? err.message : 'Unable to lock chat', 'error')
              );
          }
          setPwModal(null);
        }}
      />
      <PasswordModal
        open={pwModal?.type === 'lock_remove'}
        mode="verify"
        title="Remove Chat Lock"
        subtitle="Enter your current lock password to unlock this chat."
        confirmLabel="Remove Lock"
        verifyFn={(pw) => (pwModal?.type === 'lock_remove' ? verifyChatLockPassword(pwModal.chatId, pw) : false)}
        onClose={() => setPwModal(null)}
        onConfirm={() => {
          if (pwModal?.type === 'lock_remove') {
            const targetChatId = pwModal.chatId;
            void unlockChat(targetChatId)
              .then(() => showToast('Chat lock removed', 'success'))
              .catch((err) =>
                showToast(err instanceof Error ? err.message : 'Unable to remove lock', 'error')
              );
          }
          setPwModal(null);
        }}
      />
      <PasswordModal
        open={pwModal?.type === 'hide_set'}
        mode="set"
        title={pwModal ? `Hide ${pwModal.peerName}` : 'Hide Profile'}
        subtitle="Set a secret password to hide this profile everywhere. Type it in Search to open the profile directly."
        confirmLabel="Hide"
        onClose={() => setPwModal(null)}
        onConfirm={(pw) => {
          if (pwModal?.type === 'hide_set') {
            if (matchingHiddenUserIds(pw).length > 0) {
              showToast('This password is already used for another hidden profile.', 'error');
            } else {
              const targetUid = pwModal.peerUid;
              void hideProfile(targetUid, pw)
                .then(() => {
                  showToast('Profile hidden everywhere.', 'success');
                  if (activeChat?.peerUid === targetUid) onCloseChat();
                })
                .catch((err) =>
                  showToast(err instanceof Error ? err.message : 'Unable to hide profile', 'error')
                );
            }
          }
          setPwModal(null);
        }}
      />
    </div>
  );
}

function SwipeableMessageRow({
  msg,
  isMine,
  peerUid,
  highlighted,
  spinning,
  onReply,
  onOpenMenu,
  onJumpTo,
  onToggleReaction,
  currentUid,
}: {
  msg: ChatMessage;
  isMine: boolean;
  peerUid: string;
  highlighted: boolean;
  spinning: boolean;
  onReply: (m: ChatMessage) => void;
  onOpenMenu: (m: ChatMessage) => void;
  onJumpTo: (id: string) => void;
  onToggleReaction: (id: string, emoji: string) => void;
  currentUid: string | null;
}) {
  const [dragX, setDragX] = useState(0);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const triggeredRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (msg.isUnsent) return;
    const t = e.touches[0];
    startRef.current = { x: t.clientX, y: t.clientY };
    triggeredRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!startRef.current || msg.isUnsent) return;
    const t = e.touches[0];
    const dx = t.clientX - startRef.current.x;
    const dy = Math.abs(t.clientY - startRef.current.y);
    if (dy > 24 && Math.abs(dx) < 20) {
      startRef.current = null;
      setDragX(0);
      return;
    }
    if (dx > 8) {
      const clamped = Math.min(72, dx);
      setDragX(clamped);
      if (clamped >= 56 && !triggeredRef.current) {
        triggeredRef.current = true;
        if (navigator.vibrate) navigator.vibrate(12);
      }
    }
  };

  const handleTouchEnd = () => {
    if (triggeredRef.current && !msg.isUnsent) {
      onReply(msg);
    }
    startRef.current = null;
    triggeredRef.current = false;
    setDragX(0);
  };

  const grouped = Object.entries(msg.reactions).reduce<Record<string, string[]>>(
    (acc, [uid, emoji]) => {
      if (!emoji) return acc;
      acc[emoji] = acc[emoji] ? [...acc[emoji], uid] : [uid];
      return acc;
    },
    {}
  );

  const isSeen = isMine && msg.readBy.includes(peerUid);

  return (
    <div
      id={`msg-${msg.id}`}
      className={`group/msg relative flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* Swipe reply arrow indicator */}
      {dragX > 6 && (
        <div
          className={`pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 transition-opacity ${
            dragX >= 56 ? 'text-[#7C3AED] dark:text-[#A78BFA]' : 'text-[#60A5FA]'
          }`}
          style={{
            opacity: Math.min(1, dragX / 48),
            transform: `translateY(-50%) scale(${0.75 + Math.min(0.35, dragX / 150)}) rotate(${Math.min(360, (dragX / 56) * 360)}deg)`,
          }}
        >
          <Reply className="h-5 w-5" />
        </div>
      )}

      <div
        className={`flex max-w-full items-center gap-1.5 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}
        style={{
          transform: dragX > 0 ? `translateX(${dragX}px)` : undefined,
          transition: dragX === 0 ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
        }}
      >
        <div
          onClick={() => !msg.isUnsent && onOpenMenu(msg)}
          style={{
            transform:
              dragX > 0
                ? `rotate(${Math.min(360, (dragX / 56) * 360).toFixed(1)}deg) scale(${(1 + Math.min(0.06, dragX / 950)).toFixed(3)})`
                : undefined,
            transformOrigin: 'center center',
            transition: dragX === 0 ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)' : undefined,
          }}
          className={`max-w-[82vw] cursor-pointer rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed transition-shadow sm:max-w-md ${
            spinning ? 'oxmi-reply-spin ring-2 ring-[#7C3AED]/70 shadow-lg shadow-[#7C3AED]/25' : ''
          } ${
            highlighted ? 'ring-2 ring-[#60A5FA]' : ''
          } ${
            msg.isUnsent
              ? 'border border-dashed border-slate-300 bg-transparent italic text-slate-400 dark:border-[#24304A] dark:text-[#64748B]'
              : isMine
                ? 'oxmi-sent-bubble rounded-br-md text-white shadow-sm'
                : 'rounded-bl-md border border-slate-200 bg-white text-slate-900 dark:border-[#24304A] dark:bg-[#1B2438] dark:text-[#F8FAFC]'
          }`}
        >
          {msg.replyToMessageId && !msg.isUnsent && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onJumpTo(msg.replyToMessageId!);
              }}
              className={`mb-2 block w-full rounded-lg border-l-2 px-2.5 py-1.5 text-left text-xs ${
                isMine
                  ? 'border-white/70 bg-white/15 text-white/95'
                  : 'border-[#7C3AED] bg-slate-100 text-slate-700 dark:border-[#60A5FA] dark:bg-[#111827] dark:text-[#CBD5E1]'
              }`}
            >
              <span className="font-semibold">{msg.replyToSenderName ?? 'Reply'}</span>
              <p className="truncate opacity-85">{msg.replyToText}</p>
            </button>
          )}

          <p className="whitespace-pre-wrap break-words">
            {msg.isUnsent ? msg.text : renderTextWithMentions(msg.text, isMine)}
          </p>

          <div
            className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
              isMine && !msg.isUnsent
                ? 'text-white/75'
                : 'text-slate-400 dark:text-[#64748B]'
            }`}
          >
            {msg.isEdited && !msg.isUnsent && <span>Edited</span>}
            {msg.disappearingMode === 'after_view' && !msg.isUnsent && (
              <span>After viewing</span>
            )}
            <span className="tabular-nums">
              {DateFormatter.formatMessageTime(msg.createdAt)}
            </span>
            {isMine && !msg.isUnsent && (
              <span title={isSeen ? 'Seen' : 'Sent'} className="inline-flex items-center">
                {isSeen ? (
                  <CheckCheck className="h-3.5 w-3.5 text-[#BAE6FD]" />
                ) : (
                  <Check className="h-3 w-3 opacity-80" />
                )}
              </span>
            )}
          </div>
        </div>

        {/* Desktop hover Reply / Tag button (mobile uses swipe-right & tap menu) */}
        {!msg.isUnsent && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReply(msg);
            }}
            title="Reply / Tag message"
            aria-label="Reply to message"
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 opacity-0 transition hover:bg-slate-200/80 hover:text-[#7C3AED] hover:opacity-100 md:flex md:group-hover/msg:opacity-100 dark:hover:bg-[#1B253D] dark:hover:text-[#60A5FA]"
          >
            <Reply className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {Object.keys(grouped).length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1 px-1">
          {Object.entries(grouped).map(([emoji, uids]) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onToggleReaction(msg.id, emoji)}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${
                currentUid && uids.includes(currentUid)
                  ? 'border-[#7C3AED]/60 bg-[#7C3AED]/15 text-slate-900 dark:text-white'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#CBD5E1]'
              }`}
            >
              <span>{emoji}</span>
              {uids.length > 1 && <span className="tabular-nums">{uids.length}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function ChatRoom({
  chatId,
  peerUid,
  initiallyUnlocked,
  onBack,
  onOpenProfile,
}: {
  chatId: string;
  peerUid: string;
  initiallyUnlocked: boolean;
  onBack: () => void;
  onOpenProfile: (uid: string) => void;
}) {
  const {
    db,
    currentUid,
    getUser,
    getMessages,
    loadOlderMessages,
    hasMoreMessages,
    isLoadingOlderMessages,
    sendMessage,
    editMessage,
    unsendMessage,
    deleteMessageForMe,
    toggleReaction,
    pinMessage,
    unpinMessage,
    setDisappearingMode,
    markChatRead,
    clearChatForMe,
    flushAfterViewMessages,
    isChatLocked,
    isBlockedByMe,
    verifyChatLockPassword,
    typingPeers,
    watchChat,
    setLocalTyping,
    showToast,
  } = useOxmi();

  const peer = getUser(peerUid);
  const chat = db.chats[chatId];
  const messages = getMessages(chatId);
  const canLoadOlder = hasMoreMessages(chatId);
  const loadingOlder = isLoadingOlderMessages(chatId);
  const locked = isChatLocked(chatId);
  const blocked = isBlockedByMe(peerUid);
  const online = !blocked && (db.presence[peerUid]?.isOnline ?? false);
  const peerTyping = !blocked && Boolean(typingPeers[`${chatId}:${peerUid}`]);
  const unreadForMe = chat?.unreadCounts[currentUid ?? ''] ?? 0;

  const [unlocked, setUnlocked] = useState(initiallyUnlocked || !locked);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [activeMsgMenu, setActiveMsgMenu] = useState<ChatMessage | null>(null);
  const [timerMenuOpen, setTimerMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [spinningMsgId, setSpinningMsgId] = useState<string | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const [sending, setSending] = useState(false);
  const viewedAfterViewRef = useRef<Set<string>>(new Set());
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastBottomMsgIdRef = useRef<string | null>(null);
  const isPrependingOlderRef = useRef(false);

  useEffect(() => {
    if (!unlocked) return;
    watchChat(chatId);
    lastBottomMsgIdRef.current = null;
    return () => {
      setLocalTyping(chatId, false);
      watchChat(null);
    };
  }, [chatId, unlocked, watchChat, setLocalTyping]);

  useEffect(() => {
    if (unlocked) {
      void markChatRead(chatId).catch(() => {});
      const safePeerUid = peerUid || extractPeerUidFromChatId(chatId, currentUid ?? '');
      messages.forEach((m) => {
        if (m.disappearingMode !== 'after_view') return;
        if (m.senderId !== currentUid) {
          viewedAfterViewRef.current.add(m.id);
        } else if (safePeerUid && m.readBy.includes(safePeerUid)) {
          viewedAfterViewRef.current.add(m.id);
        }
      });
    }
  }, [chatId, unlocked, messages, unreadForMe, currentUid, peerUid, markChatRead]);

  useEffect(() => {
    const flushNow = () => {
      const ids = viewedAfterViewRef.current;
      if (ids.size === 0) return;
      const toFlush = Array.from(ids);
      ids.clear();
      void flushAfterViewMessages(chatId, toFlush).catch(() => {});
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') flushNow();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
      flushNow();
    };
  }, [chatId, flushAfterViewMessages]);

  // Only auto-scroll to bottom when the latest (bottom) message changes or typing starts,
  // NOT when older messages are prepended at the top!
  useEffect(() => {
    const latestId = messages.length > 0 ? messages[messages.length - 1].id : null;
    const isInitialLoad = lastBottomMsgIdRef.current === null && latestId !== null;
    const isNewLatest = latestId !== null && latestId !== lastBottomMsgIdRef.current;
    lastBottomMsgIdRef.current = latestId;

    if (isPrependingOlderRef.current) return;
    if (isInitialLoad || ((isNewLatest || peerTyping) && !showScrollBottom)) {
      bottomRef.current?.scrollIntoView({ behavior: isInitialLoad ? 'auto' : 'smooth' });
    }
  }, [messages, peerTyping, showScrollBottom]);

  const handleLoadOlder = async () => {
    const el = scrollAreaRef.current;
    if (!el || !canLoadOlder || loadingOlder || searchQuery.trim()) return;
    const prevScrollHeight = el.scrollHeight;
    const prevScrollTop = el.scrollTop;
    isPrependingOlderRef.current = true;
    const loaded = await loadOlderMessages(chatId);
    if (loaded > 0) {
      window.requestAnimationFrame(() => {
        const node = scrollAreaRef.current;
        if (node) {
          node.scrollTop = node.scrollHeight - prevScrollHeight + prevScrollTop;
        }
        isPrependingOlderRef.current = false;
      });
    } else {
      isPrependingOlderRef.current = false;
    }
  };

  const handleScroll = () => {
    const el = scrollAreaRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distFromBottom > 180);

    // Lazily fetch next 20 older messages ONLY when user scrolls near the top
    if (el.scrollTop <= 80 && canLoadOlder && !loadingOlder && !searchQuery.trim()) {
      void handleLoadOlder();
    }
  };

  const startReply = (msg: ChatMessage) => {
    setEditingMsg(null);
    setReplyTo(msg);
    setEmojiOpen(false);
    // Retrigger full 360° spin animation cleanly even when replying to the same message again
    if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
    setSpinningMsgId(null);
    window.requestAnimationFrame(() => {
      setSpinningMsgId(msg.id);
      spinTimerRef.current = window.setTimeout(() => setSpinningMsgId(null), 650);
    });
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const displayedMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter((m) => !m.isUnsent && m.text.toLowerCase().includes(q));
  }, [messages, searchQuery]);

  if (!unlocked) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F8FAFC] p-6 dark:bg-[#070A14]">
        <PasswordModal
          open
          mode="verify"
          title={`Unlock ${peer?.fullName ?? 'Chat'}`}
          subtitle="Enter your chat lock password to view messages."
          confirmLabel="Unlock"
          verifyFn={(pw) => verifyChatLockPassword(chatId, pw)}
          onClose={onBack}
          onConfirm={() => setUnlocked(true)}
        />
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setLocalTyping(chatId, false);
    setEmojiOpen(false);
    if (editingMsg) {
      if (sending) return;
      const target = editingMsg;
      setEditingMsg(null);
      setText('');
      setSending(true);
      void editMessage(chatId, target.id, trimmed)
        .catch((err) => {
          setEditingMsg(target);
          setText(trimmed);
          showToast(err instanceof Error ? err.message : 'Unable to edit message', 'error');
        })
        .finally(() => {
          setSending(false);
        });
    } else {
      const targetReply = replyTo;
      setReplyTo(null);
      setText('');
      setShowScrollBottom(false);
      window.requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      });
      // Non-blocking optimistic send — user can immediately send the next message without waiting!
      const safePeerUid = peerUid || extractPeerUidFromChatId(chatId, currentUid ?? '') || '';
      void sendMessage(chatId, safePeerUid, trimmed, targetReply).catch((err) => {
        showToast(err instanceof Error ? err.message : 'Unable to send message', 'error');
      });
    }
  };

  const jumpToMessage = (id: string) => {
    setSearchOpen(false);
    setSearchQuery('');
    window.setTimeout(() => {
      const el = document.getElementById(`msg-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedId(id);
        window.setTimeout(() => setHighlightedId(null), 1600);
      }
    }, 60);
  };

  const currentMode: DisappearingMode = chat?.disappearingMode ?? '28d';

  return (
    <div className="relative flex h-full w-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
      {/* Chat Header */}
      <header className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2.5 dark:border-[#24304A] dark:bg-[#0B0F1B]">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chats"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30] md:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenProfile(peerUid)}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <OxmiAvatar
              name={peer?.fullName ?? 'OXMI User'}
              imageUrl={peer?.photoUrl}
              size={40}
              showStatus={!blocked}
              isOnline={online}
            />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                {peer?.fullName ?? 'OXMI User'}
              </p>
              <div className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {peerTyping ? (
                  <TypingIndicator />
                ) : blocked ? (
                  'Blocked'
                ) : online ? (
                  'Online'
                ) : (
                  DateFormatter.formatLastSeen(db.presence[peerUid]?.lastSeen)
                )}
              </div>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setSearchQuery('');
            }}
            title="Search in chat"
            aria-label="Search in chat"
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              searchOpen
                ? 'bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#60A5FA]'
                : 'text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]'
            }`}
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setTimerMenuOpen(true)}
            title="Disappearing messages timer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#24304A] dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <Clock className="h-3.5 w-3.5 text-[#60A5FA]" />
            <span>{DISAPPEARING_MODES[currentMode].shortLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              void clearChatForMe(chatId)
                .then(() => showToast('Chat cleared for you', 'success'))
                .catch((err) =>
                  showToast(err instanceof Error ? err.message : 'Unable to clear chat', 'error')
                );
            }}
            title="Clear chat for me"
            aria-label="Clear chat for me"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-[#EF4444] dark:text-[#94A3B8] dark:hover:bg-[#151D30]"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* In-Chat Search Bar */}
      {searchOpen && (
        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-[#24304A] dark:bg-[#111827]">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search messages in this chat..."
            className="flex-1 bg-transparent text-sm text-slate-900 outline-none dark:text-[#F8FAFC]"
          />
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery('');
            }}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-[#1B253D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Pinned Message Banner */}
      {chat?.pinnedMessage && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-100/90 px-4 py-2 dark:border-[#24304A] dark:bg-[#111827]">
          <button
            type="button"
            onClick={() => jumpToMessage(chat.pinnedMessage!.messageId)}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <Pin className="h-3.5 w-3.5 shrink-0 text-[#60A5FA]" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA]">
                Pinned · {chat.pinnedMessage.senderName}
              </p>
              <p className="truncate text-xs text-slate-700 dark:text-[#CBD5E1]">
                {chat.pinnedMessage.text}
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => {
              void unpinMessage(chatId).catch((err) =>
                showToast(err instanceof Error ? err.message : 'Unable to unpin message', 'error')
              );
            }}
            aria-label="Unpin message"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-[#1B253D]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Messages area */}
      <div
        ref={scrollAreaRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4"
      >
        {displayedMessages.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title={searchQuery ? 'No matching messages' : `Say hello to ${peer?.fullName ?? 'your friend'}`}
            subtitle={
              searchQuery
                ? 'Try a different keyword.'
                : `Swipe right or tap reply on any message to tag it. Auto-deletes after ${DISAPPEARING_MODES[currentMode].label.toLowerCase()}.`
            }
          />
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col gap-2">
            {/* Lazy pagination indicator at top */}
            {!searchQuery && (
              <div className="flex min-h-[28px] items-center justify-center py-1">
                {loadingOlder ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#7C3AED]/30 border-t-[#7C3AED]" />
                    Loading older messages…
                  </span>
                ) : canLoadOlder ? (
                  <button
                    type="button"
                    onClick={() => void handleLoadOlder()}
                    className="rounded-full px-3 py-1 text-[11px] font-medium text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 dark:text-[#64748B] dark:hover:bg-[#151D30] dark:hover:text-[#CBD5E1]"
                  >
                    Scroll up for older messages
                  </button>
                ) : (
                  displayedMessages.length >= 20 && (
                    <span className="text-[11px] font-medium text-slate-400/80 dark:text-[#64748B]/80">
                      Beginning of conversation
                    </span>
                  )
                )}
              </div>
            )}
            {displayedMessages.map((msg, idx) => {
              const isMine = msg.senderId === currentUid;
              const prev = idx > 0 ? displayedMessages[idx - 1] : null;
              const showDay = !prev || !DateFormatter.isSameDay(prev.createdAt, msg.createdAt);

              return (
                <React.Fragment key={msg.id}>
                  {showDay && (
                    <div className="my-3 flex justify-center">
                      <span className="text-xs font-medium text-slate-400 dark:text-[#64748B]">
                        {DateFormatter.formatDayHeader(msg.createdAt)}
                      </span>
                    </div>
                  )}
                  <SwipeableMessageRow
                    msg={msg}
                    isMine={isMine}
                    peerUid={peerUid}
                    highlighted={highlightedId === msg.id}
                    spinning={spinningMsgId === msg.id}
                    currentUid={currentUid}
                    onReply={startReply}
                    onOpenMenu={setActiveMsgMenu}
                    onJumpTo={jumpToMessage}
                    onToggleReaction={(id, emoji) => {
                      void toggleReaction(chatId, id, emoji).catch((err) =>
                        showToast(err instanceof Error ? err.message : 'Unable to react', 'error')
                      );
                    }}
                  />
                </React.Fragment>
              );
            })}
            {peerTyping && (
              <div className="mt-1 flex justify-start">
                <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-[#24304A] dark:bg-[#1B2438]">
                  <TypingIndicator compact />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Scroll to bottom button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={() => {
            setShowScrollBottom(false);
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
          }}
          aria-label="Scroll to latest message"
          className="absolute bottom-20 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-lg hover:bg-slate-50 dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
        >
          <ArrowDown className="h-4.5 w-4.5" />
        </button>
      )}

      {/* Reply / Edit indicator */}
      {(replyTo || editingMsg) && (
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-100 px-4 py-2 dark:border-[#24304A] dark:bg-[#111827]">
          <div className="min-w-0 border-l-2 border-[#7C3AED] pl-2.5 dark:border-[#60A5FA]">
            <p className="text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA]">
              {editingMsg
                ? 'Editing message'
                : `Replying to ${replyTo?.senderId === currentUid ? 'yourself' : peer?.fullName ?? 'user'}`}
            </p>
            <p className="truncate text-xs text-slate-600 dark:text-[#94A3B8]">
              {editingMsg ? editingMsg.text : replyTo?.text}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setReplyTo(null);
              setEditingMsg(null);
              setText('');
            }}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 dark:hover:bg-[#1B253D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Quick Emoji Picker strip */}
      {emojiOpen && !blocked && (
        <div className="flex items-center gap-1 overflow-x-auto border-t border-slate-200 bg-white px-3 py-2 dark:border-[#24304A] dark:bg-[#111827]">
          {COMPOSER_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => {
                setText((prev) => `${prev}${em}`);
                inputRef.current?.focus();
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl hover:bg-slate-100 dark:hover:bg-[#1B253D]"
            >
              {em}
            </button>
          ))}
          {peer?.username && (
            <button
              type="button"
              onClick={() => {
                setText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}@${peer.username} `);
                setEmojiOpen(false);
                inputRef.current?.focus();
              }}
              className="ml-1 shrink-0 rounded-xl border border-[#7C3AED]/40 bg-[#7C3AED]/10 px-2.5 py-1.5 text-xs font-semibold text-[#7C3AED] dark:text-[#60A5FA]"
            >
              @{peer.username}
            </button>
          )}
        </div>
      )}

      {/* Composer */}
      {blocked ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 text-center text-sm text-slate-500 dark:border-[#24304A] dark:bg-[#0B0F1B] dark:text-[#94A3B8]">
          You blocked this user. Unblock them from their profile to send messages.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5 pb-safe dark:border-[#24304A] dark:bg-[#0B0F1B]"
        >
          <button
            type="button"
            onClick={() => setEmojiOpen((v) => !v)}
            aria-label="Emoji and mention"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
              emojiOpen
                ? 'bg-[#7C3AED]/15 text-[#7C3AED] dark:text-[#60A5FA]'
                : 'text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#151D30]'
            }`}
          >
            <Smile className="h-5 w-5" />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => {
              const val = e.target.value;
              setText(val);
              setLocalTyping(chatId, val.trim().length > 0);
            }}
            maxLength={APP_CONSTANTS.maxMessageLength}
            placeholder={editingMsg ? 'Update message...' : 'Message...'}
            className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC]"
          />
          <button
            type="submit"
            disabled={!text.trim() || Boolean(editingMsg && sending)}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full oxmi-brand-gradient text-white shadow-md shadow-[#7C3AED]/25 transition hover:opacity-95 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}

      {/* Message action sheet */}
      {activeMsgMenu && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setActiveMsgMenu(null)}
        >
          <div
            className="w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-1 rounded-2xl bg-slate-100 p-2 dark:bg-[#151D30]">
              {APP_CONSTANTS.quickReactions.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    const targetId = activeMsgMenu.id;
                    setActiveMsgMenu(null);
                    void toggleReaction(chatId, targetId, emoji).catch((err) =>
                      showToast(err instanceof Error ? err.message : 'Unable to react', 'error')
                    );
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-xl transition hover:scale-110 hover:bg-white dark:hover:bg-[#1B253D]"
                >
                  {emoji}
                </button>
              ))}
            </div>

            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  const target = activeMsgMenu;
                  setActiveMsgMenu(null);
                  startReply(target);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
              >
                <Reply className="h-4 w-4 text-[#60A5FA]" />
                <span>Reply / Tag</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(activeMsgMenu.text);
                  showToast('Message copied', 'success');
                  setActiveMsgMenu(null);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
              >
                <Copy className="h-4 w-4 text-slate-400" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = activeMsgMenu;
                  setActiveMsgMenu(null);
                  void pinMessage(chatId, target)
                    .then(() => showToast('Message pinned', 'success'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'Unable to pin message', 'error')
                    );
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
              >
                <Pin className="h-4 w-4 text-[#60A5FA]" />
                <span>Pin Message</span>
              </button>
              {activeMsgMenu.senderId === currentUid && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMsg(activeMsgMenu);
                      setReplyTo(null);
                      setText(activeMsgMenu.text);
                      setActiveMsgMenu(null);
                      window.setTimeout(() => inputRef.current?.focus(), 40);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                  >
                    <Edit3 className="h-4 w-4 text-[#60A5FA]" />
                    <span>Edit Message</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = activeMsgMenu.id;
                      setActiveMsgMenu(null);
                      void unsendMessage(chatId, targetId)
                        .then(() => showToast('Message deleted for both sides', 'success'))
                        .catch((err) =>
                          showToast(err instanceof Error ? err.message : 'Unable to unsend message', 'error')
                        );
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#EF4444] hover:bg-slate-100 dark:hover:bg-[#1B253D]"
                  >
                    <Undo2 className="h-4 w-4" />
                    <span>Unsend / Delete for Everyone</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  const targetId = activeMsgMenu.id;
                  setActiveMsgMenu(null);
                  void deleteMessageForMe(chatId, targetId)
                    .then(() => showToast('Message deleted for you', 'success'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'Unable to delete message', 'error')
                    );
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#EF4444] hover:bg-slate-100 dark:hover:bg-[#1B253D]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete for Me</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disappearing timer modal */}
      {timerMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setTimerMenuOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-[#24304A] dark:bg-[#111827] sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-[#F8FAFC]">
              Disappearing Messages
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
              Choose when new messages auto-delete for both sides.
            </p>
            <div className="mt-4 space-y-2">
              {(Object.keys(DISAPPEARING_MODES) as DisappearingMode[]).map((mode) => {
                const item = DISAPPEARING_MODES[mode];
                const active = currentMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setTimerMenuOpen(false);
                      void setDisappearingMode(chatId, mode)
                        .then(() => showToast(`Disappearing timer set to ${item.label}`, 'success'))
                        .catch((err) =>
                          showToast(err instanceof Error ? err.message : 'Unable to update timer', 'error')
                        );
                    }}
                    className={`w-full rounded-2xl border p-3 text-left transition ${
                      active
                        ? 'border-[#7C3AED] bg-[#7C3AED]/10'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
