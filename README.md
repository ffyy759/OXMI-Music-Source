# OXMI CHAT

A private, modern social networking and real-time messaging Android application built with **Flutter**, **Clean Architecture**, **Riverpod**, and **Firebase**.

## Features Implemented

- **Premium Dark UI**: Deep navy / near-black surfaces with deep purple → electric blue gradients, soft blue accents, rounded cards, smooth animations, and a light-theme foundation ready for future toggling.
- **Custom Branding & Splash Screen**: Custom OXMI CHAT emblem, Android adaptive launcher icons, notification vector icon, and animated splash screen.
- **Secure Authentication**: Full registration (Full Name, Date of Birth, Phone Number, Email Address, Password, Confirm Password, optional Address), login, logout, password reset, and strict input validation.
- **Privacy by Design**:
  - Public profiles live at `users/{uid}` (only `fullName`, `username`, `photoUrl`, `bio`, `followersCount`, `followingCount`).
  - Private data lives strictly at `users/{uid}/private/info` (`email`, `phoneNumber`, `dateOfBirth`, `address`) and FCM tokens at `users/{uid}/private/tokens`.
  - Firestore Security Rules guarantee **only the account owner** can read or write their private documents.
- **Home Screen**: OXMI CHAT branding, search shortcut, suggested friends strip with live online dots, recent conversations, and 4-tab bottom navigation (`Home`, `Chats`, `Notifications`, `Profile`).
- **User Profile System**: Unique usernames, avatar upload/change (resized and cached), bio editing, Followers/Following counts & lists, duplicate-proof Follow/Unfollow via Firestore transactions, and direct Message button.
- **User Search**: Debounced search by name or `@username` powered by lowercase prefix tokens in Firestore with live online status.
- **Real-Time 1-to-1 Chat**: Instant Firestore message streaming, deterministic chat IDs (no duplicate 1-to-1 chats), sent/received bubbles, day dividers, timestamps, pending write clock indicator, auto-scroll, unread counters, and cursor-based pagination for older chat history.
- **Typing Indicator**: Real-time ephemeral three-dot `"typing..."` animation via Firebase Realtime Database with automatic stop timer and `onDisconnect().remove()` (never permanently stored).
- **Online / Offline Presence**: Real-time green online / gray offline indicator using Firebase Realtime Database `.info/connected` and server-side `onDisconnect()`. Handles app backgrounding, crashes, airplane mode, and reconnections cleanly.
- **Push Notifications**: Firebase Cloud Messaging (FCM) + `flutter_local_notifications` for foreground banners, high-importance Android channel, sender name/avatar/preview, duplicate prevention (message ID dedupe & Android notification tag), active-chat suppression, sender exclusion, and tap-to-open exact conversation.

## Project Structure (Clean Architecture)

```text
lib/
  main.dart                         # App entry, safe Firebase bootstrap, FCM background handler
  app.dart                          # Root widget, splash, Firebase setup guard, auth gate
  core/
    config/firebase_config.dart     # Supports google-services.json or --dart-define (no hardcoded keys)
    constants/app_constants.dart    # Paths, limits, pagination sizes, notification channel IDs
    errors/app_exception.dart       # User-friendly Firebase error mapping
    theme/                          # Dark default & light foundation palette/ThemeData
    utils/                          # Validators, DateFormatter, ChatIdHelper
    widgets/                        # Reusable avatar, logo, button, field, online badge, typing indicator
  domain/
    entities/                       # AppUser, PrivateUserData, ChatConversation, ChatMessage, UserPresence, AppNotification
    repositories/                   # Abstract contracts for Auth, User, Social, Chat, Presence, Notifications
  data/
    repositories/                   # Firebase Auth, Firestore, Storage, RTDB & FCM implementations
  presentation/
    providers/                      # Riverpod DI, auth, social, chat, typing & presence providers
    screens/                        # Splash, Setup, Auth, MainShell, Home, Chats, Search, Notifications, Profile
functions/
  index.js                          # Cloud Function sending FCM notifications on new messages
  package.json
firestore.rules                     # Strict Cloud Firestore security rules
firestore.indexes.json              # Composite index for conversation list queries
database.rules.json                 # Realtime Database rules for presence & typing
storage.rules                       # Firebase Storage rules for profile pictures (<3 MB, images only)
firebase.json
```

## Database Structure

### Cloud Firestore
- `users/{uid}` — Public profile only (`uid`, `fullName`, `fullNameLower`, `username`, `usernameLower`, `photoUrl`, `bio`, `followersCount`, `followingCount`, `searchPrefixes`, `createdAt`, `updatedAt`).
- `users/{uid}/private/info` — Owner-only (`email`, `phoneNumber`, `dateOfBirth`, `address`).
- `users/{uid}/private/tokens` — Owner-only (`tokens: string[]`, `updatedAt`).
- `usernames/{usernameLower}` — Unique reservation (`uid`, `createdAt`).
- `followers/{targetUid}/items/{followerUid}` — Follower edge (`uid`, `createdAt`).
- `following/{followerUid}/items/{targetUid}` — Following edge (`uid`, `createdAt`).
- `chats/{chatId}` — Deterministic ID (`minUid_maxUid`): `participants`, `participantMeta`, `lastMessage`, `lastMessageSenderId`, `lastMessageAt`, `unreadCounts`.
- `chats/{chatId}/messages/{messageId}` — `chatId`, `senderId`, `recipientId`, `text`, `createdAt`, `readBy`.
- `notifications/{recipientUid}/items/{id}` — `type` (`message` | `follow`), `senderId`, `senderName`, `senderUsername`, `senderPhotoUrl`, `chatId`, `preview`, `isRead`, `createdAt`.

### Firebase Realtime Database
- `presence/{uid}` — `{ isOnline: bool, lastSeen: ServerValue.timestamp }`
- `typing/{chatId}/{uid}` — `{ isTyping: bool, updatedAt: ServerValue.timestamp }` (ephemeral, removed automatically on disconnect)

### Firebase Storage
- `profile_images/{uid}.jpg` — Optimized max 512px JPEG profile pictures (< 3 MB).

## Firebase Configuration Steps

> No API keys or secrets are hardcoded in this repository.

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Register an **Android app** with package name:
   ```text
   com.oxmi.oxmi_chat
   ```
3. Enable these Firebase services:
   - **Authentication** → Email/Password sign-in provider.
   - **Cloud Firestore** → Production mode.
   - **Realtime Database** → Create database (for presence & typing indicators).
   - **Firebase Storage** → Default bucket (for profile pictures).
   - **Cloud Messaging** → Enabled by default.
4. Download `google-services.json` and place it at:
   ```text
   android/app/google-services.json
   ```
   *(Gradle automatically applies the `com.google.gms.google-services` plugin once this file exists.)*
5. Deploy security rules, indexes, and push notification Cloud Function:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase use --add
   cd functions && npm install && cd ..
   firebase deploy --only firestore:rules,firestore:indexes,database,storage,functions
   ```
   *(Note: Deploying Cloud Functions requires the Blaze pay-as-you-go plan, which includes a generous free tier.)*

### Alternative: Runtime `--dart-define` Configuration
You can also pass Firebase options at build time without committing config files:
```bash
flutter build apk --release \
  --dart-define=FIREBASE_API_KEY=... \
  --dart-define=FIREBASE_APP_ID=... \
  --dart-define=FIREBASE_MESSAGING_SENDER_ID=... \
  --dart-define=FIREBASE_PROJECT_ID=... \
  --dart-define=FIREBASE_DATABASE_URL=... \
  --dart-define=FIREBASE_STORAGE_BUCKET=...
```

## Generating the Android APK

```bash
flutter pub get
flutter analyze
flutter test
flutter build apk --release
```

Output APK location:
```text
build/app/outputs/flutter-apk/app-release.apk
```

For Google Play Store releases, configure your production keystore signing in `android/app/build.gradle.kts` (`buildTypes.release.signingConfig`).

## Security & Performance Notes

- **Bounded Offline Cache**: Firestore persistence is enabled with a 50 MB cap for smooth startup on low-RAM Android phones.
- **Image Optimization**: `image_picker` resizes uploads to 512×512 JPEG (quality 78); `CachedNetworkImage` sets `memCacheWidth` and `memCacheHeight`.
- **Pagination**: Messages load in batches of 30 with cursor pagination (`startAfterDocument`).
- **Pre-Firebase Safety**: If the APK is installed before adding `google-services.json`, the app gracefully displays a Firebase setup screen with instructions instead of crashing.
