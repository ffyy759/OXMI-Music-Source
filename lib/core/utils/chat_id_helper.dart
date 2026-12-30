/// Generates a deterministic, unique chat document ID for any two users.
/// Guarantees that User A <-> User B always maps to the exact same 1-to-1 chat.
class ChatIdHelper {
  ChatIdHelper._();

  static String create(String uidA, String uidB) {
    final ids = [uidA, uidB]..sort();
    return '${ids[0]}_${ids[1]}';
  }

  static String otherParticipant(List<String> participants, String myUid) {
    return participants.firstWhere(
      (id) => id != myUid,
      orElse: () => myUid,
    );
  }
}
