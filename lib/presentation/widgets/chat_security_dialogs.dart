import 'package:material_ui/material_ui.dart';

import '../../core/theme/app_colors.dart';
import '../../core/utils/validators.dart';

/// Prompts the user to set (and confirm) a password for locking or hiding a chat.
/// Returns the trimmed password if confirmed, or null if cancelled.
Future<String?> showSetChatPasswordDialog(
  BuildContext context, {
  required String title,
  required String subtitle,
  required String confirmLabel,
  IconData icon = Icons.lock_outline_rounded,
}) async {
  return showDialog<String>(
    context: context,
    barrierDismissible: true,
    builder: (ctx) => _SetChatPasswordDialog(
      title: title,
      subtitle: subtitle,
      confirmLabel: confirmLabel,
      icon: icon,
    ),
  );
}

class _SetChatPasswordDialog extends StatefulWidget {
  const _SetChatPasswordDialog({
    required this.title,
    required this.subtitle,
    required this.confirmLabel,
    required this.icon,
  });

  final String title;
  final String subtitle;
  final String confirmLabel;
  final IconData icon;

  @override
  State<_SetChatPasswordDialog> createState() => _SetChatPasswordDialogState();
}

class _SetChatPasswordDialogState extends State<_SetChatPasswordDialog> {
  final _formKey = GlobalKey<FormState>();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  bool _obscure1 = true;
  bool _obscure2 = true;

  @override
  void dispose() {
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  void _submit() {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    Navigator.of(context).pop(_passwordController.text.trim());
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: AppColors.darkSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: const BorderSide(color: AppColors.darkBorder),
      ),
      title: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              gradient: AppColors.brandGradient,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(widget.icon, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              widget.title,
              style: const TextStyle(
                color: AppColors.darkTextPrimary,
                fontSize: 17,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
      content: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              widget.subtitle,
              style: const TextStyle(
                color: AppColors.darkTextSecondary,
                fontSize: 13,
                height: 1.4,
              ),
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: _passwordController,
              obscureText: _obscure1,
              autofocus: true,
              textInputAction: TextInputAction.next,
              validator: Validators.chatPassword,
              style: const TextStyle(color: AppColors.darkTextPrimary),
              decoration: InputDecoration(
                labelText: 'Password',
                hintText: 'Min 4 characters',
                prefixIcon: const Icon(Icons.key_rounded, size: 19),
                suffixIcon: IconButton(
                  onPressed: () => setState(() => _obscure1 = !_obscure1),
                  icon: Icon(
                    _obscure1
                        ? Icons.visibility_off_outlined
                        : Icons.visibility_outlined,
                    size: 19,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _confirmController,
              obscureText: _obscure2,
              textInputAction: TextInputAction.done,
              onFieldSubmitted: (_) => _submit(),
              validator: (val) {
                final v = (val ?? '').trim();
                if (v.isEmpty) return 'Please confirm password.';
                if (v != _passwordController.text.trim()) {
                  return 'Passwords do not match.';
                }
                return null;
              },
              style: const TextStyle(color: AppColors.darkTextPrimary),
              decoration: InputDecoration(
                labelText: 'Confirm Password',
                hintText: 'Re-enter password',
                prefixIcon: const Icon(Icons.verified_user_outlined, size: 19),
                suffixIcon: IconButton(
                  onPressed: () => setState(() => _obscure2 = !_obscure2),
                  icon: Icon(
                    _obscure2
                        ? Icons.visibility_off_outlined
                        : Icons.visibility_outlined,
                    size: 19,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(null),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: _submit,
          style: FilledButton.styleFrom(
            backgroundColor: AppColors.primaryPurple,
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
          child: Text(widget.confirmLabel),
        ),
      ],
    );
  }
}

/// Prompts the user to enter an existing password and verifies it via [verify].
/// Returns true if verified, false if cancelled.
Future<bool> showVerifyChatPasswordDialog(
  BuildContext context, {
  required String title,
  required String subtitle,
  required bool Function(String password) verify,
  String confirmLabel = 'Unlock',
  IconData icon = Icons.lock_rounded,
}) async {
  final result = await showDialog<bool>(
    context: context,
    barrierDismissible: true,
    builder: (ctx) => _VerifyChatPasswordDialog(
      title: title,
      subtitle: subtitle,
      verify: verify,
      confirmLabel: confirmLabel,
      icon: icon,
    ),
  );
  return result == true;
}

class _VerifyChatPasswordDialog extends StatefulWidget {
  const _VerifyChatPasswordDialog({
    required this.title,
    required this.subtitle,
    required this.verify,
    required this.confirmLabel,
    required this.icon,
  });

  final String title;
  final String subtitle;
  final bool Function(String password) verify;
  final String confirmLabel;
  final IconData icon;

  @override
  State<_VerifyChatPasswordDialog> createState() =>
      _VerifyChatPasswordDialogState();
}

class _VerifyChatPasswordDialogState extends State<_VerifyChatPasswordDialog> {
  final _passwordController = TextEditingController();
  bool _obscure = true;
  String? _errorText;

  @override
  void dispose() {
    _passwordController.dispose();
    super.dispose();
  }

  void _submit() {
    final input = _passwordController.text.trim();
    if (input.isEmpty) {
      setState(() => _errorText = 'Please enter password.');
      return;
    }
    if (widget.verify(input)) {
      Navigator.of(context).pop(true);
    } else {
      setState(() => _errorText = 'Incorrect password. Please try again.');
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      backgroundColor: AppColors.darkSurface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(22),
        side: const BorderSide(color: AppColors.darkBorder),
      ),
      title: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              gradient: AppColors.brandGradient,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(widget.icon, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              widget.title,
              style: const TextStyle(
                color: AppColors.darkTextPrimary,
                fontSize: 17,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            widget.subtitle,
            style: const TextStyle(
              color: AppColors.darkTextSecondary,
              fontSize: 13,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _passwordController,
            obscureText: _obscure,
            autofocus: true,
            textInputAction: TextInputAction.done,
            onChanged: (_) {
              if (_errorText != null) setState(() => _errorText = null);
            },
            onSubmitted: (_) => _submit(),
            style: const TextStyle(color: AppColors.darkTextPrimary),
            decoration: InputDecoration(
              labelText: 'Password',
              errorText: _errorText,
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
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(false),
          child: const Text('Cancel'),
        ),
        FilledButton(
          onPressed: _submit,
          style: FilledButton.styleFrom(
            backgroundColor: AppColors.primaryPurple,
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
          child: Text(widget.confirmLabel),
        ),
      ],
    );
  }
}
