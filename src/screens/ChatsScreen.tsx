import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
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
import { DateFormatter } from '../utils/helpers';
import { EmptyState, OxmiAvatar, TypingIndicator } from '../components/Common';
import { PasswordModal } from '../components/SecurityModal';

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
      const peerUid = c.participants.find((id) => id !== currentUid) ?? '';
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
    const peerUid = chat.participants.find((id) => id !== currentUid) ?? '';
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
              const peerUid = chat.participants.find((id) => id !== currentUid) ?? '';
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
    sendMessage,
    editMessage,
    unsendMessage,
    deleteMessageForMe,
    toggleReaction,
    pinMessage,
    unpinMessage,
    setDisappearingMode,
    markChatRead,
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
  const locked = isChatLocked(chatId);
  const blocked = isBlockedByMe(peerUid);
  const online = !blocked && (db.presence[peerUid]?.isOnline ?? false);
  const peerTyping = !blocked && Boolean(typingPeers[`${chatId}:${peerUid}`]);

  const [unlocked, setUnlocked] = useState(initiallyUnlocked || !locked);
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [activeMsgMenu, setActiveMsgMenu] = useState<ChatMessage | null>(null);
  const [timerMenuOpen, setTimerMenuOpen] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const viewedAfterViewRef = useRef<Set<string>>(new Set());
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!unlocked) return;
    watchChat(chatId);
    return () => {
      setLocalTyping(chatId, false);
      watchChat(null);
    };
  }, [chatId, unlocked, watchChat, setLocalTyping]);

  useEffect(() => {
    if (unlocked) {
      void markChatRead(chatId).catch(() => {});
      messages.forEach((m) => {
        if (m.disappearingMode === 'after_view' && m.senderId !== currentUid) {
          viewedAfterViewRef.current.add(m.id);
        }
      });
    }
  }, [chatId, unlocked, messages.length, currentUid, markChatRead]);

  useEffect(() => {
    const ids = viewedAfterViewRef.current;
    return () => {
      if (ids.size > 0) {
        void flushAfterViewMessages(chatId, Array.from(ids)).catch(() => {});
      }
    };
  }, [chatId, flushAfterViewMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, peerTyping]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setLocalTyping(chatId, false);
    if (editingMsg) {
      const target = editingMsg;
      setEditingMsg(null);
      setText('');
      try {
        await editMessage(chatId, target.id, trimmed);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Unable to edit message', 'error');
      }
    } else {
      const targetReply = replyTo;
      setReplyTo(null);
      setText('');
      try {
        await sendMessage(chatId, peerUid, trimmed, targetReply);
      } catch (err) {
        setText(trimmed);
        setReplyTo(targetReply);
        showToast(err instanceof Error ? err.message : 'Unable to send message', 'error');
      }
    }
  };

  const jumpToMessage = (id: string) => {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedId(id);
      window.setTimeout(() => setHighlightedId(null), 1600);
    }
  };

  const currentMode: DisappearingMode = chat?.disappearingMode ?? '28d';

  return (
    <div className="flex h-full w-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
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
            onClick={() => setTimerMenuOpen(true)}
            title="Disappearing messages timer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#24304A] dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <Clock className="h-3.5 w-3.5 text-[#60A5FA]" />
            <span>{DISAPPEARING_MODES[currentMode].shortLabel}</span>
          </button>
        </div>
      </header>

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
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-6 w-6" />}
            title={`Say hello to ${peer?.fullName ?? 'your friend'}`}
            subtitle={`Messages auto-delete after ${DISAPPEARING_MODES[currentMode].label.toLowerCase()}.`}
          />
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col gap-2">
            {messages.map((msg, idx) => {
              const isMine = msg.senderId === currentUid;
              const prev = idx > 0 ? messages[idx - 1] : null;
              const showDay = !prev || !DateFormatter.isSameDay(prev.createdAt, msg.createdAt);
              const grouped = Object.entries(msg.reactions).reduce<Record<string, string[]>>(
                (acc, [uid, emoji]) => {
                  if (!emoji) return acc;
                  acc[emoji] = acc[emoji] ? [...acc[emoji], uid] : [uid];
                  return acc;
                },
                {}
              );

              return (
                <React.Fragment key={msg.id}>
                  {showDay && (
                    <div className="my-3 flex justify-center">
                      <span className="text-xs font-medium text-slate-400 dark:text-[#64748B]">
                        {DateFormatter.formatDayHeader(msg.createdAt)}
                      </span>
                    </div>
                  )}

                  <div
                    id={`msg-${msg.id}`}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      onClick={() => !msg.isUnsent && setActiveMsgMenu(msg)}
                      className={`max-w-[82%] cursor-pointer rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed transition ${
                        highlightedId === msg.id ? 'ring-2 ring-[#60A5FA]' : ''
                      } ${
                        msg.isUnsent
                          ? 'border border-dashed border-slate-300 bg-transparent italic text-slate-400 dark:border-[#24304A] dark:text-[#64748B]'
                          : isMine
                            ? 'oxmi-sent-bubble text-white rounded-br-md shadow-sm'
                            : 'bg-white text-slate-900 border border-slate-200 rounded-bl-md dark:border-[#24304A] dark:bg-[#1B2438] dark:text-[#F8FAFC]'
                      }`}
                    >
                      {msg.replyToMessageId && !msg.isUnsent && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            jumpToMessage(msg.replyToMessageId!);
                          }}
                          className={`mb-2 block w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                            isMine
                              ? 'bg-white/15 text-white/90'
                              : 'bg-slate-100 text-slate-600 dark:bg-[#111827] dark:text-[#94A3B8]'
                          }`}
                        >
                          <span className="font-semibold">{msg.replyToSenderName ?? 'Reply'}</span>
                          <p className="truncate opacity-85">{msg.replyToText}</p>
                        </button>
                      )}

                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>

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
                      </div>
                    </div>

                    {Object.keys(grouped).length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1 px-1">
                        {Object.entries(grouped).map(([emoji, uids]) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => {
                              void toggleReaction(chatId, msg.id, emoji).catch((err) =>
                                showToast(err instanceof Error ? err.message : 'Unable to react', 'error')
                              );
                            }}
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

      {/* Reply / Edit indicator */}
      {(replyTo || editingMsg) && (
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-100 px-4 py-2 dark:border-[#24304A] dark:bg-[#111827]">
          <div className="min-w-0">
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
          <input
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
            disabled={!text.trim()}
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
                  setReplyTo(activeMsgMenu);
                  setEditingMsg(null);
                  setActiveMsgMenu(null);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
              >
                <Reply className="h-4 w-4 text-[#60A5FA]" />
                <span>Reply</span>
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
                      void unsendMessage(chatId, targetId).catch((err) =>
                        showToast(err instanceof Error ? err.message : 'Unable to unsend message', 'error')
                      );
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#EF4444] hover:bg-slate-100 dark:hover:bg-[#1B253D]"
                  >
                    <Undo2 className="h-4 w-4" />
                    <span>Unsend for Everyone</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  const targetId = activeMsgMenu.id;
                  setActiveMsgMenu(null);
                  void deleteMessageForMe(chatId, targetId).catch((err) =>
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
