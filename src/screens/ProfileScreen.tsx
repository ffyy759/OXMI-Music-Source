import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Camera,
  CheckCircle2,
  ChevronRight,
  Download,
  Edit3,
  EyeOff,
  Loader2,
  LockOpen,
  LogOut,
  MessageSquare,
  Moon,
  RefreshCw,
  Search,
  Shield,
  Sun,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useOxmi } from '../context/OxmiContext';
import { APP_CONSTANTS } from '../types/models';
import {
  APP_VERSION,
  APP_VERSION_CODE,
  DEFAULT_RELEASES_PAGE_URL,
} from '../config/appVersion';
import {
  openUpdateDownload,
  type UpdateCheckResult,
} from '../services/updateChecker';
import { DateFormatter, Validators } from '../utils/helpers';
import { EmptyState, OxmiAvatar } from '../components/Common';
import { PasswordModal } from '../components/SecurityModal';

type SubView = 'main' | 'edit' | 'blocked' | 'followers' | 'following';

export function ProfileScreen({
  uid,
  openedViaHiddenPassword = false,
  onBack,
  onOpenChat,
  onOpenProfile,
  onCheckUpdates,
  checkingUpdates = false,
  updateInfo = null,
  updateStatus = 'idle',
  onOpenUpdateModal,
}: {
  uid: string;
  openedViaHiddenPassword?: boolean;
  onBack?: () => void;
  onOpenChat: (chatId: string, peerUid: string) => void;
  onOpenProfile: (uid: string) => void;
  onCheckUpdates?: () => Promise<void> | void;
  checkingUpdates?: boolean;
  updateInfo?: UpdateCheckResult | null;
  updateStatus?: 'idle' | 'ok' | 'repo_missing' | 'offline' | 'error';
  onOpenUpdateModal?: () => void;
}) {
  const {
    db,
    theme,
    toggleTheme,
    currentUid,
    getUser,
    fetchUser,
    isFollowing,
    toggleFollow,
    loadConnections,
    isBlockedByMe,
    isUserHidden,
    blockUser,
    unblockUser,
    hideProfile,
    matchingHiddenUserIds,
    ensureConversation,
    logout,
    showToast,
  } = useOxmi();

  const [subView, setSubView] = useState<SubView>('main');
  const [hideModalOpen, setHideModalOpen] = useState(false);
  const [openingChat, setOpeningChat] = useState(false);
  const [fetchingUser, setFetchingUser] = useState(false);

  // Always reset back to the main profile view when switching to a different user
  useEffect(() => {
    setSubView('main');
    setHideModalOpen(false);
    setOpeningChat(false);
  }, [uid]);

  // Auto-load real followers/following for the viewed profile and current user so counts & "Follows you" stay accurate
  useEffect(() => {
    if (!uid) return;
    void loadConnections(uid);
    if (currentUid && currentUid !== uid) {
      void loadConnections(currentUid);
    }
  }, [uid, currentUid, loadConnections]);

  const user = getUser(uid);
  const isOwn = currentUid === uid;

  // Hydrate missing user profile instead of flashing "User not found"
  useEffect(() => {
    if (user || !uid) {
      setFetchingUser(false);
      return;
    }
    let active = true;
    setFetchingUser(true);
    void fetchUser(uid).finally(() => {
      if (active) setFetchingUser(false);
    });
    return () => {
      active = false;
    };
  }, [uid, user, fetchUser]);

  if (!user) {
    if (fetchingUser) {
      return (
        <div className="flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
          {onBack && (
            <header className="flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                Profile
              </h1>
            </header>
          )}
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-xs text-slate-500 dark:text-[#94A3B8]">
            <Loader2 className="h-6 w-6 animate-spin text-[#7C3AED]" />
            <span>Loading profile...</span>
          </div>
        </div>
      );
    }
    return (
      <div className="flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
        {onBack && (
          <header className="flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
              Profile
            </h1>
          </header>
        )}
        <EmptyState
          icon={<Shield className="h-6 w-6" />}
          title="User not found"
          subtitle="This profile is no longer available."
        />
      </div>
    );
  }

  if (subView === 'edit' && isOwn) {
    return <EditProfileView onBack={() => setSubView('main')} />;
  }
  if (subView === 'blocked' && isOwn) {
    return (
      <BlockedUsersView
        onBack={() => setSubView('main')}
        onOpenProfile={onOpenProfile}
      />
    );
  }
  if (subView === 'followers' || subView === 'following') {
    return (
      <ConnectionsView
        uid={uid}
        username={user.username}
        fullName={user.fullName}
        initialTab={subView}
        onBack={() => setSubView('main')}
        onOpenProfile={onOpenProfile}
        onOpenChat={onOpenChat}
      />
    );
  }

  const following = isFollowing(uid);
  const followsMe = Boolean(!isOwn && currentUid && (db.followers[currentUid] ?? []).includes(uid));
  const blocked = isBlockedByMe(uid);
  const hidden = isUserHidden(uid);
  const online = !blocked && (db.presence[uid]?.isOnline ?? false);
  const followersCountDisplay = Math.max(user.followersCount || 0, (db.followers[uid] ?? []).length);
  const followingCountDisplay = Math.max(user.followingCount || 0, (db.following[uid] ?? []).length);
  const hasUpdate = Boolean(updateInfo && updateInfo.mode !== 'none');
  const isForceUpdate = updateInfo?.mode === 'force';
  const statusText = blocked
    ? 'Blocked'
    : online
      ? 'Online'
      : DateFormatter.formatLastSeen(db.presence[uid]?.lastSeen);

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/85 px-4 py-3 backdrop-blur-md dark:border-[#24304A] dark:bg-[#0B0F1B]/85">
        <div className="flex items-center gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            {isOwn ? 'Profile' : 'User Profile'}
          </h1>
        </div>
        <div className="flex items-center gap-1">
          {isOwn && (
            <>
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                aria-label="Toggle theme"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
              >
                {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
              </button>
              <button
                type="button"
                onClick={() => setSubView('edit')}
                title="Edit Profile"
                aria-label="Edit Profile"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
              >
                <Edit3 className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  void logout().catch((err) =>
                    showToast(err instanceof Error ? err.message : 'Unable to log out', 'error')
                  );
                }}
                title="Log Out"
                aria-label="Log Out"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#EF4444] hover:bg-red-500/10"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-6 pb-28 md:pb-10">
        {/* Profile Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center dark:border-[#24304A] dark:bg-[#151D30]">
          <div className="flex justify-center">
            <OxmiAvatar
              name={user.fullName}
              imageUrl={user.photoUrl}
              size={92}
              showStatus={!blocked}
              isOnline={online}
              showGradientRing={online}
            />
          </div>

          <h2 className="mt-4 font-display text-2xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">
            {user.fullName}
          </h2>
          <p className="mt-0.5 text-sm font-semibold text-[#2563EB] dark:text-[#60A5FA]">
            @{user.username}
          </p>
          {followsMe && (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#7C3AED]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#7C3AED] dark:text-[#A78BFA]">
              <UserCheck className="h-3 w-3" />
              Follows you
            </span>
          )}
          <p
            className={`mt-1.5 text-xs font-medium ${
              blocked ? 'text-[#EF4444]' : online ? 'text-[#22C55E]' : 'text-slate-500 dark:text-[#94A3B8]'
            }`}
          >
            {statusText}
          </p>

          {user.bio && (
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-[#CBD5E1]">
              {user.bio}
            </p>
          )}

          {/* Followers / Following counters */}
          <div className="mt-6 grid grid-cols-2 divide-x divide-slate-200 border-y border-slate-200 py-3 dark:divide-[#24304A] dark:border-[#24304A]">
            <button
              type="button"
              onClick={() => setSubView('followers')}
              className="rounded-xl py-1 transition hover:bg-slate-50 dark:hover:bg-[#1B253D]"
            >
              <span className="tabular-nums block font-display text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                {followersCountDisplay}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                Followers
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('following')}
              className="rounded-xl py-1 transition hover:bg-slate-50 dark:hover:bg-[#1B253D]"
            >
              <span className="tabular-nums block font-display text-xl font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                {followingCountDisplay}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                Following
              </span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {isOwn ? (
              <button
                type="button"
                onClick={() => setSubView('edit')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-[#24304A] dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
              >
                <Edit3 className="h-4 w-4" />
                Edit Profile
              </button>
            ) : blocked ? (
              <button
                type="button"
                onClick={() => {
                  void unblockUser(uid)
                    .then(() => showToast(`${user.fullName} has been unblocked`, 'success'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'Unable to unblock user', 'error')
                    );
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-[#60A5FA] hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]"
              >
                <LockOpen className="h-4 w-4" />
                Unblock User
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    void toggleFollow(uid).catch((err) =>
                      showToast(err instanceof Error ? err.message : 'Unable to update follow', 'error')
                    );
                  }}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                    following
                      ? 'border border-slate-300 text-slate-800 hover:bg-slate-50 dark:border-[#24304A] dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]'
                      : 'oxmi-brand-gradient text-white shadow-md shadow-[#7C3AED]/25 hover:opacity-95'
                  }`}
                >
                  {following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  {following ? 'Following' : 'Follow'}
                </button>
                <button
                  type="button"
                  disabled={openingChat}
                  onClick={async () => {
                    setOpeningChat(true);
                    try {
                      const chatId = await ensureConversation(uid);
                      if (chatId) onOpenChat(chatId, uid);
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Unable to open chat', 'error');
                    } finally {
                      setOpeningChat(false);
                    }
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60 dark:border-[#24304A] dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
                >
                  {openingChat ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                  Message
                </button>
              </>
            )}
          </div>
        </div>

        {/* Own Profile Options */}
        {isOwn ? (
          <>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
              <button
                type="button"
                onClick={() => setSubView('blocked')}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:hover:bg-[#1B253D]"
              >
                <div className="flex items-center gap-3">
                  <Ban className="h-5 w-5 text-[#EF4444]" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                      Blocked Users
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                      Manage blocked accounts and unblock anytime
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex w-full items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5 text-left transition hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]"
              >
                <div className="flex items-center gap-3">
                  {theme === 'dark' ? (
                    <Moon className="h-5 w-5 text-[#60A5FA]" />
                  ) : (
                    <Sun className="h-5 w-5 text-[#F59E0B]" />
                  )}
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                      Appearance
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                      {theme === 'dark' ? 'Dark theme active' : 'Light theme active'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
              {onCheckUpdates && hasUpdate && updateInfo ? (
                <div className="border-t border-slate-100 p-3 dark:border-[#24304A]">
                  <a
                    href={updateInfo.manifest.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={async (e) => {
                      if (Capacitor.isNativePlatform()) {
                        e.preventDefault();
                        const opened = await openUpdateDownload(updateInfo.manifest.downloadUrl);
                        if (!opened) {
                          showToast(`Open in browser: ${updateInfo.manifest.releasePageUrl}`, 'info');
                        }
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#22C55E] px-4 py-3.5 text-left text-white shadow-lg shadow-[#22C55E]/30 transition hover:bg-[#16A34A] active:scale-[0.99]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20">
                        <Download className="h-5 w-5 text-white" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                          <span>Download Update v{updateInfo.manifest.latestVersion}</span>
                        </p>
                        <p className="tabular-nums text-[11px] font-medium text-white/90">
                          {isForceUpdate ? 'Update Required · ' : 'New Update · '}
                          v{updateInfo.current.versionName} → v{updateInfo.manifest.latestVersion}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-xl bg-white/20 px-2.5 py-1 text-[11px] font-extrabold text-white">
                      APK
                    </span>
                  </a>
                  {onOpenUpdateModal && (
                    <button
                      type="button"
                      onClick={onOpenUpdateModal}
                      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#22C55E]/10 py-2 text-xs font-bold text-[#16A34A] dark:text-[#4ADE80]"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      View update warning & details
                    </button>
                  )}
                </div>
              ) : onCheckUpdates ? (
                <div className="border-t border-slate-100 dark:border-[#24304A]">
                  <button
                    type="button"
                    disabled={checkingUpdates}
                    onClick={() => {
                      void onCheckUpdates();
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 disabled:opacity-60 dark:hover:bg-[#1B253D]"
                  >
                    <div className="flex items-center gap-3">
                      {checkingUpdates ? (
                        <RefreshCw className="h-5 w-5 animate-spin text-[#7C3AED] dark:text-[#60A5FA]" />
                      ) : updateStatus === 'ok' ? (
                        <CheckCircle2 className="h-5 w-5 text-[#22C55E]" />
                      ) : updateStatus === 'repo_missing' ? (
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                      ) : (
                        <Download className="h-5 w-5 text-[#7C3AED] dark:text-[#60A5FA]" />
                      )}
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-[#F8FAFC]">
                          Check for Updates
                        </p>
                        <p className="tabular-nums text-xs text-slate-500 dark:text-[#94A3B8]">
                          {checkingUpdates
                            ? 'Checking latest release...'
                            : updateStatus === 'repo_missing'
                              ? `Releases repo not live yet · Installed v${APP_VERSION}`
                              : updateStatus === 'ok'
                                ? `Up to date · v${APP_VERSION} (Build ${APP_VERSION_CODE})`
                                : `Installed: v${APP_VERSION} (Build ${APP_VERSION_CODE})`}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                  {updateStatus === 'repo_missing' && (
                    <a
                      href={DEFAULT_RELEASES_PAGE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={async (e) => {
                        if (Capacitor.isNativePlatform()) {
                          e.preventDefault();
                          await openUpdateDownload(DEFAULT_RELEASES_PAGE_URL);
                        }
                      }}
                      className="mx-4 mb-3 flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/12 px-3 py-2 text-[11px] font-bold text-amber-600 dark:text-amber-400"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Open Releases Page (OXMI-CHAT-Releases)
                    </a>
                  )}
                </div>
              ) : null}
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#24304A] dark:bg-[#151D30]">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#60A5FA]" />
              <p className="text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]">
                Your email, phone number, date of birth, and address are kept private and visible only to you in Edit Profile.
              </p>
            </div>
          </>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
            {!hidden && !openedViaHiddenPassword && (
              <button
                type="button"
                onClick={() => setHideModalOpen(true)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-medium text-slate-800 hover:bg-slate-50 dark:text-[#F8FAFC] dark:hover:bg-[#1B253D]"
              >
                <EyeOff className="h-4.5 w-4.5 text-[#7C3AED]" />
                <span>Hide Profile</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (blocked) {
                  void unblockUser(uid)
                    .then(() => showToast(`${user.fullName} has been unblocked`, 'success'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'Unable to unblock user', 'error')
                    );
                } else {
                  void blockUser(uid)
                    .then(() => showToast(`${user.fullName} has been blocked`, 'info'))
                    .catch((err) =>
                      showToast(err instanceof Error ? err.message : 'Unable to block user', 'error')
                    );
                }
              }}
              className={`flex w-full items-center gap-3 border-t border-slate-100 px-4 py-3.5 text-left text-sm font-medium hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D] ${
                blocked ? 'text-[#60A5FA]' : 'text-[#EF4444]'
              }`}
            >
              {blocked ? <LockOpen className="h-4.5 w-4.5" /> : <Ban className="h-4.5 w-4.5" />}
              <span>{blocked ? 'Unblock User' : 'Block User'}</span>
            </button>
          </div>
        )}
      </div>

      <PasswordModal
        open={hideModalOpen}
        mode="set"
        title={`Hide ${user.fullName}`}
        subtitle="Set a secret password to hide this profile everywhere. Type it in Search to open the profile directly."
        confirmLabel="Hide"
        onClose={() => setHideModalOpen(false)}
        onConfirm={(pw) => {
          if (matchingHiddenUserIds(pw).length > 0) {
            showToast('This password is already used for another hidden profile.', 'error');
            return;
          }
          setHideModalOpen(false);
          void hideProfile(uid, pw)
            .then(() => {
              showToast('Profile hidden everywhere.', 'success');
              onBack?.();
            })
            .catch((err) =>
              showToast(err instanceof Error ? err.message : 'Unable to hide profile', 'error')
            );
        }}
      />
    </div>
  );
}

function EditProfileView({ onBack }: { onBack: () => void }) {
  const { currentUser, currentUid, getPrivateInfo, isUsernameAvailable, updateProfile, showToast } =
    useOxmi();
  const priv = currentUid ? getPrivateInfo(currentUid) : undefined;

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [username, setUsername] = useState(currentUser?.username ?? '');
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [photoUrl, setPhotoUrl] = useState(currentUser?.photoUrl ?? '');
  const [phone, setPhone] = useState(priv?.phoneNumber ?? '');
  const [dob, setDob] = useState(priv?.dateOfBirth ?? '');
  const [address, setAddress] = useState(priv?.address ?? '');
  const [saving, setSaving] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  const normUsername = Validators.normalizeUsername(username);
  const unchanged = Boolean(currentUser && normUsername === currentUser.username.toLowerCase());
  const validFormat = Validators.isValidUsernameFormat(username);

  useEffect(() => {
    if (!currentUser || unchanged || !validFormat) {
      setUsernameStatus('idle');
      return;
    }
    let cancelled = false;
    setUsernameStatus('checking');
    const timer = window.setTimeout(() => {
      isUsernameAvailable(username, currentUser.uid)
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
  }, [username, currentUser, unchanged, validFormat, isUsernameAvailable]);

  if (!currentUser) return null;

  const handleAvatarUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoUrl(canvas.toDataURL('image/jpeg', 0.8));
      };
      if (typeof reader.result === 'string') img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const err =
      Validators.fullName(fullName) ||
      Validators.username(username) ||
      Validators.bioOptional(bio) ||
      (phone ? Validators.phone(phone) : null) ||
      Validators.addressOptional(address);
    if (err) {
      showToast(err, 'error');
      return;
    }
    if (!unchanged && usernameStatus === 'taken') {
      showToast('That username is already taken.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ fullName, username, bio, photoUrl, phoneNumber: phone, dateOfBirth: dob, address });
      showToast('Profile saved successfully!', 'success');
      onBack();
    } catch (ex) {
      showToast(ex instanceof Error ? ex.message : 'Unable to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
          Edit Profile
        </h1>
      </header>

      <form onSubmit={handleSave} className="mx-auto w-full max-w-xl space-y-5 px-4 py-6 pb-28">
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <OxmiAvatar name={fullName} imageUrl={photoUrl} size={96} showGradientRing />
            <label className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full oxmi-brand-gradient border-2 border-white text-white shadow-md dark:border-[#070A14]">
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleAvatarUpload(file);
                }}
              />
            </label>
          </div>
          <span className="text-xs font-medium text-[#2563EB] dark:text-[#60A5FA]">
            Change Profile Photo
          </span>
        </div>

        <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#24304A] dark:bg-[#151D30]">
          <h2 className="text-xs font-bold text-slate-500 dark:text-[#94A3B8]">Public Profile</h2>
          <Field label="Full Name" value={fullName} onChange={setFullName} />
          <div>
            <Field label="Username" value={username} onChange={setUsername} />
            {!unchanged && username.trim().length > 0 && (
              <p
                className={`mt-1 text-xs font-medium ${
                  !validFormat || usernameStatus === 'taken'
                    ? 'text-[#EF4444]'
                    : usernameStatus === 'available'
                      ? 'text-[#22C55E]'
                      : 'text-slate-500 dark:text-[#94A3B8]'
                }`}
              >
                {!validFormat
                  ? 'Invalid username'
                  : usernameStatus === 'checking'
                    ? 'Checking availability...'
                    : usernameStatus === 'available'
                      ? 'Available'
                      : usernameStatus === 'taken'
                        ? 'Username already taken'
                        : ''}
              </p>
            )}
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
              Bio ({bio.length}/{APP_CONSTANTS.maxBioLength})
            </span>
            <textarea
              rows={3}
              maxLength={APP_CONSTANTS.maxBioLength}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write something about yourself..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
            />
          </label>
        </div>

        <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#24304A] dark:bg-[#151D30]">
          <h2 className="text-xs font-bold text-slate-500 dark:text-[#94A3B8]">
            Private Information (Only You)
          </h2>
          {priv?.email && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-[#24304A] dark:bg-[#111827]">
              <p className="text-[11px] text-slate-500 dark:text-[#64748B]">Email (Private)</p>
              <p className="text-sm text-slate-700 dark:text-[#CBD5E1]">{priv.email}</p>
            </div>
          )}
          <Field label="Phone Number" value={phone} onChange={setPhone} />
          <Field label="Date of Birth" type="date" value={dob} onChange={setDob} />
          <Field label="Address (Optional)" value={address} onChange={setAddress} />
        </div>

        <button
          type="submit"
          disabled={saving || usernameStatus === 'checking'}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl oxmi-brand-gradient py-3 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/25 transition hover:opacity-95 disabled:opacity-70"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{saving ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#111827] dark:text-[#F8FAFC]"
      />
    </label>
  );
}

function BlockedUsersView({
  onBack,
  onOpenProfile,
}: {
  onBack: () => void;
  onOpenProfile: (uid: string) => void;
}) {
  const { privacy, isUserHidden, getUser, unblockUser, showToast } = useOxmi();
  const ids = Object.keys(privacy.blockedUsers).filter(
    (id) => privacy.blockedUsers[id] && !isUserHidden(id)
  );

  return (
    <div className="flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="flex items-center gap-2.5 border-b border-slate-200 bg-white px-4 py-3 dark:border-[#24304A] dark:bg-[#0B0F1B]">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-lg font-extrabold text-slate-900 dark:text-[#F8FAFC]">
          Blocked Users
        </h1>
      </header>
      <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto p-4 pb-24">
        {ids.length === 0 ? (
          <EmptyState
            icon={<Ban className="h-6 w-6" />}
            title="No blocked users"
            subtitle="Users you block will appear here so you can unblock them anytime."
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
            {ids.map((id, idx) => {
              const user = getUser(id);
              if (!user) return null;
              return (
                <div
                  key={id}
                  className={`flex items-center gap-3 px-4 py-3 ${
                    idx > 0 ? 'border-t border-slate-100 dark:border-[#24304A]' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(id)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <OxmiAvatar name={user.fullName} imageUrl={user.photoUrl} size={44} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-[#F8FAFC]">
                        {user.fullName}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                        @{user.username}
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void unblockUser(id)
                        .then(() => showToast(`${user.fullName} has been unblocked`, 'success'))
                        .catch((err) =>
                          showToast(err instanceof Error ? err.message : 'Unable to unblock user', 'error')
                        );
                    }}
                    className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#60A5FA] hover:bg-slate-50 dark:border-[#24304A] dark:hover:bg-[#1B253D]"
                  >
                    Unblock
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ConnectionsView({
  uid,
  username,
  fullName,
  initialTab,
  onBack,
  onOpenProfile,
  onOpenChat,
}: {
  uid: string;
  username?: string;
  fullName?: string;
  initialTab: 'followers' | 'following';
  onBack: () => void;
  onOpenProfile: (uid: string) => void;
  onOpenChat: (chatId: string, peerUid: string) => void;
}) {
  const {
    db,
    currentUid,
    getFollowers,
    getFollowing,
    loadConnections,
    isFollowing,
    toggleFollow,
    isUserHidden,
    ensureConversation,
    showToast,
  } = useOxmi();
  const [tab, setTab] = useState<'followers' | 'following'>(initialTab);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [openingChatUid, setOpeningChatUid] = useState<string | null>(null);

  // Keep active tab synced if opened for a different user or initialTab
  useEffect(() => {
    setTab(initialTab);
    setSearchQuery('');
  }, [uid, initialTab]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const jobs: Array<Promise<unknown>> = [loadConnections(uid)];
    if (currentUid && currentUid !== uid) {
      jobs.push(loadConnections(currentUid));
    }
    void Promise.allSettled(jobs).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [uid, currentUid, loadConnections]);

  const followersList = getFollowers(uid).filter((u) => !isUserHidden(u.uid));
  const followingList = getFollowing(uid).filter((u) => !isUserHidden(u.uid));
  const rawList = tab === 'followers' ? followersList : followingList;
  const trimmedSearch = searchQuery.trim().toLowerCase().replace(/^@/, '');
  const list = trimmedSearch
    ? rawList.filter(
        (u) =>
          u.fullName.toLowerCase().includes(trimmedSearch) ||
          u.username.toLowerCase().includes(trimmedSearch)
      )
    : rawList;
  const myFollowerIds = new Set(currentUid ? (db.followers[currentUid] ?? []) : []);
  const headerTitle = username ? `@${username}` : fullName || 'Connections';

  return (
    <div className="flex h-full flex-col bg-[#F8FAFC] dark:bg-[#070A14]">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-[#24304A] dark:bg-[#0B0F1B]/95">
        <div className="flex items-center justify-between gap-2.5 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#CBD5E1] dark:hover:bg-[#151D30]"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-extrabold text-slate-900 dark:text-[#F8FAFC]">
                {headerTitle}
              </h1>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setLoading(true);
              void loadConnections(uid).finally(() => setLoading(false));
            }}
            aria-label="Refresh connections"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-[#151D30]"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-2">
          {(['followers', 'following'] as const).map((t) => {
            const count = t === 'followers' ? followersList.length : followingList.length;
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`border-b-2 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'border-slate-900 text-slate-900 dark:border-[#F8FAFC] dark:text-[#F8FAFC]'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:text-[#CBD5E1]'
                }`}
              >
                <span className="tabular-nums">{count}</span>{' '}
                <span className="capitalize">{t}</span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col overflow-y-auto px-4 pb-28 pt-3">
        {/* Instagram-style Search bar */}
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#64748B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${tab}...`}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#7C3AED] dark:border-[#24304A] dark:bg-[#151D30] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-[#1B253D]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {loading && rawList.length === 0 ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`flex items-center gap-3 px-4 py-3 ${
                  i > 0 ? 'border-t border-slate-100 dark:border-[#24304A]' : ''
                }`}
              >
                <div className="h-12 w-12 shrink-0 animate-pulse rounded-full bg-slate-200 dark:bg-[#1B253D]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200 dark:bg-[#1B253D]" />
                  <div className="h-3 w-24 animate-pulse rounded bg-slate-100 dark:bg-[#1B253D]/70" />
                </div>
                <div className="h-8 w-20 animate-pulse rounded-xl bg-slate-200 dark:bg-[#1B253D]" />
              </div>
            ))}
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<UserCheck className="h-6 w-6" />}
            title={
              trimmedSearch
                ? `No matching ${tab}`
                : tab === 'followers'
                  ? 'No followers yet'
                  : 'Not following anyone yet'
            }
            subtitle={
              trimmedSearch
                ? 'Try a different name or username.'
                : tab === 'followers'
                  ? 'People who follow this account will appear here.'
                  : 'Accounts followed by this user will appear here.'
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#24304A] dark:bg-[#151D30]">
            {list.map((u, idx) => {
              const online = db.presence[u.uid]?.isOnline ?? false;
              const isMeRow = currentUid === u.uid;
              const iFollow = isFollowing(u.uid);
              const followsMe = myFollowerIds.has(u.uid);
              return (
                <div
                  key={u.uid}
                  className={`flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50/70 dark:hover:bg-[#1B253D]/50 ${
                    idx > 0 ? 'border-t border-slate-100 dark:border-[#24304A]' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(u.uid)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <OxmiAvatar
                      name={u.fullName}
                      imageUrl={u.photoUrl}
                      size={48}
                      showStatus
                      isOnline={online}
                      showGradientRing={online}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                          @{u.username}
                        </p>
                        {!isMeRow && followsMe && (
                          <span className="shrink-0 rounded-md bg-[#7C3AED]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#7C3AED] dark:text-[#A78BFA]">
                            {iFollow ? 'Mutual' : 'Follows you'}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                        {u.fullName}
                      </p>
                      {u.bio && (
                        <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-[#64748B]">
                          {u.bio}
                        </p>
                      )}
                    </div>
                  </button>

                  {isMeRow ? (
                    <span className="shrink-0 rounded-xl bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-500 dark:bg-[#1B253D] dark:text-[#94A3B8]">
                      You
                    </span>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void toggleFollow(u.uid).catch((err) =>
                            showToast(
                              err instanceof Error ? err.message : 'Unable to update follow',
                              'error'
                            )
                          );
                        }}
                        className={`min-h-[34px] min-w-[82px] rounded-xl px-3.5 text-xs font-bold transition active:scale-95 ${
                          iFollow
                            ? 'border border-slate-200 bg-slate-100 text-slate-800 hover:bg-slate-200/70 dark:border-[#24304A] dark:bg-[#1B253D] dark:text-[#F8FAFC] dark:hover:bg-[#24304A]'
                            : 'oxmi-brand-gradient text-white shadow-sm shadow-[#7C3AED]/20 hover:opacity-95'
                        }`}
                      >
                        {iFollow ? 'Following' : followsMe ? 'Follow Back' : 'Follow'}
                      </button>
                      <button
                        type="button"
                        disabled={openingChatUid === u.uid}
                        aria-label={`Message ${u.fullName}`}
                        onClick={async () => {
                          setOpeningChatUid(u.uid);
                          try {
                            const chatId = await ensureConversation(u.uid);
                            if (chatId) onOpenChat(chatId, u.uid);
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Unable to open chat',
                              'error'
                            );
                          } finally {
                            setOpeningChatUid(null);
                          }
                        }}
                        className="flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#24304A] dark:bg-[#111827] dark:text-[#CBD5E1] dark:hover:bg-[#1B253D]"
                      >
                        {openingChatUid === u.uid ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
