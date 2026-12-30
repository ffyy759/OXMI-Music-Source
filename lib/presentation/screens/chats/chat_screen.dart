import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/widgets/empty_state_view.dart';
import '../../../core/widgets/online_badge.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../core/widgets/typing_indicator.dart';
import '../../../domain/entities/app_user.dart';
import '../../../domain/entities/chat_conversation.dart';
import '../../../domain/entities/chat_message.dart';
import '../../../domain/entities/chat_privacy_settings.dart';
import '../../../domain/entities/disappearing_mode.dart';
import '../../providers/app_providers.dart';
import '../../providers/chat_providers.dart';
import '../../providers/social_providers.dart';
import '../../widgets/chat_security_dialogs.dart';
import '../profile/profile_screen.dart';

/// Full-featured 1-to-1 real-time chat screen with:
/// - Instant Firestore message streaming & cursor pagination
/// - Snapchat-style disappearing messages (After viewing, 24h, 7d, 28d) deleted for both sides
/// - Quoted reply (swipe right or long-press) + tap-to-jump
/// - Edit message & "Edited" indicator
/// - Unsend (delete for everyone) & Delete for me
/// - Pin / Unpin message with sticky top banner
/// - Emoji reactions picker + reaction pills
/// - Chat lock (password-protected entry gate)
/// - Chat hide (password required to reveal via search bar)
/// - Ephemeral RTDB three-dot typing indicator & online status header
class ChatScreen extends ConsumerStatefulWidget {
  const ChatScreen({
    super.key,
    required this.chatId,
    required this.peerUser,
    this.initiallyUnlocked = false,
  });

  final String chatId;
  final AppUser peerUser;

  /// Set true when caller already verified the lock password before pushing.
  final bool initiallyUnlocked;

  @override
  ConsumerState<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends ConsumerState<ChatScreen>
    with WidgetsBindingObserver {
  final _messageController = TextEditingController();
  final _focusNode = FocusNode();
  final _scrollController = ScrollController();

  // Keys & highlight state for jumping to replied / pinned messages
  final Map<String, GlobalKey> _messageKeys = {};
  String? _highlightedMessageId;
  Timer? _highlightTimer;

  // Reply & edit composer modes
  ChatMessage? _replyingTo;
  ChatMessage? _editingMessage;

  // Snapchat-style "delete after viewing" tracking for THIS visit
  final Set<String> _viewedAfterViewMessageIds = {};
  final Set<String> _markedSeenIds = {};
  Future<void> _pendingSeenFuture = Future.value();
  bool _deletingAfterView = false;

  // Lock gate state for locked chats opened directly (e.g. via Profile/Notification)
  late bool _sessionUnlocked = widget.initiallyUnlocked;

  Timer? _typingStopTimer;
  bool _isSending = false;
  bool _isCurrentlyTyping = false;

  // Pagination state for older chat history
  final List<ChatMessage> _olderMessages = [];
  DocumentSnapshot<Map<String, dynamic>>? _olderCursor;
  bool _hasMoreHistory = true;
  bool _loadingOlder = false;
  StreamSubscription<List<ChatMessage>>? _latestSub;
  List<ChatMessage> _latestMessages = [];
  bool _initialLoaded = false;
  String? _streamError;

  // Cache provider refs safely for dispose()
  String? _myUid;
  late final _chatRepo = ref.read(chatRepositoryProvider);
  late final _notificationRepo = ref.read(notificationRepositoryProvider);
  late final _presenceRepo = ref.read(presenceRepositoryProvider);

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _myUid = ref.read(authUidProvider).asData?.value;
    _notificationRepo.setActiveChatId(widget.chatId);
    _notificationRepo.clearChatTrayNotification(widget.chatId);

    if (_myUid != null) {
      _chatRepo.markChatRead(
        chatId: widget.chatId,
        readerUid: _myUid!,
      );
      // Permanently delete expired 24h/7d/28d messages from Firestore on open
      // so cleanup works even if Cloud Functions are not yet deployed.
      _chatRepo.purgeExpiredMessages(chatId: widget.chatId);
    }

    _listenLatestMessages();
    _scrollController.addListener(_handleScrollForPagination);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Delete viewed "after viewing" messages for BOTH sides when app closes or backgrounds.
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.detached) {
      _flushViewedAfterViewMessages();
    }
  }

  Future<void> _flushViewedAfterViewMessages() async {
    if (_deletingAfterView || _viewedAfterViewMessageIds.isEmpty) return;
    _deletingAfterView = true;
    final idsToDelete = _viewedAfterViewMessageIds.toList();
    _viewedAfterViewMessageIds.clear();
    try {
      // Wait for markMessagesSeen write to finish so Firestore rules allow delete.
      await _pendingSeenFuture;
      await _chatRepo.deleteSeenAfterViewMessages(
        chatId: widget.chatId,
        messageIds: idsToDelete,
      );
    } finally {
      _deletingAfterView = false;
    }
  }

  void _processAfterViewMessages(List<ChatMessage> messages) {
    final uid = _myUid;
    if (uid == null) return;

    final newlySeenIds = <String>[];
    final previouslySeenLeftovers = <String>[];

    for (final msg in messages) {
      if (!msg.isAfterView || msg.senderId == uid || msg.isPending) continue;

      if (!msg.isReadBy(uid)) {
        // Recipient is viewing this message for the first time in this visit:
        // keep it visible until they leave this chat or close/background the app.
        if (_markedSeenIds.add(msg.id)) {
          newlySeenIds.add(msg.id);
        }
        _viewedAfterViewMessageIds.add(msg.id);
      } else if (!_viewedAfterViewMessageIds.contains(msg.id)) {
        // Already seen in an earlier session (e.g. app was force-killed before
        // cleanup completed): delete for BOTH sides immediately.
        previouslySeenLeftovers.add(msg.id);
      }
    }

    if (newlySeenIds.isNotEmpty) {
      final write = _chatRepo.markMessagesSeen(
        chatId: widget.chatId,
        readerUid: uid,
        messageIds: newlySeenIds,
      );
      _pendingSeenFuture = _pendingSeenFuture.then((_) => write).catchError((_) {});
    }
    if (previouslySeenLeftovers.isNotEmpty) {
      _chatRepo.deleteSeenAfterViewMessages(
        chatId: widget.chatId,
        messageIds: previouslySeenLeftovers,
      );
    }
  }

  void _listenLatestMessages() {
    _latestSub = _chatRepo
        .watchLatestMessages(
          widget.chatId,
          limit: AppConstants.messagesPageSize,
        )
        .listen(
      (messages) {
        if (!mounted) return;
        final previousTopId =
            _latestMessages.isNotEmpty ? _latestMessages.first.id : null;
        setState(() {
          _latestMessages = messages;
          _initialLoaded = true;
          _streamError = null;
          if (messages.length < AppConstants.messagesPageSize &&
              _olderMessages.isEmpty) {
            _hasMoreHistory = false;
          }
        });

        // Mark chat read when new peer message arrives while screen is open.
        if (_myUid != null &&
            messages.isNotEmpty &&
            messages.first.senderId != _myUid) {
          _chatRepo.markChatRead(
            chatId: widget.chatId,
            readerUid: _myUid!,
          );
        }

        // Only mark/delete after-view messages once chat is actually unlocked & visible.
        final privacy = ref.read(chatPrivacySettingsProvider).asData?.value ??
            ChatPrivacySettings.empty;
        if (!privacy.isLocked(widget.chatId) || _sessionUnlocked) {
          _processAfterViewMessages(messages);
        }

        // Auto-scroll to bottom (position 0 on reversed ListView) on new message.
        if (messages.isNotEmpty && messages.first.id != previousTopId) {
          if (_scrollController.hasClients && _scrollController.offset < 180) {
            _scrollController.animateTo(
              0,
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOut,
            );
          }
        }
      },
      onError: (Object err) {
        if (!mounted) return;
        setState(() {
          _streamError = err.toString();
          _initialLoaded = true;
        });
      },
    );
  }

  void _handleScrollForPagination() {
    if (!_scrollController.hasClients || _loadingOlder || !_hasMoreHistory) {
      return;
    }
    final max = _scrollController.position.maxScrollExtent;
    if (_scrollController.offset >= max - 220) {
      _loadOlderMessages();
    }
  }

  Future<void> _loadOlderMessages() async {
    if (_loadingOlder || !_hasMoreHistory) return;
    setState(() => _loadingOlder = true);

    try {
      DocumentSnapshot<Map<String, dynamic>>? cursor = _olderCursor;
      if (cursor == null && _latestMessages.isNotEmpty) {
        final oldestId = _latestMessages.last.id;
        final snap = await FirebaseFirestore.instance
            .collection(AppConstants.chatsCollection)
            .doc(widget.chatId)
            .collection(AppConstants.messagesSubcollection)
            .doc(oldestId)
            .get();
        if (!snap.exists) {
          setState(() {
            _hasMoreHistory = false;
            _loadingOlder = false;
          });
          return;
        }
        cursor = snap;
      }

      if (cursor == null) {
        setState(() {
          _hasMoreHistory = false;
          _loadingOlder = false;
        });
        return;
      }

      final page = await ref.read(chatRepositoryProvider).fetchOlderMessages(
            widget.chatId,
            startAfter: cursor,
            limit: AppConstants.messagesPageSize,
          );

      if (!mounted) return;
      final existingIds = {
        ..._latestMessages.map((m) => m.id),
        ..._olderMessages.map((m) => m.id),
      };
      final uniqueOlder =
          page.messages.where((m) => !existingIds.contains(m.id)).toList();

      setState(() {
        _olderMessages.addAll(uniqueOlder);
        _olderCursor = page.lastDocument;
        _hasMoreHistory = page.hasMore;
      });
    } catch (_) {
      // Quietly stop pagination on error so user can retry on next scroll.
    } finally {
      if (mounted) setState(() => _loadingOlder = false);
    }
  }

  void _onTypingChanged(String value) {
    final uid = _myUid;
    if (uid == null || _editingMessage != null) return;
    final blockedByMe = ref.read(isBlockedByMeProvider(widget.peerUser.uid));
    final blockedByPeer =
        ref.read(isBlockedByPeerProvider(widget.peerUser.uid)).asData?.value ??
            false;
    if (blockedByMe || blockedByPeer) return;

    final hasText = value.trim().isNotEmpty;
    if (hasText && !_isCurrentlyTyping) {
      _isCurrentlyTyping = true;
      _presenceRepo.setTyping(
        chatId: widget.chatId,
        uid: uid,
        isTyping: true,
      );
    }

    _typingStopTimer?.cancel();
    if (!hasText) {
      _stopTyping();
      return;
    }

    _typingStopTimer = Timer(
      const Duration(milliseconds: AppConstants.typingStopDelayMs),
      _stopTyping,
    );
  }

  void _stopTyping() {
    _typingStopTimer?.cancel();
    if (!_isCurrentlyTyping) return;
    _isCurrentlyTyping = false;
    final uid = _myUid;
    if (uid != null) {
      _presenceRepo.setTyping(
        chatId: widget.chatId,
        uid: uid,
        isTyping: false,
      );
    }
  }

  void _startReply(ChatMessage message) {
    if (message.isUnsent) return;
    setState(() {
      _editingMessage = null;
      _replyingTo = message;
    });
    _focusNode.requestFocus();
  }

  void _startEdit(ChatMessage message) {
    if (message.isUnsent || message.senderId != _myUid) return;
    setState(() {
      _replyingTo = null;
      _editingMessage = message;
      _messageController.text = message.text;
      _messageController.selection = TextSelection.fromPosition(
        TextPosition(offset: _messageController.text.length),
      );
    });
    _focusNode.requestFocus();
  }

  void _cancelComposerMode() {
    setState(() {
      if (_editingMessage != null) {
        _messageController.clear();
      }
      _replyingTo = null;
      _editingMessage = null;
    });
  }

  Future<void> _sendOrSaveMessage(AppUser livePeer) async {
    final text = _messageController.text.trim();
    if (text.isEmpty || _isSending) return;
    final blockedByMe = ref.read(isBlockedByMeProvider(widget.peerUser.uid));
    final blockedByPeer =
        ref.read(isBlockedByPeerProvider(widget.peerUser.uid)).asData?.value ??
            false;
    if (blockedByMe || blockedByPeer) {
      _showSnack(
        blockedByMe
            ? 'Unblock this user to send messages.'
            : 'You can no longer message this user.',
        isError: true,
      );
      return;
    }

    final currentUser = ref.read(currentUserProvider).asData?.value;
    if (currentUser == null) return;

    final editing = _editingMessage;
    final replying = _replyingTo;

    _messageController.clear();
    _stopTyping();
    setState(() {
      _isSending = true;
      _editingMessage = null;
      _replyingTo = null;
    });

    try {
      if (editing != null) {
        if (text == editing.text.trim()) {
          return;
        }
        await ref.read(chatRepositoryProvider).editMessage(
              chatId: widget.chatId,
              messageId: editing.id,
              newText: text,
            );
      } else {
        final replySenderName = replying == null
            ? null
            : (replying.senderId == currentUser.uid
                ? currentUser.fullName
                : livePeer.fullName);

        final activeMode =
            ref.read(chatConversationProvider(widget.chatId)).asData?.value?.disappearingMode ??
                DisappearingMode.days28;

        await _chatRepo.sendMessage(
          chatId: widget.chatId,
          sender: currentUser,
          recipient: livePeer,
          text: text,
          disappearingMode: activeMode,
          replyTo: replying,
          replyToSenderName: replySenderName,
        );
        if (_scrollController.hasClients) {
          _scrollController.animateTo(
            0,
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOut,
          );
        }
      }
    } on AppException catch (e) {
      if (mounted) {
        _messageController.text = text;
        setState(() {
          _editingMessage = editing;
          _replyingTo = replying;
        });
        _showSnack(e.message, isError: true);
      }
    } finally {
      if (mounted) setState(() => _isSending = false);
    }
  }

  Future<void> _toggleReaction(ChatMessage message, String emoji) async {
    final uid = _myUid;
    if (uid == null || message.isUnsent) return;
    try {
      await ref.read(chatRepositoryProvider).toggleReaction(
            chatId: widget.chatId,
            messageId: message.id,
            uid: uid,
            emoji: emoji,
            currentEmoji: message.reactionBy(uid),
          );
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _confirmUnsend(ChatMessage message) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.darkSurface,
        title: const Text('Unsend Message?'),
        content: const Text(
          'This message will be removed for everyone in this chat.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text(
              'Unsend',
              style: TextStyle(color: AppColors.errorRed),
            ),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      await ref.read(chatRepositoryProvider).unsendMessage(
            chatId: widget.chatId,
            messageId: message.id,
          );
      if (_editingMessage?.id == message.id) _cancelComposerMode();
      if (_replyingTo?.id == message.id) _cancelComposerMode();
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _confirmDeleteForMe(ChatMessage message) async {
    final uid = _myUid;
    if (uid == null) return;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.darkSurface,
        title: const Text('Delete for you?'),
        content: const Text(
          'This message will only be deleted from your view. The other person can still see it.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text(
              'Delete for me',
              style: TextStyle(color: AppColors.errorRed),
            ),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      await ref.read(chatRepositoryProvider).deleteMessageForMe(
            chatId: widget.chatId,
            messageId: message.id,
            uid: uid,
          );
      if (_replyingTo?.id == message.id) _cancelComposerMode();
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _pinOrUnpin(
    ChatMessage message,
    bool currentlyPinned,
    AppUser livePeer,
  ) async {
    final currentUser = ref.read(currentUserProvider).asData?.value;
    if (currentUser == null) return;

    try {
      final repo = ref.read(chatRepositoryProvider);
      if (currentlyPinned) {
        await repo.unpinMessage(chatId: widget.chatId);
        if (mounted) _showSnack('Message unpinned');
      } else {
        final senderName = message.senderId == currentUser.uid
            ? currentUser.fullName
            : livePeer.fullName;
        await repo.pinMessage(
          chatId: widget.chatId,
          message: message,
          senderName: senderName,
          pinnedByUid: currentUser.uid,
        );
        if (mounted) _showSnack('Message pinned');
      }
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  void _jumpToMessage(String messageId) {
    final key = _messageKeys[messageId];
    final ctx = key?.currentContext;
    if (ctx != null) {
      Scrollable.ensureVisible(
        ctx,
        duration: const Duration(milliseconds: 350),
        curve: Curves.easeInOut,
        alignment: 0.45,
      );
      _highlightTimer?.cancel();
      setState(() => _highlightedMessageId = messageId);
      _highlightTimer = Timer(const Duration(milliseconds: 1600), () {
        if (mounted) setState(() => _highlightedMessageId = null);
      });
    } else {
      _showSnack('Scroll up to load the older message.');
    }
  }

  void _showMessageActions(
    ChatMessage message,
    bool isMine,
    bool isPinned,
    AppUser livePeer,
  ) {
    final myReaction = _myUid != null ? message.reactionBy(_myUid!) : null;
    HapticFeedback.lightImpact();

    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.darkSurface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 14),
                  decoration: BoxDecoration(
                    color: AppColors.darkBorder,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              // Quick emoji reaction picker bar
              if (!message.isUnsent) ...[
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                  margin: const EdgeInsets.only(bottom: 10),
                  decoration: BoxDecoration(
                    color: AppColors.darkCard,
                    borderRadius: BorderRadius.circular(28),
                    border: Border.all(color: AppColors.darkBorder),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceAround,
                    children: AppConstants.quickReactions.map((emoji) {
                      final selected = myReaction == emoji;
                      return InkWell(
                        borderRadius: BorderRadius.circular(24),
                        onTap: () {
                          Navigator.pop(ctx);
                          _toggleReaction(message, emoji);
                        },
                        child: Container(
                          padding: const EdgeInsets.all(6),
                          decoration: selected
                              ? BoxDecoration(
                                  color: AppColors.primaryPurple
                                      .withValues(alpha: 0.28),
                                  shape: BoxShape.circle,
                                )
                              : null,
                          child: Text(
                            emoji,
                            style: const TextStyle(fontSize: 23),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
              ],
              if (!message.isUnsent)
                _ActionSheetTile(
                  icon: Icons.reply_rounded,
                  label: 'Reply',
                  onTap: () {
                    Navigator.pop(ctx);
                    _startReply(message);
                  },
                ),
              if (!message.isUnsent)
                _ActionSheetTile(
                  icon: Icons.copy_rounded,
                  label: 'Copy Text',
                  onTap: () {
                    Navigator.pop(ctx);
                    Clipboard.setData(ClipboardData(text: message.text));
                    _showSnack('Copied to clipboard');
                  },
                ),
              if (!message.isUnsent)
                _ActionSheetTile(
                  icon: isPinned
                      ? Icons.push_pin_outlined
                      : Icons.push_pin_rounded,
                  label: isPinned ? 'Unpin Message' : 'Pin Message',
                  onTap: () {
                    Navigator.pop(ctx);
                    _pinOrUnpin(message, isPinned, livePeer);
                  },
                ),
              if (isMine && !message.isUnsent)
                _ActionSheetTile(
                  icon: Icons.edit_rounded,
                  label: 'Edit Message',
                  onTap: () {
                    Navigator.pop(ctx);
                    _startEdit(message);
                  },
                ),
              if (isMine && !message.isUnsent)
                _ActionSheetTile(
                  icon: Icons.undo_rounded,
                  label: 'Unsend for Everyone',
                  color: AppColors.warningAmber,
                  onTap: () {
                    Navigator.pop(ctx);
                    _confirmUnsend(message);
                  },
                ),
              _ActionSheetTile(
                icon: Icons.delete_outline_rounded,
                label: 'Delete for Me',
                color: AppColors.errorRed,
                onTap: () {
                  Navigator.pop(ctx);
                  _confirmDeleteForMe(message);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _handleLockToggle(ChatPrivacySettings privacy) async {
    final uid = _myUid;
    if (uid == null) return;

    final isLocked = privacy.isLocked(widget.chatId);
    final repo = ref.read(chatPrivacyRepositoryProvider);

    try {
      if (isLocked) {
        final verified = await showVerifyChatPasswordDialog(
          context,
          title: 'Remove Chat Lock',
          subtitle: 'Enter your current lock password to unlock this chat.',
          verify: (pw) => privacy.verifyLockPassword(widget.chatId, pw),
          confirmLabel: 'Remove Lock',
          icon: Icons.lock_open_rounded,
        );
        if (!verified) return;
        await repo.unlockChat(uid: uid, chatId: widget.chatId);
        if (mounted) _showSnack('Chat lock removed');
      } else {
        final password = await showSetChatPasswordDialog(
          context,
          title: 'Lock This Chat',
          subtitle:
              'Set a password required to open this chat. Message previews will be hidden from the chat list.',
          confirmLabel: 'Lock Chat',
          icon: Icons.lock_outline_rounded,
        );
        if (password == null) return;
        await repo.lockChat(
          uid: uid,
          chatId: widget.chatId,
          password: password,
        );
        if (mounted) {
          setState(() => _sessionUnlocked = true);
          _showSnack('Chat locked successfully');
        }
      }
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _handleChangeLockPassword(ChatPrivacySettings privacy) async {
    final uid = _myUid;
    if (uid == null) return;

    final verified = await showVerifyChatPasswordDialog(
      context,
      title: 'Verify Current Password',
      subtitle: 'Enter your current lock password before setting a new one.',
      verify: (pw) => privacy.verifyLockPassword(widget.chatId, pw),
      confirmLabel: 'Continue',
      icon: Icons.lock_reset_rounded,
    );
    if (!verified || !mounted) return;

    final newPassword = await showSetChatPasswordDialog(
      context,
      title: 'New Lock Password',
      subtitle: 'Choose a new password for this chat.',
      confirmLabel: 'Update',
      icon: Icons.lock_reset_rounded,
    );
    if (newPassword == null) return;

    try {
      await ref.read(chatPrivacyRepositoryProvider).lockChat(
            uid: uid,
            chatId: widget.chatId,
            password: newPassword,
          );
      if (mounted) _showSnack('Chat lock password updated');
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _handleHideToggle(ChatPrivacySettings privacy) async {
    final uid = _myUid;
    if (uid == null) return;
    if (privacy.isHidden(widget.chatId) ||
        privacy.isUserHidden(widget.peerUser.uid, currentUid: uid)) {
      return;
    }

    final repo = ref.read(chatPrivacyRepositoryProvider);
    try {
      final password = await showSetChatPasswordDialog(
        context,
        title: 'Hide This Profile',
        subtitle:
            'Set a secret password to hide this profile everywhere on your phone. Type this password in Search to open the profile directly. Press back to hide it again.',
        confirmLabel: 'Hide',
        icon: Icons.visibility_off_rounded,
      );
      if (password == null) return;
      if (privacy
          .matchingHiddenUserIds(password, currentUid: uid)
          .isNotEmpty) {
        if (mounted) {
          _showSnack(
            'This password is already used for another hidden profile. Choose a unique one.',
            isError: true,
          );
        }
        return;
      }
      await repo.hideChat(
        uid: uid,
        chatId: widget.chatId,
        peerUid: widget.peerUser.uid,
        password: password,
      );
      if (mounted) {
        _showSnack('Profile hidden everywhere on your phone.');
        Navigator.of(context).popUntil((route) => route.isFirst);
      }
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _handleToggleBlock(
    AppUser livePeer,
    bool currentlyBlocked,
  ) async {
    final uid = _myUid;
    if (uid == null) return;

    final repo = ref.read(chatPrivacyRepositoryProvider);
    if (currentlyBlocked) {
      try {
        await repo.unblockUser(uid: uid, targetUid: livePeer.uid);
        if (mounted) _showSnack('${livePeer.fullName} has been unblocked');
      } on AppException catch (e) {
        if (mounted) _showSnack(e.message, isError: true);
      }
      return;
    }

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: AppColors.darkSurface,
        title: Text('Block ${livePeer.fullName}?'),
        content: const Text(
          'They will not be able to message or follow you until you unblock them.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text(
              'Block',
              style: TextStyle(color: AppColors.errorRed),
            ),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    try {
      _stopTyping();
      await repo.blockUser(uid: uid, targetUid: livePeer.uid);
      try {
        await ref.read(socialRepositoryProvider).unfollowUser(
              currentUid: uid,
              targetUid: livePeer.uid,
            );
      } catch (_) {}
      if (mounted) _showSnack('${livePeer.fullName} has been blocked');
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  Future<void> _showDisappearingModeSheet(DisappearingMode currentMode) async {
    final uid = _myUid;
    if (uid == null) return;

    final selected = await showModalBottomSheet<DisappearingMode>(
      context: context,
      backgroundColor: AppColors.darkSurface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  margin: const EdgeInsets.only(bottom: 14),
                  decoration: BoxDecoration(
                    color: AppColors.darkBorder,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 8),
                child: Row(
                  children: [
                    Icon(
                      Icons.timer_outlined,
                      color: AppColors.softBlue,
                      size: 22,
                    ),
                    SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Disappearing Messages',
                            style: TextStyle(
                              color: AppColors.darkTextPrimary,
                              fontSize: 17,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          SizedBox(height: 2),
                          Text(
                            'Applies to new messages for both sides.',
                            style: TextStyle(
                              color: AppColors.darkTextSecondary,
                              fontSize: 12.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              for (final mode in DisappearingMode.values)
                Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  decoration: BoxDecoration(
                    color: mode == currentMode
                        ? AppColors.primaryPurple.withValues(alpha: 0.16)
                        : AppColors.darkCard,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(
                      color: mode == currentMode
                          ? AppColors.softBlue
                          : AppColors.darkBorder,
                    ),
                  ),
                  child: ListTile(
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(16),
                    ),
                    leading: Icon(
                      mode == DisappearingMode.afterView
                          ? Icons.visibility_off_rounded
                          : Icons.timer_rounded,
                      color: mode == currentMode
                          ? AppColors.softBlue
                          : AppColors.darkTextSecondary,
                    ),
                    title: Text(
                      mode.label,
                      style: TextStyle(
                        color: AppColors.darkTextPrimary,
                        fontWeight: mode == currentMode
                            ? FontWeight.w700
                            : FontWeight.w600,
                      ),
                    ),
                    subtitle: Text(
                      mode.description,
                      style: const TextStyle(
                        color: AppColors.darkTextSecondary,
                        fontSize: 12,
                      ),
                    ),
                    trailing: mode == currentMode
                        ? const Icon(
                            Icons.check_circle_rounded,
                            color: AppColors.softBlue,
                          )
                        : null,
                    onTap: () => Navigator.pop(ctx, mode),
                  ),
                ),
            ],
          ),
        ),
      ),
    );

    if (selected == null || selected == currentMode) return;

    try {
      await _chatRepo.updateDisappearingMode(
        chatId: widget.chatId,
        mode: selected,
        updatedByUid: uid,
      );
      if (mounted) {
        _showSnack('Disappearing messages set to: ${selected.label}');
      }
    } on AppException catch (e) {
      if (mounted) _showSnack(e.message, isError: true);
    }
  }

  void _showSnack(String message, {bool isError = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: isError ? AppColors.errorRed : AppColors.darkCardElevated,
      ),
    );
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _flushViewedAfterViewMessages();
    _stopTyping();
    _typingStopTimer?.cancel();
    _highlightTimer?.cancel();
    _latestSub?.cancel();
    _scrollController.dispose();
    _messageController.dispose();
    _focusNode.dispose();
    _notificationRepo.setActiveChatId(null);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final livePeer =
        ref.watch(userProfileProvider(widget.peerUser.uid)).asData?.value ??
            widget.peerUser;
    final currentUser = ref.watch(currentUserProvider).asData?.value;
    final presence =
        ref.watch(userPresenceProvider(widget.peerUser.uid)).asData?.value;
    final isPeerOnline = presence?.isOnline ?? false;
    final isPeerTyping = ref
            .watch(
              peerTypingProvider(
                (chatId: widget.chatId, peerUid: widget.peerUser.uid),
              ),
            )
            .asData
            ?.value ??
        false;
    final privacy = ref.watch(chatPrivacySettingsProvider).asData?.value ??
        ChatPrivacySettings.empty;
    final conversation =
        ref.watch(chatConversationProvider(widget.chatId)).asData?.value;

    final isLocked = privacy.isLocked(widget.chatId);
    final isHidden = privacy.isHidden(widget.chatId) ||
        privacy.isUserHidden(widget.peerUser.uid, currentUid: _myUid);
    final isBlockedByMe = ref.watch(isBlockedByMeProvider(widget.peerUser.uid));
    final isBlockedByPeer =
        ref.watch(isBlockedByPeerProvider(widget.peerUser.uid)).asData?.value ??
            false;
    final disappearingMode =
        conversation?.disappearingMode ?? DisappearingMode.days28;

    // Protect locked chats if opened directly (e.g., from notification or profile).
    if (isLocked && !_sessionUnlocked) {
      return _LockedChatGate(
        peerName: livePeer.fullName,
        peerPhotoUrl: livePeer.photoUrl,
        onVerify: (password) =>
            privacy.verifyLockPassword(widget.chatId, password),
        onUnlocked: () {
          setState(() => _sessionUnlocked = true);
          _processAfterViewMessages(_latestMessages);
        },
      );
    }

    // Combine latest real-time stream + older paginated history without dupes
    // and filter out messages deleted for the current user.
    final seenIds = <String>{};
    final allMessages = <ChatMessage>[];
    for (final msg in [..._latestMessages, ..._olderMessages]) {
      if (_myUid != null && msg.isDeletedFor(_myUid!)) continue;
      if (seenIds.add(msg.id)) allMessages.add(msg);
    }

    final pinned = conversation?.pinnedMessage;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        backgroundColor: AppColors.darkNavy,
        title: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () {
            Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => ProfileScreen(
                  uid: livePeer.uid,
                  openedViaHiddenPassword: isHidden,
                ),
              ),
            );
          },
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
            child: Row(
              children: [
                OxmiAvatar(
                  name: livePeer.fullName,
                  imageUrl: livePeer.photoUrl,
                  radius: 19,
                  showStatus: !isBlockedByMe && !isBlockedByPeer,
                  isOnline: isPeerOnline,
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Flexible(
                            child: Text(
                              livePeer.fullName,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: AppColors.darkTextPrimary,
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          if (isLocked) ...[
                            const SizedBox(width: 6),
                            const Icon(
                              Icons.lock_rounded,
                              size: 13.5,
                              color: AppColors.softBlue,
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 1),
                      isBlockedByMe
                          ? const Text(
                              'Blocked',
                              style: TextStyle(
                                color: AppColors.errorRed,
                                fontSize: 11.5,
                                fontWeight: FontWeight.w600,
                              ),
                            )
                          : isBlockedByPeer
                              ? const Text(
                                  'Unavailable',
                                  style: TextStyle(
                                    color: AppColors.darkTextMuted,
                                    fontSize: 11.5,
                                  ),
                                )
                              : isPeerTyping
                                  ? const TypingIndicator(compact: true)
                                  : OnlineStatusPill(
                                      isOnline: isPeerOnline,
                                      label: isPeerOnline
                                          ? 'Online'
                                          : DateFormatter.formatLastSeen(
                                              presence?.lastSeen,
                                            ),
                                    ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        actions: [
          IconButton(
            tooltip: 'Disappearing messages (${disappearingMode.label})',
            onPressed: () => _showDisappearingModeSheet(disappearingMode),
            icon: Icon(
              disappearingMode == DisappearingMode.afterView
                  ? Icons.visibility_off_rounded
                  : Icons.timer_outlined,
              size: 21,
              color: disappearingMode != DisappearingMode.days28
                  ? AppColors.softBlue
                  : AppColors.darkTextSecondary,
            ),
          ),
          PopupMenuButton<String>(
            color: AppColors.darkSurface,
            tooltip: 'Chat privacy options',
            onSelected: (value) {
              switch (value) {
                case 'disappearing':
                  _showDisappearingModeSheet(disappearingMode);
                case 'lock_toggle':
                  _handleLockToggle(privacy);
                case 'change_lock':
                  _handleChangeLockPassword(privacy);
                case 'hide_toggle':
                  _handleHideToggle(privacy);
                case 'block_toggle':
                  _handleToggleBlock(livePeer, isBlockedByMe);
                case 'profile':
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => ProfileScreen(
                        uid: livePeer.uid,
                        openedViaHiddenPassword: isHidden,
                      ),
                    ),
                  );
              }
            },
            itemBuilder: (ctx) => [
              PopupMenuItem(
                value: 'disappearing',
                child: Row(
                  children: [
                    const Icon(
                      Icons.timer_outlined,
                      size: 19,
                      color: AppColors.cyanGlow,
                    ),
                    const SizedBox(width: 10),
                    Text('Disappearing (${disappearingMode.shortLabel})'),
                  ],
                ),
              ),
              PopupMenuItem(
                value: 'profile',
                child: const Row(
                  children: [
                    Icon(Icons.person_outline_rounded, size: 19),
                    SizedBox(width: 10),
                    Text('View Profile'),
                  ],
                ),
              ),
              PopupMenuItem(
                value: 'lock_toggle',
                child: Row(
                  children: [
                    Icon(
                      isLocked ? Icons.lock_open_rounded : Icons.lock_outline_rounded,
                      size: 19,
                      color: AppColors.softBlue,
                    ),
                    const SizedBox(width: 10),
                    Text(isLocked ? 'Unlock / Remove Lock' : 'Lock Chat'),
                  ],
                ),
              ),
              if (isLocked)
                const PopupMenuItem(
                  value: 'change_lock',
                  child: Row(
                    children: [
                      Icon(Icons.lock_reset_rounded, size: 19),
                      SizedBox(width: 10),
                      Text('Change Lock Password'),
                    ],
                  ),
                ),
              if (!isHidden)
                const PopupMenuItem(
                  value: 'hide_toggle',
                  child: Row(
                    children: [
                      Icon(
                        Icons.visibility_off_rounded,
                        size: 19,
                        color: AppColors.primaryPurple,
                      ),
                      SizedBox(width: 10),
                      Text('Hide Profile'),
                    ],
                  ),
                ),
              PopupMenuItem(
                value: 'block_toggle',
                child: Row(
                  children: [
                    Icon(
                      isBlockedByMe
                          ? Icons.lock_open_rounded
                          : Icons.block_rounded,
                      size: 19,
                      color: isBlockedByMe
                          ? AppColors.softBlue
                          : AppColors.errorRed,
                    ),
                    const SizedBox(width: 10),
                    Text(
                      isBlockedByMe ? 'Unblock User' : 'Block User',
                      style: TextStyle(
                        color: isBlockedByMe
                            ? AppColors.softBlue
                            : AppColors.errorRed,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
      body: Column(
        children: [
          const Divider(height: 1, color: AppColors.darkBorder),

          // Active Snapchat-style disappearing messages banner
          if (disappearingMode != DisappearingMode.days28)
            _DisappearingModeBanner(
              mode: disappearingMode,
              onTap: () => _showDisappearingModeSheet(disappearingMode),
            ),

          // Pinned message sticky banner
          if (pinned != null)
            _PinnedMessageBanner(
              pinned: pinned,
              onTap: () => _jumpToMessage(pinned.messageId),
              onUnpin: () async {
                try {
                  await ref
                      .read(chatRepositoryProvider)
                      .unpinMessage(chatId: widget.chatId);
                } on AppException catch (e) {
                  if (mounted) _showSnack(e.message, isError: true);
                }
              },
            ),

          Expanded(
            child: !_initialLoaded
                ? const Center(child: CircularProgressIndicator())
                : _streamError != null
                    ? EmptyStateView(
                        icon: Icons.cloud_off_rounded,
                        title: 'Could not load messages',
                        subtitle: _streamError!,
                      )
                    : allMessages.isEmpty
                        ? EmptyStateView(
                            icon: Icons.waving_hand_outlined,
                            title: 'Say hello to ${livePeer.fullName}',
                            subtitle:
                                'Send a message to start your private conversation.',
                          )
                        : ListView.builder(
                            controller: _scrollController,
                            reverse: true,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 12,
                              vertical: 12,
                            ),
                            itemCount: allMessages.length +
                                (isPeerTyping ? 1 : 0) +
                                (_loadingOlder ? 1 : 0),
                            itemBuilder: (context, index) {
                              var cursor = index;
                              if (isPeerTyping) {
                                if (cursor == 0) return const TypingBubble();
                                cursor -= 1;
                              }

                              if (cursor == allMessages.length) {
                                return const Padding(
                                  padding: EdgeInsets.symmetric(vertical: 12),
                                  child: Center(
                                    child: SizedBox(
                                      width: 20,
                                      height: 20,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                      ),
                                    ),
                                  ),
                                );
                              }

                              final message = allMessages[cursor];
                              final isMine = message.senderId == _myUid;
                              final isPinned = pinned?.messageId == message.id;
                              final olderMsg = cursor + 1 < allMessages.length
                                  ? allMessages[cursor + 1]
                                  : null;

                              final showDayHeader = message.createdAt != null &&
                                  (olderMsg?.createdAt == null ||
                                      !DateFormatter.isSameDay(
                                        message.createdAt!,
                                        olderMsg!.createdAt!,
                                      ));

                              final itemKey = _messageKeys.putIfAbsent(
                                message.id,
                                GlobalKey.new,
                              );

                              return Column(
                                key: itemKey,
                                children: [
                                  if (showDayHeader)
                                    _DayHeaderChip(date: message.createdAt!),
                                  _SwipeToReplyWrapper(
                                    messageId: message.id,
                                    enabled: !message.isUnsent,
                                    onReply: () => _startReply(message),
                                    child: _MessageBubble(
                                      message: message,
                                      isMine: isMine,
                                      isPinned: isPinned,
                                      isHighlighted:
                                          _highlightedMessageId == message.id,
                                      myUid: _myUid ?? '',
                                      onLongPress: () => _showMessageActions(
                                        message,
                                        isMine,
                                        isPinned,
                                        livePeer,
                                      ),
                                      onDoubleTap: message.isUnsent
                                          ? null
                                          : () => _toggleReaction(message, '❤️'),
                                      onTapReplyPreview: message.hasReply
                                          ? () => _jumpToMessage(
                                                message.replyToMessageId!,
                                              )
                                          : null,
                                      onTapReaction: (emoji) =>
                                          _toggleReaction(message, emoji),
                                    ),
                                  ),
                                ],
                              );
                            },
                          ),
          ),

          // Reply / Edit banner + message composer bar (or blocked notice)
          Container(
            decoration: const BoxDecoration(
              color: AppColors.darkNavy,
              border: Border(top: BorderSide(color: AppColors.darkBorder)),
            ),
            child: SafeArea(
              top: false,
              child: isBlockedByMe
                  ? Padding(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 14,
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.block_rounded,
                            color: AppColors.errorRed,
                            size: 20,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              'You blocked ${livePeer.fullName}. Unblock to send messages.',
                              style: const TextStyle(
                                color: AppColors.darkTextSecondary,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          TextButton(
                            onPressed: () =>
                                _handleToggleBlock(livePeer, true),
                            child: const Text(
                              'Unblock',
                              style: TextStyle(
                                color: AppColors.softBlue,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                    )
                  : isBlockedByPeer
                      ? const Padding(
                          padding: EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 16,
                          ),
                          child: Text(
                            'You can no longer message this user.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: AppColors.darkTextMuted,
                              fontSize: 13.5,
                            ),
                          ),
                        )
                      : Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (_replyingTo != null)
                    _ComposerContextBanner(
                      icon: Icons.reply_rounded,
                      title: _replyingTo!.senderId == currentUser?.uid
                          ? 'Replying to yourself'
                          : 'Replying to ${livePeer.fullName}',
                      preview: _replyingTo!.text,
                      accentColor: AppColors.softBlue,
                      onCancel: _cancelComposerMode,
                    ),
                  if (_editingMessage != null)
                    _ComposerContextBanner(
                      icon: Icons.edit_rounded,
                      title: 'Editing message',
                      preview: _editingMessage!.text,
                      accentColor: AppColors.primaryPurple,
                      onCancel: _cancelComposerMode,
                    ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Expanded(
                          child: Container(
                            decoration: BoxDecoration(
                              color: AppColors.darkCard,
                              borderRadius: BorderRadius.circular(24),
                              border: Border.all(
                                color: _editingMessage != null
                                    ? AppColors.primaryPurple
                                    : AppColors.darkBorder,
                              ),
                            ),
                            child: TextField(
                              controller: _messageController,
                              focusNode: _focusNode,
                              onChanged: _onTypingChanged,
                              minLines: 1,
                              maxLines: 5,
                              maxLength: AppConstants.maxMessageLength,
                              textCapitalization: TextCapitalization.sentences,
                              textInputAction: TextInputAction.send,
                              onSubmitted: (_) => _sendOrSaveMessage(livePeer),
                              style: const TextStyle(
                                color: AppColors.darkTextPrimary,
                                fontSize: 15,
                              ),
                              decoration: InputDecoration(
                                hintText: _editingMessage != null
                                    ? 'Edit message...'
                                    : 'Message...',
                                counterText: '',
                                border: InputBorder.none,
                                enabledBorder: InputBorder.none,
                                focusedBorder: InputBorder.none,
                                contentPadding: const EdgeInsets.symmetric(
                                  horizontal: 18,
                                  vertical: 11,
                                ),
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        GestureDetector(
                          onTap: () => _sendOrSaveMessage(livePeer),
                          child: Container(
                            width: 46,
                            height: 46,
                            decoration: const BoxDecoration(
                              gradient: AppColors.brandGradient,
                              shape: BoxShape.circle,
                            ),
                            child: _isSending
                                ? const Padding(
                                    padding: EdgeInsets.all(13),
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : Icon(
                                    _editingMessage != null
                                        ? Icons.check_rounded
                                        : Icons.send_rounded,
                                    color: Colors.white,
                                    size: 21,
                                  ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LockedChatGate extends StatefulWidget {
  const _LockedChatGate({
    required this.peerName,
    required this.peerPhotoUrl,
    required this.onVerify,
    required this.onUnlocked,
  });

  final String peerName;
  final String peerPhotoUrl;
  final bool Function(String password) onVerify;
  final VoidCallback onUnlocked;

  @override
  State<_LockedChatGate> createState() => _LockedChatGateState();
}

class _LockedChatGateState extends State<_LockedChatGate> {
  final _controller = TextEditingController();
  bool _obscure = true;
  String? _error;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _tryUnlock() {
    final val = _controller.text.trim();
    if (val.isEmpty) {
      setState(() => _error = 'Enter password to unlock chat.');
      return;
    }
    if (widget.onVerify(val)) {
      widget.onUnlocked();
    } else {
      setState(() => _error = 'Incorrect password. Please try again.');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: AppColors.darkNavy,
        title: const Text('Locked Chat'),
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(28),
          child: Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: AppColors.darkCard,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: AppColors.darkBorder),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Stack(
                  alignment: Alignment.bottomRight,
                  children: [
                    OxmiAvatar(
                      name: widget.peerName,
                      imageUrl: widget.peerPhotoUrl,
                      radius: 36,
                      showGradientRing: true,
                    ),
                    Container(
                      padding: const EdgeInsets.all(5),
                      decoration: BoxDecoration(
                        gradient: AppColors.brandGradient,
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: AppColors.darkCard,
                          width: 2,
                        ),
                      ),
                      child: const Icon(
                        Icons.lock_rounded,
                        size: 14,
                        color: Colors.white,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                Text(
                  widget.peerName,
                  style: const TextStyle(
                    color: AppColors.darkTextPrimary,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'This chat is locked. Enter your password to continue.',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: AppColors.darkTextSecondary,
                    fontSize: 13,
                  ),
                ),
                const SizedBox(height: 20),
                TextField(
                  controller: _controller,
                  obscureText: _obscure,
                  autofocus: true,
                  onChanged: (_) {
                    if (_error != null) setState(() => _error = null);
                  },
                  onSubmitted: (_) => _tryUnlock(),
                  style: const TextStyle(color: AppColors.darkTextPrimary),
                  decoration: InputDecoration(
                    labelText: 'Chat Lock Password',
                    errorText: _error,
                    prefixIcon: const Icon(Icons.key_rounded, size: 19),
                    suffixIcon: IconButton(
                      onPressed: () => setState(() => _obscure = !_obscure),
                      icon: Icon(
                        _obscure
                            ? Icons.visibility_off_outlined
                            : Icons.visibility_outlined,
                        size: 19,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: _tryUnlock,
                    icon: const Icon(Icons.lock_open_rounded, size: 18),
                    label: const Text('Unlock Chat'),
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.primaryPurple,
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _PinnedMessageBanner extends StatelessWidget {
  const _PinnedMessageBanner({
    required this.pinned,
    required this.onTap,
    required this.onUnpin,
  });

  final PinnedMessageInfo pinned;
  final VoidCallback onTap;
  final VoidCallback onUnpin;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.darkSurface,
      child: InkWell(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.fromLTRB(14, 9, 6, 9),
          decoration: const BoxDecoration(
            border: Border(
              bottom: BorderSide(color: AppColors.darkBorder),
              left: BorderSide(color: AppColors.softBlue, width: 3.5),
            ),
          ),
          child: Row(
            children: [
              const Icon(
                Icons.push_pin_rounded,
                size: 16,
                color: AppColors.softBlue,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Pinned • ${pinned.senderName}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: AppColors.softBlue,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 1),
                    Text(
                      pinned.text,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: AppColors.darkTextPrimary,
                        fontSize: 12.8,
                      ),
                    ),
                  ],
                ),
              ),
              IconButton(
                tooltip: 'Unpin message',
                onPressed: onUnpin,
                icon: const Icon(
                  Icons.close_rounded,
                  size: 18,
                  color: AppColors.darkTextMuted,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ComposerContextBanner extends StatelessWidget {
  const _ComposerContextBanner({
    required this.icon,
    required this.title,
    required this.preview,
    required this.accentColor,
    required this.onCancel,
  });

  final IconData icon;
  final String title;
  final String preview;
  final Color accentColor;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 8, 6, 8),
      decoration: BoxDecoration(
        color: AppColors.darkSurface,
        border: Border(
          bottom: const BorderSide(color: AppColors.darkBorder),
          left: BorderSide(color: accentColor, width: 3.5),
        ),
      ),
      child: Row(
        children: [
          Icon(icon, size: 17, color: accentColor),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: accentColor,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  preview,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppColors.darkTextSecondary,
                    fontSize: 12.5,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            onPressed: onCancel,
            icon: const Icon(
              Icons.close_rounded,
              size: 18,
              color: AppColors.darkTextMuted,
            ),
          ),
        ],
      ),
    );
  }
}

class _SwipeToReplyWrapper extends StatelessWidget {
  const _SwipeToReplyWrapper({
    required this.messageId,
    required this.enabled,
    required this.onReply,
    required this.child,
  });

  final String messageId;
  final bool enabled;
  final VoidCallback onReply;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    if (!enabled) return child;
    return Dismissible(
      key: ValueKey('swipe_$messageId'),
      direction: DismissDirection.startToEnd,
      dismissThresholds: const {DismissDirection.startToEnd: 0.18},
      confirmDismiss: (_) async {
        HapticFeedback.selectionClick();
        onReply();
        return false;
      },
      background: Container(
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.only(left: 18),
        child: Container(
          padding: const EdgeInsets.all(7),
          decoration: BoxDecoration(
            color: AppColors.darkCardElevated,
            shape: BoxShape.circle,
            border: Border.all(color: AppColors.darkBorder),
          ),
          child: const Icon(
            Icons.reply_rounded,
            size: 16,
            color: AppColors.softBlue,
          ),
        ),
      ),
      child: child,
    );
  }
}

class _ActionSheetTile extends StatelessWidget {
  const _ActionSheetTile({
    required this.icon,
    required this.label,
    required this.onTap,
    this.color,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final fg = color ?? AppColors.darkTextPrimary;
    return ListTile(
      dense: true,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      leading: Icon(icon, size: 21, color: color ?? AppColors.softBlue),
      title: Text(
        label,
        style: TextStyle(
          color: fg,
          fontSize: 15,
          fontWeight: FontWeight.w500,
        ),
      ),
      onTap: onTap,
    );
  }
}

class _DayHeaderChip extends StatelessWidget {
  const _DayHeaderChip({required this.date});

  final DateTime date;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Center(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
          decoration: BoxDecoration(
            color: AppColors.darkCard,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppColors.darkBorder),
          ),
          child: Text(
            DateFormatter.formatDayHeader(date),
            style: const TextStyle(
              color: AppColors.darkTextSecondary,
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
      ),
    );
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({
    required this.message,
    required this.isMine,
    required this.isPinned,
    required this.isHighlighted,
    required this.myUid,
    required this.onLongPress,
    this.onDoubleTap,
    this.onTapReplyPreview,
    required this.onTapReaction,
  });

  final ChatMessage message;
  final bool isMine;
  final bool isPinned;
  final bool isHighlighted;
  final String myUid;
  final VoidCallback onLongPress;
  final VoidCallback? onDoubleTap;
  final VoidCallback? onTapReplyPreview;
  final ValueChanged<String> onTapReaction;

  @override
  Widget build(BuildContext context) {
    final maxWidth = MediaQuery.of(context).size.width * 0.78;
    final grouped = message.groupedReactions;

    return Align(
      alignment: isMine ? Alignment.centerRight : Alignment.centerLeft,
      child: Column(
        crossAxisAlignment:
            isMine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          GestureDetector(
            onLongPress: onLongPress,
            onDoubleTap: onDoubleTap,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 280),
              constraints: BoxConstraints(maxWidth: maxWidth),
              margin: EdgeInsets.only(
                top: 3,
                bottom: grouped.isNotEmpty ? 1 : 4,
                left: isMine ? 44 : 2,
                right: isMine ? 2 : 44,
              ),
              padding: const EdgeInsets.fromLTRB(13, 9, 12, 7),
              decoration: BoxDecoration(
                gradient: (isMine && !message.isUnsent)
                    ? AppColors.sentBubbleGradient
                    : null,
                color: message.isUnsent
                    ? AppColors.darkCard.withValues(alpha: 0.7)
                    : (isMine ? null : AppColors.darkReceivedBubble),
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(18),
                  topRight: const Radius.circular(18),
                  bottomLeft: Radius.circular(isMine ? 18 : 5),
                  bottomRight: Radius.circular(isMine ? 5 : 18),
                ),
                border: isHighlighted
                    ? Border.all(color: AppColors.cyanGlow, width: 1.8)
                    : (message.isUnsent || !isMine
                        ? Border.all(color: AppColors.darkBorder, width: 0.8)
                        : null),
                boxShadow: isHighlighted
                    ? [
                        BoxShadow(
                          color: AppColors.cyanGlow.withValues(alpha: 0.45),
                          blurRadius: 12,
                          spreadRadius: 1,
                        ),
                      ]
                    : null,
              ),
              child: Column(
                crossAxisAlignment:
                    isMine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
                children: [
                  if (message.hasReply && !message.isUnsent) ...[
                    GestureDetector(
                      onTap: onTapReplyPreview,
                      child: Container(
                        width: double.infinity,
                        margin: const EdgeInsets.only(bottom: 7),
                        padding: const EdgeInsets.symmetric(
                          horizontal: 9,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: 0.22),
                          borderRadius: BorderRadius.circular(10),
                          border: Border(
                            left: BorderSide(
                              color: isMine
                                  ? Colors.white.withValues(alpha: 0.85)
                                  : AppColors.softBlue,
                              width: 3,
                            ),
                          ),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              message.replyToSenderId == myUid
                                  ? 'You'
                                  : (message.replyToSenderName ?? 'Message'),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: isMine
                                    ? Colors.white.withValues(alpha: 0.92)
                                    : AppColors.softBlue,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 1),
                            Text(
                              message.replyToText ?? '',
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.78),
                                fontSize: 12,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                  if (message.isUnsent)
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.block_rounded,
                          size: 14,
                          color: AppColors.darkTextMuted,
                        ),
                        const SizedBox(width: 6),
                        Text(
                          isMine
                              ? 'You unsent a message'
                              : 'This message was unsent',
                          style: const TextStyle(
                            color: AppColors.darkTextMuted,
                            fontSize: 13.5,
                            fontStyle: FontStyle.italic,
                          ),
                        ),
                      ],
                    )
                  else
                    Text(
                      message.text,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 14.8,
                        height: 1.36,
                      ),
                    ),
                  const SizedBox(height: 3),
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (message.disappearingMode != DisappearingMode.days28 &&
                          !message.isUnsent) ...[
                        Icon(
                          message.isAfterView
                              ? Icons.visibility_off_rounded
                              : Icons.timer_outlined,
                          size: 11,
                          color: isMine
                              ? Colors.white.withValues(alpha: 0.78)
                              : AppColors.cyanGlow,
                        ),
                        const SizedBox(width: 4),
                      ],
                      if (isPinned && !message.isUnsent) ...[
                        Icon(
                          Icons.push_pin_rounded,
                          size: 11,
                          color: isMine
                              ? Colors.white.withValues(alpha: 0.78)
                              : AppColors.softBlue,
                        ),
                        const SizedBox(width: 4),
                      ],
                      if (message.isEdited && !message.isUnsent) ...[
                        Text(
                          'Edited • ',
                          style: TextStyle(
                            color: isMine
                                ? Colors.white.withValues(alpha: 0.72)
                                : AppColors.darkTextMuted,
                            fontSize: 10.2,
                            fontStyle: FontStyle.italic,
                          ),
                        ),
                      ],
                      Text(
                        DateFormatter.formatMessageTime(message.createdAt),
                        style: TextStyle(
                          color: isMine && !message.isUnsent
                              ? Colors.white.withValues(alpha: 0.74)
                              : AppColors.darkTextMuted,
                          fontSize: 10.5,
                        ),
                      ),
                      if (isMine && !message.isUnsent) ...[
                        const SizedBox(width: 4),
                        Icon(
                          message.isPending
                              ? Icons.schedule_rounded
                              : Icons.done_rounded,
                          size: 13,
                          color: Colors.white.withValues(alpha: 0.78),
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
          ),
          if (grouped.isNotEmpty && !message.isUnsent)
            Padding(
              padding: EdgeInsets.only(
                bottom: 5,
                left: isMine ? 44 : 10,
                right: isMine ? 10 : 44,
              ),
              child: Wrap(
                spacing: 4,
                runSpacing: 4,
                alignment: isMine ? WrapAlignment.end : WrapAlignment.start,
                children: grouped.entries.map((entry) {
                  final emoji = entry.key;
                  final uids = entry.value;
                  final reactedByMe = uids.contains(myUid);
                  return GestureDetector(
                    onTap: () => onTapReaction(emoji),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 7,
                        vertical: 2.5,
                      ),
                      decoration: BoxDecoration(
                        color: reactedByMe
                            ? AppColors.primaryPurple.withValues(alpha: 0.25)
                            : AppColors.darkCardElevated,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: reactedByMe
                              ? AppColors.softBlue
                              : AppColors.darkBorder,
                          width: 0.9,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(emoji, style: const TextStyle(fontSize: 12.5)),
                          if (uids.length > 1) ...[
                            const SizedBox(width: 3),
                            Text(
                              '${uids.length}',
                              style: const TextStyle(
                                color: AppColors.darkTextPrimary,
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
        ],
      ),
    );
  }
}

class _DisappearingModeBanner extends StatelessWidget {
  const _DisappearingModeBanner({
    required this.mode,
    required this.onTap,
  });

  final DisappearingMode mode;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isAfterView = mode == DisappearingMode.afterView;
    final text = isAfterView
        ? 'After viewing: seen messages delete on close'
        : 'Disappearing messages: ${mode.label}';

    return Material(
      color: AppColors.primaryPurple.withValues(alpha: 0.14),
      child: InkWell(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
          decoration: const BoxDecoration(
            border: Border(
              bottom: BorderSide(color: AppColors.darkBorder, width: 0.7),
            ),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                isAfterView
                    ? Icons.visibility_off_rounded
                    : Icons.timer_outlined,
                size: 14,
                color: AppColors.cyanGlow,
              ),
              const SizedBox(width: 7),
              Flexible(
                child: Text(
                  text,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppColors.cyanGlow,
                    fontSize: 11.8,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const SizedBox(width: 4),
              const Icon(
                Icons.chevron_right_rounded,
                size: 15,
                color: AppColors.cyanGlow,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
