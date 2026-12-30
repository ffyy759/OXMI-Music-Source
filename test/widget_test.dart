import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:oxmi_chat/core/constants/app_constants.dart';
import 'package:oxmi_chat/core/utils/chat_id_helper.dart';
import 'package:oxmi_chat/core/utils/date_formatter.dart';
import 'package:oxmi_chat/core/utils/pin_hash_helper.dart';
import 'package:oxmi_chat/core/utils/validators.dart';
import 'package:oxmi_chat/core/widgets/online_badge.dart';
import 'package:oxmi_chat/core/widgets/typing_indicator.dart';
import 'package:oxmi_chat/domain/entities/app_notification.dart';
import 'package:oxmi_chat/domain/entities/app_user.dart';
import 'package:oxmi_chat/domain/entities/chat_conversation.dart';
import 'package:oxmi_chat/domain/entities/chat_message.dart';
import 'package:oxmi_chat/domain/entities/chat_privacy_settings.dart';
import 'package:oxmi_chat/domain/entities/disappearing_mode.dart';
import 'package:oxmi_chat/presentation/screens/notifications/notifications_screen.dart';
import 'package:oxmi_chat/presentation/widgets/username_availability_field.dart';

void main() {
  group('Validators', () {
    test('validates full name properly', () {
      expect(Validators.fullName(''), isNotNull);
      expect(Validators.fullName('A'), isNotNull);
      expect(Validators.fullName('Aarav Sharma'), isNull);
    });

    test('validates username rules and reports Invalid username', () {
      expect(Validators.username('ab'), equals('Invalid username'));
      expect(Validators.username('Bad Name!'), equals('Invalid username'));
      expect(Validators.username('.startdot'), equals('Invalid username'));
      expect(Validators.username('enddot.'), equals('Invalid username'));
      expect(Validators.username('two..dots'), equals('Invalid username'));
      expect(Validators.username('oxmi_user.01'), isNull);
      expect(Validators.isValidUsernameFormat('rohan_123'), isTrue);
      expect(Validators.isValidUsernameFormat('bad user'), isFalse);
    });

    test('validates chat password rules', () {
      expect(Validators.chatPassword(''), isNotNull);
      expect(Validators.chatPassword('12'), isNotNull);
      expect(Validators.chatPassword('1234'), isNull);
      expect(Validators.chatPassword('secret@2026'), isNull);
    });

    test('validates email format', () {
      expect(Validators.email('not-an-email'), isNotNull);
      expect(Validators.email('friend@oxmi.app'), isNull);
    });

    test('validates phone number', () {
      expect(Validators.phone('123'), isNotNull);
      expect(Validators.phone('+91 9876543210'), isNull);
    });

    test('validates password strength and confirmation', () {
      expect(Validators.password('short1'), isNotNull);
      expect(Validators.password('onlyletters'), isNotNull);
      expect(Validators.password('OxmiPass123'), isNull);
      expect(Validators.confirmPassword('Mismatch1', 'OxmiPass123'), isNotNull);
      expect(Validators.confirmPassword('OxmiPass123', 'OxmiPass123'), isNull);
    });

    test('validates date of birth minimum age', () {
      final tooYoung = DateTime.now().subtract(const Duration(days: 365 * 10));
      final validAdult = DateTime(2000, 5, 20);
      expect(Validators.dateOfBirth(null), isNotNull);
      expect(Validators.dateOfBirth(tooYoung), isNotNull);
      expect(Validators.dateOfBirth(validAdult), isNull);
    });

    test('builds lowercase search prefixes for name and username', () {
      final prefixes = Validators.buildSearchPrefixes('Rohan Verma', 'rohan_v');
      expect(
        prefixes,
        containsAll(['r', 'ro', 'roh', 'roha', 'rohan', 'v', 'ver', 'rohan_v']),
      );
    });
  });

  group('PinHashHelper & ChatPrivacySettings', () {
    test('hashes passwords with unique salt and verifies accurately', () {
      final h1 = PinHashHelper.hashSecret('mySecret99');
      final h2 = PinHashHelper.hashSecret('mySecret99');
      expect(h1, isNot(equals(h2)));
      expect(h1.contains('mySecret99'), isFalse);
      expect(PinHashHelper.verifySecret('mySecret99', h1), isTrue);
      expect(PinHashHelper.verifySecret('wrongPass', h1), isFalse);
    });

    test('matches locked and hidden chat passwords cleanly', () {
      final lockHash = PinHashHelper.hashSecret('lock1234');
      final hideHash1 = PinHashHelper.hashSecret('ghost77');
      final hideHash2 = PinHashHelper.hashSecret('other88');

      final settings = ChatPrivacySettings(
        lockedChats: {'chat_1': lockHash},
        hiddenChats: {'chat_2': hideHash1, 'chat_3': hideHash2},
      );

      expect(settings.isLocked('chat_1'), isTrue);
      expect(settings.isLocked('chat_2'), isFalse);
      expect(settings.verifyLockPassword('chat_1', 'lock1234'), isTrue);
      expect(settings.verifyLockPassword('chat_1', 'nope'), isFalse);

      expect(settings.isHidden('chat_2'), isTrue);
      expect(settings.matchingHiddenChatIds('ghost77'), equals(['chat_2']));
      expect(settings.matchingHiddenChatIds('other88'), equals(['chat_3']));
      expect(settings.matchingHiddenChatIds('wrong'), isEmpty);
      expect(settings.matchingHiddenChatIds('gh'), isEmpty);
    });

    test('resolves hiddenUsers, legacy hiddenChats, and blockedUsers accurately', () {
      final profileHash = PinHashHelper.hashSecret('shadow99');
      final legacyChatHash = PinHashHelper.hashSecret('legacy44');

      final settings = ChatPrivacySettings.fromMap({
        'hiddenUsers': {'peer_a': profileHash},
        'hiddenChats': {'me_peer_legacy': legacyChatHash},
        'blockedUsers': {'bad_user': true, 'normal_user': false},
      });

      expect(settings.isUserHidden('peer_a', currentUid: 'me'), isTrue);
      expect(settings.isUserHidden('peer_legacy', currentUid: 'me'), isTrue);
      expect(settings.isUserHidden('visible_user', currentUid: 'me'), isFalse);

      expect(
        settings.isChatOrPeerHidden('any_chat', 'peer_a', currentUid: 'me'),
        isTrue,
      );
      expect(
        settings.isChatOrPeerHidden('me_peer_legacy', 'peer_legacy', currentUid: 'me'),
        isTrue,
      );
      expect(
        settings.allHiddenUserIds('me'),
        unorderedEquals(['peer_a', 'peer_legacy']),
      );

      expect(
        settings.matchingHiddenUserIds('shadow99', currentUid: 'me'),
        equals(['peer_a']),
      );
      expect(
        settings.matchingHiddenUserIds('legacy44', currentUid: 'me'),
        equals(['peer_legacy']),
      );
      expect(
        settings.matchingHiddenUserIds('wrongpass', currentUid: 'me'),
        isEmpty,
      );

      expect(settings.isBlocked('bad_user'), isTrue);
      expect(settings.isBlocked('normal_user'), isFalse);
      expect(settings.blockedUserIds, equals({'bad_user'}));
    });

    test('extracts peer UID safely even when UIDs contain underscores', () {
      expect(
        ChatPrivacySettings.extractPeerUidFromChatId(
          'my_uid_1_peer_uid_2',
          'my_uid_1',
        ),
        equals('peer_uid_2'),
      );
      expect(
        ChatPrivacySettings.extractPeerUidFromChatId(
          'peer_uid_2_my_uid_1',
          'my_uid_1',
        ),
        equals('peer_uid_2'),
      );
    });
  });

  group('ChatMessage & ChatConversation enhancements', () {
    test('parses reply, edit, unsend, deleteFor, and grouped reactions', () {
      final msg = ChatMessage.fromMap('m2', {
        'chatId': 'a_b',
        'senderId': 'a',
        'recipientId': 'b',
        'text': 'Updated reply text',
        'replyToMessageId': 'm1',
        'replyToText': 'Original message',
        'replyToSenderId': 'b',
        'replyToSenderName': 'Riya',
        'isEdited': true,
        'isUnsent': false,
        'deletedFor': ['x'],
        'reactions': {'a': '❤️', 'b': '❤️', 'c': '🔥'},
      });

      expect(msg.hasReply, isTrue);
      expect(msg.replyToSenderName, equals('Riya'));
      expect(msg.isEdited, isTrue);
      expect(msg.isUnsent, isFalse);
      expect(msg.isDeletedFor('x'), isTrue);
      expect(msg.isDeletedFor('a'), isFalse);
      expect(msg.reactionBy('c'), equals('🔥'));

      final grouped = msg.groupedReactions;
      expect(grouped['❤️'], unorderedEquals(['a', 'b']));
      expect(grouped['🔥'], equals(['c']));
    });

    test('parses pinned message summary on ChatConversation', () {
      final chat = ChatConversation.fromMap('a_b', {
        'participants': ['a', 'b'],
        'lastMessage': 'Hello!',
        'lastMessageId': 'm99',
        'pinnedMessage': {
          'messageId': 'm5',
          'text': 'Meeting at 6 PM',
          'senderId': 'a',
          'senderName': 'Aarav',
          'pinnedBy': 'b',
        },
      });

      expect(chat.lastMessageId, equals('m99'));
      expect(chat.hasPinnedMessage, isTrue);
      expect(chat.pinnedMessage!.messageId, equals('m5'));
      expect(chat.pinnedMessage!.text, equals('Meeting at 6 PM'));
    });
  });

  group('ChatIdHelper', () {
    test('produces identical deterministic chatId regardless of order', () {
      expect(
        ChatIdHelper.create('uid_z', 'uid_a'),
        equals(ChatIdHelper.create('uid_a', 'uid_z')),
      );
      expect(ChatIdHelper.create('uid_z', 'uid_a'), equals('uid_a_uid_z'));
    });

    test('finds other participant accurately', () {
      expect(ChatIdHelper.otherParticipant(['a', 'b'], 'a'), equals('b'));
      expect(ChatIdHelper.otherParticipant(['a', 'b'], 'b'), equals('a'));
    });
  });

  group('AppUser privacy', () {
    test('public meta map exposes only safe public fields', () {
      const user = AppUser(
        uid: 'u1',
        fullName: 'Priya Singh',
        username: 'priya_s',
        photoUrl: 'https://example.com/p.jpg',
        bio: 'Hello world',
        followersCount: 10,
        followingCount: 5,
      );
      final meta = user.toPublicMetaMap();
      expect(meta.keys, unorderedEquals(['fullName', 'username', 'photoUrl']));
      expect(meta.containsKey('email'), isFalse);
      expect(meta.containsKey('phoneNumber'), isFalse);
      expect(meta.containsKey('dateOfBirth'), isFalse);
      expect(meta.containsKey('address'), isFalse);
    });
  });

  group('DateFormatter', () {
    test('formats day headers and relative dates cleanly', () {
      final now = DateTime.now();
      expect(DateFormatter.formatDayHeader(now), equals('Today'));
      expect(
        DateFormatter.formatDayHeader(now.subtract(const Duration(days: 1))),
        equals('Yesterday'),
      );
      expect(DateFormatter.formatLastSeen(null), equals('Offline'));
    });
  });

  group('Reusable Widgets', () {
    testWidgets('TypingIndicator renders typing label and animates', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(body: TypingBubble()),
        ),
      );
      expect(find.text('typing'), findsOneWidget);
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.byType(TypingIndicator), findsOneWidget);
    });

    testWidgets('OnlineStatusPill renders Online and Offline labels', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                OnlineStatusPill(isOnline: true),
                OnlineStatusPill(isOnline: false),
              ],
            ),
          ),
        ),
      );
      expect(find.text('Online'), findsOneWidget);
      expect(find.text('Offline'), findsOneWidget);
    });

    testWidgets('UsernameStatusIndicator renders exact status labels', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Column(
              children: [
                UsernameStatusIndicator(status: UsernameCheckStatus.taken),
                UsernameStatusIndicator(status: UsernameCheckStatus.invalid),
                UsernameStatusIndicator(status: UsernameCheckStatus.available),
              ],
            ),
          ),
        ),
      );
      expect(find.text('Username already taken'), findsOneWidget);
      expect(find.text('Invalid username'), findsOneWidget);
      expect(find.text('Username is available!'), findsOneWidget);
    });
  });

  group('Grouped Notifications & 28-day Retention', () {
    test('groups unread messages per chat while keeping seen notifications separate', () {
      final raw = [
        AppNotification(
          id: 'msg_active_c1',
          type: AppNotificationType.message,
          senderId: 'u2',
          senderName: 'Aarav',
          senderUsername: 'aarav',
          chatId: 'c1',
          preview: 'Latest text',
          messageCount: 2,
          isRead: false,
        ),
        const AppNotification(
          id: 'msg_legacy_c1',
          type: AppNotificationType.message,
          senderId: 'u2',
          senderName: 'Aarav',
          senderUsername: 'aarav',
          chatId: 'c1',
          preview: 'Older unread text',
          messageCount: 1,
          isRead: false,
        ),
        const AppNotification(
          id: 'msg_read_c1_old',
          type: AppNotificationType.message,
          senderId: 'u2',
          senderName: 'Aarav',
          senderUsername: 'aarav',
          chatId: 'c1',
          preview: 'Already seen earlier',
          messageCount: 4,
          isRead: true,
        ),
        const AppNotification(
          id: 'follow_u3',
          type: AppNotificationType.follow,
          senderId: 'u3',
          senderName: 'Riya',
          senderUsername: 'riya',
          preview: 'started following you',
          isRead: false,
        ),
      ];

      final grouped = groupUnreadMessageNotifications(raw);
      expect(grouped.length, equals(3));
      expect(grouped[0].id, equals('msg_active_c1'));
      expect(grouped[0].messageCount, equals(3));
      expect(grouped[0].preview, equals('Latest text'));
      expect(grouped[1].id, equals('msg_read_c1_old'));
      expect(grouped[1].isRead, isTrue);
      expect(grouped[2].id, equals('follow_u3'));
    });

    test('parses messageCount and computes 28-day retention window', () {
      final parsed = AppNotification.fromMap('msg_active_a_b', {
        'type': 'message',
        'senderId': 'a',
        'senderName': 'Aarav',
        'senderUsername': 'aarav',
        'chatId': 'a_b',
        'preview': 'Hi',
        'messageCount': 5,
        'isRead': false,
      });

      expect(parsed.messageCount, equals(5));
      expect(AppConstants.activeMessageNotifId('a_b'), equals('msg_active_a_b'));
      expect(AppConstants.messageRetentionDays, equals(28));
      final diffDays = AppConstants.nextExpiryDate()
          .difference(AppConstants.retentionCutoff())
          .inDays;
      expect(diffDays, inInclusiveRange(55, 57));
    });
  });

  group('Disappearing Messages (Snapchat style)', () {
    test('maps disappearing modes and computes expiry durations accurately', () {
      final base = DateTime(2026, 12, 27, 10, 0);
      expect(DisappearingMode.fromValue('after_view'), equals(DisappearingMode.afterView));
      expect(DisappearingMode.fromValue('24h'), equals(DisappearingMode.hours24));
      expect(DisappearingMode.fromValue('7d'), equals(DisappearingMode.days7));
      expect(DisappearingMode.fromValue('28d'), equals(DisappearingMode.days28));
      expect(DisappearingMode.fromValue(null), equals(DisappearingMode.days28));

      expect(
        DisappearingMode.hours24.expiresAtFrom(base).difference(base).inHours,
        equals(24),
      );
      expect(
        DisappearingMode.days7.expiresAtFrom(base).difference(base).inDays,
        equals(7),
      );
      expect(
        DisappearingMode.days28.expiresAtFrom(base).difference(base).inDays,
        equals(28),
      );
      expect(
        DisappearingMode.afterView.expiresAtFrom(base).difference(base).inDays,
        equals(28),
      );
    });

    test('detects afterView and expired messages on ChatMessage & ChatConversation', () {
      final chat = ChatConversation.fromMap('a_b', {
        'participants': ['a', 'b'],
        'disappearingMode': 'after_view',
        'disappearingUpdatedBy': 'a',
      });
      expect(chat.disappearingMode, equals(DisappearingMode.afterView));
      expect(chat.disappearingUpdatedBy, equals('a'));

      final expiredMsg = ChatMessage(
        id: 'm1',
        chatId: 'a_b',
        senderId: 'a',
        recipientId: 'b',
        text: 'Old secret',
        disappearingMode: DisappearingMode.hours24,
        expiresAt: DateTime.now().subtract(const Duration(minutes: 5)),
      );
      expect(expiredMsg.isExpired, isTrue);

      final afterViewMsg = ChatMessage.fromMap('m2', {
        'chatId': 'a_b',
        'senderId': 'a',
        'recipientId': 'b',
        'text': 'Snap message',
        'disappearingMode': 'after_view',
        'expiresAt': DateTime.now().add(const Duration(days: 28)),
      });
      expect(afterViewMsg.isAfterView, isTrue);
      expect(afterViewMsg.isExpired, isFalse);

      final legacy28dMsg = ChatMessage(
        id: 'm3',
        chatId: 'a_b',
        senderId: 'a',
        recipientId: 'b',
        text: 'Legacy old message',
        createdAt: DateTime.now().subtract(const Duration(days: 28, minutes: 1)),
      );
      expect(legacy28dMsg.isExpired, isTrue);
    });
  });
}
