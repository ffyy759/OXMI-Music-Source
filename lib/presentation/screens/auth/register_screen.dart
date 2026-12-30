import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/utils/validators.dart';
import '../../../core/widgets/oxmi_button.dart';
import '../../../core/widgets/oxmi_text_field.dart';
import '../../providers/app_providers.dart';
import '../../widgets/username_availability_field.dart';

class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _usernameController = TextEditingController();
  final _dobController = TextEditingController();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  final _addressController = TextEditingController();

  DateTime? _selectedDob;
  bool _isLoading = false;

  Timer? _usernameDebounce;
  UsernameCheckStatus _usernameStatus = UsernameCheckStatus.idle;
  int _usernameCheckSeq = 0;

  @override
  void dispose() {
    _usernameDebounce?.cancel();
    _nameController.dispose();
    _usernameController.dispose();
    _dobController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    _addressController.dispose();
    super.dispose();
  }

  void _onUsernameChanged(String value) {
    _usernameDebounce?.cancel();
    final raw = value.trim();

    if (raw.isEmpty) {
      setState(() => _usernameStatus = UsernameCheckStatus.idle);
      return;
    }

    if (!Validators.isValidUsernameFormat(raw)) {
      setState(() => _usernameStatus = UsernameCheckStatus.invalid);
      return;
    }

    setState(() => _usernameStatus = UsernameCheckStatus.checking);
    final seq = ++_usernameCheckSeq;
    _usernameDebounce = Timer(const Duration(milliseconds: 380), () async {
      try {
        final available =
            await ref.read(authRepositoryProvider).isUsernameAvailable(raw);
        if (!mounted || seq != _usernameCheckSeq) return;
        setState(() {
          _usernameStatus = available
              ? UsernameCheckStatus.available
              : UsernameCheckStatus.taken;
        });
      } catch (_) {
        if (!mounted || seq != _usernameCheckSeq) return;
        setState(() => _usernameStatus = UsernameCheckStatus.error);
      }
    });
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final initial = _selectedDob ?? DateTime(now.year - 18, now.month, now.day);
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(1920),
      lastDate: now,
      helpText: 'Select Date of Birth',
    );
    if (picked != null) {
      setState(() {
        _selectedDob = picked;
        _dobController.text = DateFormatter.formatDob(picked);
      });
    }
  }

  Future<void> _submit() async {
    final formValid = _formKey.currentState?.validate() ?? false;
    final dobError = Validators.dateOfBirth(_selectedDob);
    final usernameRaw = _usernameController.text.trim();

    if (!Validators.isValidUsernameFormat(usernameRaw)) {
      setState(() => _usernameStatus = UsernameCheckStatus.invalid);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Invalid username'),
          backgroundColor: AppColors.errorRed,
        ),
      );
      return;
    }

    if (_usernameStatus == UsernameCheckStatus.taken) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Username already taken'),
          backgroundColor: AppColors.errorRed,
        ),
      );
      return;
    }

    if (!formValid || dobError != null) {
      if (dobError != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(dobError), backgroundColor: AppColors.errorRed),
        );
      }
      return;
    }

    FocusScope.of(context).unfocus();
    setState(() => _isLoading = true);
    try {
      await ref.read(authRepositoryProvider).register(
            fullName: _nameController.text.trim(),
            username: usernameRaw,
            dateOfBirth: _selectedDob!,
            phoneNumber: _phoneController.text.trim(),
            email: _emailController.text.trim(),
            password: _passwordController.text,
            address: _addressController.text.trim(),
          );
      if (mounted) {
        // Pop back to root so authStateChanges transitions straight to MainShell.
        Navigator.of(context).popUntil((route) => route.isFirst);
      }
    } on AppException catch (e) {
      if (mounted) {
        if (e.message == 'Username already taken') {
          setState(() => _usernameStatus = UsernameCheckStatus.taken);
        } else if (e.message == 'Invalid username') {
          setState(() => _usernameStatus = UsernameCheckStatus.invalid);
        }
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.errorRed),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Create Account')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 14),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(
                  'Join OXMI CHAT',
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 6),
                Text(
                  'Only your name, username, photo, and bio are visible to friends. Private details stay strictly encrypted to your account.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 22),
                OxmiTextField(
                  controller: _nameController,
                  label: 'Full Name *',
                  hint: 'Your full name',
                  prefixIcon: Icons.person_outline_rounded,
                  textCapitalization: TextCapitalization.words,
                  textInputAction: TextInputAction.next,
                  validator: Validators.fullName,
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _usernameController,
                  label: 'Username *',
                  hint: 'choose_unique_username',
                  prefixIcon: Icons.alternate_email_rounded,
                  textInputAction: TextInputAction.next,
                  onChanged: _onUsernameChanged,
                  validator: (val) {
                    final formatErr = Validators.username(val);
                    if (formatErr != null) return formatErr;
                    if (_usernameStatus == UsernameCheckStatus.taken) {
                      return 'Username already taken';
                    }
                    return null;
                  },
                ),
                UsernameStatusIndicator(status: _usernameStatus),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _dobController,
                  label: 'Date of Birth * (Private)',
                  hint: 'Tap to select',
                  prefixIcon: Icons.cake_outlined,
                  readOnly: true,
                  onTap: _pickDob,
                  validator: (_) => Validators.dateOfBirth(_selectedDob),
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _phoneController,
                  label: 'Phone Number * (Private)',
                  hint: '+91 98765 43210',
                  prefixIcon: Icons.phone_outlined,
                  keyboardType: TextInputType.phone,
                  textInputAction: TextInputAction.next,
                  validator: Validators.phone,
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _emailController,
                  label: 'Email Address * (Private)',
                  hint: 'you@example.com',
                  prefixIcon: Icons.mail_outline_rounded,
                  keyboardType: TextInputType.emailAddress,
                  textInputAction: TextInputAction.next,
                  validator: Validators.email,
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _passwordController,
                  label: 'Password *',
                  hint: '8+ chars with letters & numbers',
                  prefixIcon: Icons.lock_outline_rounded,
                  isPassword: true,
                  textInputAction: TextInputAction.next,
                  validator: Validators.password,
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _confirmController,
                  label: 'Confirm Password *',
                  hint: 'Re-enter your password',
                  prefixIcon: Icons.lock_reset_rounded,
                  isPassword: true,
                  textInputAction: TextInputAction.next,
                  validator: (val) =>
                      Validators.confirmPassword(val, _passwordController.text),
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _addressController,
                  label: 'Address (Optional & Private)',
                  hint: 'City, State',
                  prefixIcon: Icons.location_on_outlined,
                  maxLines: 2,
                  textCapitalization: TextCapitalization.sentences,
                  textInputAction: TextInputAction.done,
                  validator: Validators.addressOptional,
                ),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.primaryPurple.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: AppColors.primaryPurple.withValues(alpha: 0.3),
                    ),
                  ),
                  child: const Row(
                    children: [
                      Icon(
                        Icons.verified_user_outlined,
                        color: AppColors.softBlue,
                        size: 18,
                      ),
                      SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          'Phone, email, date of birth, and address are never shown to other users.',
                          style: TextStyle(
                            color: AppColors.darkTextSecondary,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 22),
                OxmiButton(
                  label: 'Create Account',
                  isLoading: _isLoading,
                  onPressed: _submit,
                ),
                const SizedBox(height: 24),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
