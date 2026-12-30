import React from 'react';
import { ArrowLeft, BellOff, MessageSquare, UserPlus } from 'lucide-react';
import { useOxmi } from '../context/OxmiContext';
import { DateFormatter } from '../utils/helpers';
import { EmptyState, OxmiAvatar } from '../components/Common';

export function NotificationsScreen({
  onBack,
  onOpenChat,
  onOpenProfile,
}: {
  onBack: () => void;
  onOpenChat: (chatId: string, peerUid: string) => void;
  onOpenProfile: (uid: string) => void;
}) {
  const {
    visibleNotifications,
    markNotificationRead,
    markChatNotificationRead,
    markAllNotificationsRead,
  } = useOxmi();

  return (
    <div className="flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            Notifications
          </h1>
        </div>
        {visibleNotifications.some((n) => !n.isRead) && (
          <button
            type="button"
            onClick={() => {
              void markAllNotificationsRead().catch(() => {});
            }}
            className="text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
          >
            Mark all read
          </button>
        )}
      </header>

      <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto px-4 py-4 pb-24">
        {visibleNotifications.length === 0 ? (
          <EmptyState
            icon={<BellOff className="h-6 w-6" />}
            title="All caught up"
            subtitle="New messages and followers will appear here."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
            {visibleNotifications.map((notif, idx) => {
              const isMessage = notif.type === 'message';
              return (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => {
                    if (!notif.isRead) {
                      if (isMessage && notif.chatId) {
                        void markChatNotificationRead(notif.chatId).catch(() => {});
                      } else {
                        void markNotificationRead(notif.id).catch(() => {});
                      }
                    }
                    if (isMessage && notif.chatId) {
                      onOpenChat(notif.chatId, notif.senderId);
                    } else {
                      onOpenProfile(notif.senderId);
                    }
                  }}
                  className={`flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]/70 ${
                    idx > 0 ? 'border-t border-slate-100 dark:border-[#24304A]' : ''
                  } ${!notif.isRead ? 'bg-[#7C3AED]/8' : ''}`}
                >
                  <div className="relative shrink-0">
                    <OxmiAvatar
                      name={notif.senderName}
                      imageUrl={notif.senderPhotoUrl}
                      size={46}
                    />
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white dark:border-[#151D30] ${
                        isMessage ? 'bg-[#2563EB]' : 'bg-[#7C3AED]'
                      }`}
                    >
                      {isMessage ? (
                        <MessageSquare className="h-2.5 w-2.5" />
                      ) : (
                        <UserPlus className="h-2.5 w-2.5" />
                      )}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm text-slate-800 dark:text-[#F8FAFC]">
                      <span className="font-bold">{notif.senderName}</span>{' '}
                      <span className={notif.isRead ? 'text-slate-500 dark:text-[#94A3B8]' : ''}>
                        {isMessage
                          ? notif.messageCount > 1
                            ? `sent ${notif.messageCount} messages: ${notif.preview}`
                            : `sent: ${notif.preview}`
                          : 'started following you'}
                      </span>
                    </p>
                    <p className="mt-1 tabular-nums text-xs text-slate-400 dark:text-[#64748B]">
                      {DateFormatter.formatRelative(notif.createdAt)}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#60A5FA]" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
