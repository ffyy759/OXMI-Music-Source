import 'dart:async';
import 'dart:io';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/constants/app_constants.dart';
import '../../../core/errors/app_exception.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/utils/date_formatter.dart';
import '../../../core/utils/validators.dart';
import '../../../core/widgets/oxmi_avatar.dart';
import '../../../core/widgets/oxmi_button.dart';
import '../../../core/widgets/oxmi_text_field.dart';
import '../../../domain/entities/app_user.dart';
import '../../providers/app_providers.dart';
import '../../widgets/username_availability_field.dart';

/// Allows users to upload/change profile picture, edit name/username/bio,
/// and manage their strictly private details (phone, DOB, address).
/// Enforces live unique username checking with exact status feedback.
class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key, required this.user});

  final AppUser user;

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _picker = ImagePicker();

  late final TextEditingController _nameController;
  late final TextEditingController _usernameController;
  late final TextEditingController _bioController;
  final _phoneController = TextEditingController();
  final _dobController = TextEditingController();
  final _addressController = TextEditingController();

  DateTime? _selectedDob;
  String? _emailReadOnly;
  String _photoUrl = '';
  bool _saving = false;
  bool _uploadingAvatar = false;
  bool _loadedPrivate = false;

  Timer? _usernameDebounce;
  UsernameCheckStatus _usernameStatus = UsernameCheckStatus.current;
  int _usernameCheckSeq = 0;

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.user.fullName);
    _usernameController = TextEditingController(text: widget.user.username);
    _bioController = TextEditingController(text: widget.user.bio);
    _photoUrl = widget.user.photoUrl;
    _loadPrivateDetails();
  }

  Future<void> _loadPrivateDetails() async {
    try {
      final privateData =
          await ref.read(userRepositoryProvider).getPrivateInfo(widget.user.uid);
      if (!mounted || privateData == null) return;
      setState(() {
        _emailReadOnly = privateData.email;
        _phoneController.text = privateData.phoneNumber;
        _selectedDob = privateData.dateOfBirth;
        _dobController.text = DateFormatter.formatDob(privateData.dateOfBirth);
        _addressController.text = privateData.address;
        _loadedPrivate = true;
      });
    } catch (_) {
      if (mounted) setState(() => _loadedPrivate = true);
    }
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

    final normalized = Validators.normalizeUsername(raw);
    if (normalized == widget.user.username.toLowerCase()) {
      setState(() => _usernameStatus = UsernameCheckStatus.current);
      return;
    }

    setState(() => _usernameStatus = UsernameCheckStatus.checking);
    final seq = ++_usernameCheckSeq;
    _usernameDebounce = Timer(const Duration(milliseconds: 380), () async {
      try {
        final available = await ref
            .read(userRepositoryProvider)
            .isUsernameAvailable(raw, excludeUid: widget.user.uid);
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

  @override
  void dispose() {
    _usernameDebounce?.cancel();
    _nameController.dispose();
    _usernameController.dispose();
    _bioController.dispose();
    _phoneController.dispose();
    _dobController.dispose();
    _addressController.dispose();
    super.dispose();
  }

  Future<void> _pickAndUploadImage(ImageSource source) async {
    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: AppConstants.profileImageMaxDim.toDouble(),
        maxHeight: AppConstants.profileImageMaxDim.toDouble(),
        imageQuality: AppConstants.profileImageQuality,
      );
      if (picked == null) return;

      setState(() => _uploadingAvatar = true);
      final url = await ref
          .read(userRepositoryProvider)
          .uploadProfilePicture(widget.user.uid, File(picked.path));
      if (!mounted) return;
      setState(() => _photoUrl = url);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile picture updated!')),
      );
    } on AppException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(e.message), backgroundColor: AppColors.errorRed),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Unable to select image. Please check permissions.'),
            backgroundColor: AppColors.errorRed,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _uploadingAvatar = false);
    }
  }

  void _showImageSourceSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: AppColors.darkSurface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: const Icon(
                  Icons.photo_library_outlined,
                  color: AppColors.softBlue,
                ),
                title: const Text('Choose from Gallery'),
                onTap: () {
                  Navigator.pop(ctx);
                  _pickAndUploadImage(ImageSource.gallery);
                },
              ),
              ListTile(
                leading: const Icon(
                  Icons.camera_alt_outlined,
                  color: AppColors.softBlue,
                ),
                title: const Text('Take a Photo'),
                onTap: () {
                  Navigator.pop(ctx);
                  _pickAndUploadImage(ImageSource.camera);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final initial = _selectedDob ?? DateTime(now.year - 18, now.month, now.day);
    final picked = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime(1920),
      lastDate: now,
    );
    if (picked != null) {
      setState(() {
        _selectedDob = picked;
        _dobController.text = DateFormatter.formatDob(picked);
      });
    }
  }

  Future<void> _save() async {
    final rawUsername = _usernameController.text.trim();
    if (!Validators.isValidUsernameFormat(rawUsername)) {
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
    if (!(_formKey.currentState?.validate() ?? false)) return;

    FocusScope.of(context).unfocus();
    setState(() => _saving = true);

    try {
      final userRepo = ref.read(userRepositoryProvider);
      await userRepo.updateProfile(
        uid: widget.user.uid,
        fullName: _nameController.text.trim(),
        username: rawUsername,
        bio: _bioController.text.trim(),
        photoUrl: _photoUrl,
      );

      if (_loadedPrivate && _selectedDob != null) {
        await userRepo.updatePrivateInfo(
          uid: widget.user.uid,
          phoneNumber: _phoneController.text.trim(),
          dateOfBirth: _selectedDob!,
          address: _addressController.text.trim(),
        );
      }

      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile saved successfully!')),
      );
      Navigator.of(context).pop();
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
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Edit Profile')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Stack(
                    children: [
                      OxmiAvatar(
                        name: _nameController.text,
                        imageUrl: _photoUrl,
                        radius: 48,
                        showGradientRing: true,
                      ),
                      Positioned(
                        right: 0,
                        bottom: 0,
                        child: GestureDetector(
                          onTap: _uploadingAvatar ? null : _showImageSourceSheet,
                          child: Container(
                            width: 34,
                            height: 34,
                            decoration: BoxDecoration(
                              gradient: AppColors.brandGradient,
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: AppColors.darkBackground,
                                width: 2.5,
                              ),
                            ),
                            child: _uploadingAvatar
                                ? const Padding(
                                    padding: EdgeInsets.all(8),
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Icon(
                                    Icons.camera_alt_rounded,
                                    size: 16,
                                    color: Colors.white,
                                  ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                Center(
                  child: TextButton(
                    onPressed: _uploadingAvatar ? null : _showImageSourceSheet,
                    child: const Text(
                      'Change Profile Photo',
                      style: TextStyle(
                        color: AppColors.softBlue,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                const Text(
                  'PUBLIC PROFILE',
                  style: TextStyle(
                    color: AppColors.darkTextMuted,
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.0,
                  ),
                ),
                const SizedBox(height: 10),
                OxmiTextField(
                  controller: _nameController,
                  label: 'Full Name',
                  prefixIcon: Icons.person_outline_rounded,
                  textCapitalization: TextCapitalization.words,
                  onChanged: (_) => setState(() {}),
                  validator: Validators.fullName,
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _usernameController,
                  label: 'Username',
                  hint: 'unique_username',
                  prefixIcon: Icons.alternate_email_rounded,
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
                  controller: _bioController,
                  label: 'Bio',
                  hint: 'Write something about yourself...',
                  prefixIcon: Icons.edit_note_rounded,
                  maxLines: 3,
                  maxLength: AppConstants.maxBioLength,
                  textCapitalization: TextCapitalization.sentences,
                  validator: Validators.bioOptional,
                ),
                const SizedBox(height: 20),
                const Row(
                  children: [
                    Icon(
                      Icons.lock_outline_rounded,
                      size: 14,
                      color: AppColors.darkTextMuted,
                    ),
                    SizedBox(width: 6),
                    Text(
                      'PRIVATE INFORMATION (ONLY YOU)',
                      style: TextStyle(
                        color: AppColors.darkTextMuted,
                        fontSize: 11.5,
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.0,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (_emailReadOnly != null && _emailReadOnly!.isNotEmpty) ...[
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                    decoration: BoxDecoration(
                      color: AppColors.darkCard.withValues(alpha: 0.65),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppColors.darkBorder),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.mail_outline_rounded,
                          size: 20,
                          color: AppColors.darkTextMuted,
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Email (Private)',
                                style: TextStyle(
                                  color: AppColors.darkTextMuted,
                                  fontSize: 11.5,
                                ),
                              ),
                              Text(
                                _emailReadOnly!,
                                style: const TextStyle(
                                  color: AppColors.darkTextSecondary,
                                  fontSize: 14.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 14),
                ],
                OxmiTextField(
                  controller: _phoneController,
                  label: 'Phone Number (Private)',
                  prefixIcon: Icons.phone_outlined,
                  keyboardType: TextInputType.phone,
                  validator: _loadedPrivate ? Validators.phone : null,
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _dobController,
                  label: 'Date of Birth (Private)',
                  prefixIcon: Icons.cake_outlined,
                  readOnly: true,
                  onTap: _pickDob,
                ),
                const SizedBox(height: 14),
                OxmiTextField(
                  controller: _addressController,
                  label: 'Address (Optional & Private)',
                  prefixIcon: Icons.location_on_outlined,
                  maxLines: 2,
                  validator: Validators.addressOptional,
                ),
                const SizedBox(height: 24),
                OxmiButton(
                  label: 'Save Changes',
                  isLoading: _saving,
                  onPressed: _save,
                ),
                const SizedBox(height: 20),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
