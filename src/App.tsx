import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Home, Loader2, MessageSquare, Music2, Search, User, X } from 'lucide-react';
import { MusicProvider } from './context/MusicContext';
import { OxmiProvider, useOxmi } from './context/OxmiContext';
import { AuthScreen } from './screens/AuthScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ChatsScreen } from './screens/ChatsScreen';
import { SearchScreen } from './screens/SearchScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { FullPlayerModal, MusicMiniPlayer, MusicScreen } from './screens/MusicScreen';
import { OxmiBrandLogo } from './components/Common';
import { UpdateModal } from './components/UpdateModal';
import {
  checkForAppUpdateDetailed,
  type UpdateCheckResult,
} from './services/updateChecker';

type Tab = 'home' | 'chats' | 'music' | 'profile';
type OverlayView =
  | null
  | { type: 'search' }
  | { type: 'notifications' }
  | { type: 'profile'; uid: string; hidden?: boolean };

function AppShell() {
  const { authReady, currentUid, unreadChatsCount, unreadNotifsCount, toast, dismissToast, showToast } = useOxmi();

  const [tab, setTab] = useState<Tab>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'music' : 'home'
  );
  const [overlayStack, setOverlayStack] = useState<Array<Exclude<OverlayView, null>>>([]);
  const overlay: OverlayView = overlayStack.length > 0 ? overlayStack[overlayStack.length - 1] : null;
  const pushOverlay = (view: Exclude<OverlayView, null>) => {
    setOverlayStack((prev) => {
      const top = prev[prev.length - 1];
      if (
        top &&
        top.type === view.type &&
        (view.type !== 'profile' || (top.type === 'profile' && top.uid === view.uid && Boolean(top.hidden) === Boolean(view.hidden)))
      ) {
        return prev;
      }
      return [...prev, view];
    });
  };
  const popOverlay = () => {
    setOverlayStack((prev) => prev.slice(0, -1));
  };
  const clearOverlays = () => setOverlayStack([]);
  const [activeChat, setActiveChat] = useState<{
    chatId: string;
    peerUid: string;
    unlocked: boolean;
  } | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'ok' | 'repo_missing' | 'offline' | 'error'>('idle');
  const [dismissedOptional, setDismissedOptional] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const runUpdateCheck = useCallback(
    async (manual = false) => {
      setCheckingUpdate(true);
      try {
        const outcome = await checkForAppUpdateDetailed();
        if (outcome.status === 'update') {
          setUpdateInfo(outcome.result);
          setUpdateStatus('ok');
          if (manual && outcome.result.mode === 'optional') {
            setDismissedOptional(false);
          }
          if (manual) {
            showToast(
              outcome.result.mode === 'force'
                ? `Update required: v${outcome.result.manifest.latestVersion}`
                : `New update ready: v${outcome.result.manifest.latestVersion} — tap green Download button!`,
              'success'
            );
          }
        } else if (outcome.status === 'up_to_date') {
          setUpdateInfo(outcome.result);
          setUpdateStatus('ok');
          if (manual) {
            showToast(`You are on the latest version (v${outcome.result.current.versionName})`, 'success');
          }
        } else if (outcome.status === 'repo_missing') {
          setUpdateStatus('repo_missing');
          if (manual) {
            showToast(
              'Public releases repo (OXMI-CHAT-Releases) abhi GitHub pe missing hai. Setup complete karein.',
              'error'
            );
          }
        } else if (outcome.status === 'offline') {
          setUpdateStatus('offline');
          if (manual) {
            showToast('You are offline. Turn on internet to check for updates.', 'info');
          }
        } else {
          setUpdateStatus('error');
          if (manual) {
            showToast('Unable to reach update server right now. Try again shortly.', 'error');
          }
        }
      } finally {
        setCheckingUpdate(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    let lastCheckedAt = Date.now();
    void runUpdateCheck(false);

    const checkIfStale = () => {
      if (Date.now() - lastCheckedAt < 30_000) return;
      lastCheckedAt = Date.now();
      void runUpdateCheck(false);
    };

    const onOnline = () => {
      lastCheckedAt = Date.now();
      void runUpdateCheck(false);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkIfStale();
    };
    const onFocus = () => checkIfStale();

    window.addEventListener('online', onOnline);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [runUpdateCheck]);

  const forceUpdateActive = updateInfo?.mode === 'force';
  const showOptionalUpdate = updateInfo?.mode === 'optional' && !dismissedOptional;

  if (forceUpdateActive && updateInfo) {
    return (
      <>
        <UpdateModal
          update={updateInfo}
          onDismissOptional={() => {}}
          onRecheck={() => runUpdateCheck(true)}
          checking={checkingUpdate}
        />
        <ToastBanner toast={toast} onDismiss={dismissToast} />
      </>
    );
  }

  if (!authReady) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[#F8FAFC] px-6 dark:bg-[#070A14]">
        <OxmiBrandLogo size={72} showWordmark axis="vertical" />
        <Loader2 className="h-5 w-5 animate-spin text-[#7C3AED] dark:text-[#60A5FA]" />
      </div>
    );
  }

  if (!currentUid) {
    return (
      <>
        <AuthScreen />
        {showOptionalUpdate && updateInfo && (
          <UpdateModal
            update={updateInfo}
            onDismissOptional={() => setDismissedOptional(true)}
            onRecheck={() => runUpdateCheck(true)}
            checking={checkingUpdate}
          />
        )}
        <ToastBanner toast={toast} onDismiss={dismissToast} />
      </>
    );
  }

  const openChat = (chatId: string, peerUid: string, unlocked = true) => {
    clearOverlays();
    setActiveChat({ chatId, peerUid, unlocked });
    setTab('chats');
  };

  const openProfile = (uid: string, hidden = false) => {
    if (uid === currentUid && !hidden) {
      clearOverlays();
      setTab('profile');
      return;
    }
    pushOverlay({ type: 'profile', uid, hidden });
  };

  const navItems: Array<{
    id: Tab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    {
      id: 'chats',
      label: 'Chats',
      icon: <MessageSquare className="h-5 w-5" />,
      badge: unreadChatsCount,
    },
    { id: 'music', label: 'Music', icon: <Music2 className="h-5 w-5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
  ];

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#070A14]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#0B0F1B] md:flex">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-[#24304A]">
          <OxmiBrandLogo size={32} showWordmark axis="horizontal" />
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = !overlay && tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  clearOverlays();
                  setTab(item.id);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'oxmi-brand-gradient text-white shadow-md shadow-[#7C3AED]/20'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    className={`tabular-nums rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/25 text-white' : 'bg-[#7C3AED] text-white'
                    }`}
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}

          <div className="my-3 border-t border-slate-200 dark:border-[#24304A]" />

          <button
            type="button"
            onClick={() => pushOverlay({ type: 'search' })}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              overlay?.type === 'search'
                ? 'bg-slate-100 text-[#2563EB] dark:bg-[#151D30] dark:text-[#60A5FA]'
                : 'text-slate-700 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]'
            }`}
          >
            <Search className="h-5 w-5" />
            <span>Search</span>
          </button>

          <button
            type="button"
            onClick={() => pushOverlay({ type: 'notifications' })}
            className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
              overlay?.type === 'notifications'
                ? 'bg-slate-100 text-[#2563EB] dark:bg-[#151D30] dark:text-[#60A5FA]'
                : 'text-slate-700 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]'
            }`}
          >
            <span className="flex items-center gap-3">
              <Bell className="h-5 w-5" />
              <span>Notifications</span>
            </span>
            {unreadNotifsCount > 0 && (
              <span className="tabular-nums rounded-full bg-[#7C3AED] px-2 py-0.5 text-[10px] font-bold text-white">
                {unreadNotifsCount > 99 ? '99+' : unreadNotifsCount}
              </span>
            )}
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <main className="min-h-0 flex-1 overflow-hidden">
          {overlay?.type === 'search' ? (
            <SearchScreen
              onBack={popOverlay}
              onOpenProfile={(uid) => openProfile(uid, false)}
              onOpenHiddenProfile={(uid) => openProfile(uid, true)}
            />
          ) : overlay?.type === 'notifications' ? (
            <NotificationsScreen
              onBack={popOverlay}
              onOpenChat={(chatId, peerUid) => openChat(chatId, peerUid, false)}
              onOpenProfile={(uid) => openProfile(uid, false)}
            />
          ) : overlay?.type === 'profile' ? (
            <ProfileScreen
              key={`${overlay.uid}:${overlay.hidden ? 'h' : 'v'}`}
              uid={overlay.uid}
              openedViaHiddenPassword={overlay.hidden}
              onBack={popOverlay}
              onOpenChat={(chatId, peerUid) => openChat(chatId, peerUid, false)}
              onOpenProfile={(uid) => openProfile(uid, false)}
            />
          ) : tab === 'home' ? (
            <HomeScreen
              onOpenChat={openChat}
              onOpenProfile={(uid) => openProfile(uid, false)}
              onOpenSearch={() => pushOverlay({ type: 'search' })}
              onOpenNotifications={() => pushOverlay({ type: 'notifications' })}
              onGoChats={() => setTab('chats')}
              onGoMusic={() => setTab('music')}
            />
          ) : tab === 'chats' ? (
            <ChatsScreen
              activeChat={activeChat}
              onSelectChat={(chatId, peerUid, unlocked = true) =>
                setActiveChat({ chatId, peerUid, unlocked })
              }
              onCloseChat={() => setActiveChat(null)}
              onOpenSearch={() => pushOverlay({ type: 'search' })}
              onOpenProfile={(uid) => openProfile(uid, false)}
              onOpenHiddenProfile={(uid) => openProfile(uid, true)}
            />
          ) : tab === 'music' ? (
            <MusicScreen />
          ) : (
            <ProfileScreen
              uid={currentUid}
              onOpenChat={(chatId, peerUid) => openChat(chatId, peerUid, false)}
              onOpenProfile={(uid) => openProfile(uid, false)}
              onCheckUpdates={() => runUpdateCheck(true)}
              checkingUpdates={checkingUpdate}
              updateInfo={updateInfo}
              updateStatus={updateStatus}
              onOpenUpdateModal={() => {
                if (updateInfo && updateInfo.mode !== 'none') {
                  setDismissedOptional(false);
                }
              }}
            />
          )}
        </main>

        {/* Mini Player */}
        <MusicMiniPlayer />

        {/* Mobile Bottom Navigation */}
        {!(tab === 'chats' && activeChat && !overlay) && (
          <nav className="grid shrink-0 grid-cols-4 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur-md dark:border-[#24304A] dark:bg-[#0B0F1B]/95 md:hidden">
            {navItems.map((item) => {
              const active = !overlay && tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    clearOverlays();
                    setTab(item.id);
                  }}
                  className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                    active ? 'text-[#7C3AED] dark:text-[#60A5FA]' : 'text-slate-500 dark:text-[#94A3B8]'
                  }`}
                >
                  <span className="relative">
                    {item.icon}
                    {item.badge && item.badge > 0 ? (
                      <span className="tabular-nums absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#7C3AED] px-1 text-[9px] font-bold text-white">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    ) : null}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>

      <FullPlayerModal />
      {showOptionalUpdate && updateInfo && (
        <UpdateModal
          update={updateInfo}
          onDismissOptional={() => setDismissedOptional(true)}
          onRecheck={() => runUpdateCheck(true)}
          checking={checkingUpdate}
        />
      )}
      <ToastBanner toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { id: number; message: string; type: 'info' | 'error' | 'success' } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;
  const bg =
    toast.type === 'error'
      ? 'bg-[#EF4444]'
      : toast.type === 'success'
        ? 'bg-[#16A34A]'
        : 'bg-[#1B253D] border border-[#24304A]';

  return (
    <div className="fixed left-1/2 top-4 z-[60] flex max-w-sm -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium text-white shadow-xl">
      <div className={`flex items-center gap-2.5 rounded-2xl px-4 py-2.5 shadow-lg ${bg}`}>
        <span>{toast.message}</span>
        <button type="button" onClick={onDismiss} aria-label="Dismiss toast" className="opacity-80 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <OxmiProvider>
      <MusicProvider>
        <AppShell />
      </MusicProvider>
    </OxmiProvider>
  );
}
