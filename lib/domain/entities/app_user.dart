import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:equatable/equatable.dart';

/// Public user profile stored at `users/{uid}`.
///
/// PRIVACY: This entity intentionally omits email, phone number, date of birth,
/// and address so private user information is never exposed to other users.
class AppUser extends Equatable {
  const AppUser({
    required this.uid,
    required this.fullName,
    required this.username,
    this.photoUrl = '',
    this.bio = '',
    this.followersCount = 0,
    this.followingCount = 0,
    this.createdAt,
    this.updatedAt,
  });

  final String uid;
  final String fullName;
  final String username;
  final String photoUrl;
  final String bio;
  final int followersCount;
  final int followingCount;
  final DateTime? createdAt;
  final DateTime? updatedAt;

  AppUser copyWith({
    String? fullName,
    String? username,
    String? photoUrl,
    String? bio,
    int? followersCount,
    int? followingCount,
    DateTime? updatedAt,
  }) {
    return AppUser(
      uid: uid,
      fullName: fullName ?? this.fullName,
      username: username ?? this.username,
      photoUrl: photoUrl ?? this.photoUrl,
      bio: bio ?? this.bio,
      followersCount: followersCount ?? this.followersCount,
      followingCount: followingCount ?? this.followingCount,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  factory AppUser.fromMap(Map<String, dynamic> map, {String? fallbackUid}) {
    return AppUser(
      uid: (map['uid'] as String?) ?? fallbackUid ?? '',
      fullName: (map['fullName'] as String?) ?? '',
      username: (map['username'] as String?) ?? '',
      photoUrl: (map['photoUrl'] as String?) ?? '',
      bio: (map['bio'] as String?) ?? '',
      followersCount: ((map['followersCount'] as num?)?.toInt() ?? 0).clamp(0, 1 << 30),
      followingCount: ((map['followingCount'] as num?)?.toInt() ?? 0).clamp(0, 1 << 30),
      createdAt: _parseTimestamp(map['createdAt']),
      updatedAt: _parseTimestamp(map['updatedAt']),
    );
  }

  Map<String, dynamic> toPublicMetaMap() => {
        'fullName': fullName,
        'username': username,
        'photoUrl': photoUrl,
      };

  static DateTime? _parseTimestamp(dynamic value) {
    if (value is Timestamp) return value.toDate();
    if (value is DateTime) return value;
    if (value is int) return DateTime.fromMillisecondsSinceEpoch(value);
    return null;
  }

  @override
  List<Object?> get props => [
        uid,
        fullName,
        username,
        photoUrl,
        bio,
        followersCount,
        followingCount,
        createdAt,
        updatedAt,
      ];
}
