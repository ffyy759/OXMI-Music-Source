import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:equatable/equatable.dart';

/// Private account data stored strictly at `users/{uid}/private/info`.
/// Firestore rules restrict read/write strictly to `request.auth.uid == uid`.
class PrivateUserData extends Equatable {
  const PrivateUserData({
    required this.email,
    required this.phoneNumber,
    required this.dateOfBirth,
    this.address = '',
  });

  final String email;
  final String phoneNumber;
  final DateTime dateOfBirth;
  final String address;

  factory PrivateUserData.fromMap(Map<String, dynamic> map) {
    DateTime dob = DateTime(2000, 1, 1);
    final rawDob = map['dateOfBirth'];
    if (rawDob is Timestamp) {
      dob = rawDob.toDate();
    } else if (rawDob is String) {
      dob = DateTime.tryParse(rawDob) ?? dob;
    }

    return PrivateUserData(
      email: (map['email'] as String?) ?? '',
      phoneNumber: (map['phoneNumber'] as String?) ?? '',
      dateOfBirth: dob,
      address: (map['address'] as String?) ?? '',
    );
  }

  Map<String, dynamic> toMap() => {
        'email': email,
        'phoneNumber': phoneNumber,
        'dateOfBirth': Timestamp.fromDate(dateOfBirth),
        'address': address,
      };

  @override
  List<Object?> get props => [email, phoneNumber, dateOfBirth, address];
}
