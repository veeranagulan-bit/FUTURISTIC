import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User, { BLOOD_GROUPS, USER_ROLES } from '../models/User.js';
import Donor from '../models/Donor.js';
import Hospital from '../models/Hospital.js';
import { logAudit } from '../utils/audit.js';

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'bloodconnect_dev_jwt_secret_2026_secure',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      role = 'donor',
      bloodGroup = '',
      locationName = '',
      coordinates = [77.5946, 12.9716],
      hospitalName = '',
      hospitalAddress = '',
      licenseNumber = '',
      termsAccepted,
    } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({ success: false, message: 'All required fields must be provided' });
    }
    if (!termsAccepted) {
      return res.status(400).json({ success: false, message: 'You must accept the Terms & Privacy Policy' });
    }
    if (!USER_ROLES.includes(role) || role === 'admin') {
      return res.status(400).json({ success: false, message: 'Invalid role selected' });
    }
    if (role === 'donor' && !BLOOD_GROUPS.includes(bloodGroup)) {
      return res.status(400).json({ success: false, message: 'Valid blood group is required for donors' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    const prefixMap = { donor: 'BC-DNR', requester: 'BC-PAT', hospital: 'BC-HSP', admin: 'BC-ADM' };
    const memberId = `${prefixMap[role] || 'BC-USR'}-${Math.floor(100000 + Math.random() * 900000)}`;

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      memberId,
      email: email.toLowerCase(),
      phone,
      passwordHash,
      role,
      bloodGroup,
      locationName,
      termsAccepted: true,
    });

    if (role === 'donor') {
      await Donor.create({
        userId: user._id,
        donorCode: memberId,
        bloodGroup,
        location: { type: 'Point', coordinates },
        approximateArea: locationName || 'City Area',
        availability: true,
        locationConsent: true,
      });
    } else if (role === 'hospital') {
      await Hospital.create({
        name: hospitalName || `${name} Medical Center`,
        type: 'hospital',
        email: email.toLowerCase(),
        phone,
        address: hospitalAddress || locationName || 'Address pending verification',
        city: locationName || 'Bengaluru',
        coordinates: { type: 'Point', coordinates },
        verificationStatus: 'pending',
        licenseNumber,
        authorizedUsers: [user._id],
      });
    }

    await logAudit({
      actorId: user._id,
      actorRole: user.role,
      action: 'USER_REGISTERED',
      targetModel: 'User',
      targetId: user._id,
      details: { role: user.role, email: user.email },
      ipAddress: req.ip,
    });

    const token = signToken(user);
    const userObj = user.toObject();
    delete userObj.passwordHash;

    res.status(201).json({ success: true, token, user: userObj });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact support.' });
    }

    await logAudit({
      actorId: user._id,
      actorRole: user.role,
      action: 'USER_LOGIN',
      targetModel: 'User',
      targetId: user._id,
      ipAddress: req.ip,
    });

    const token = signToken(user);
    const userObj = user.toObject();
    delete userObj.passwordHash;

    res.json({ success: true, token, user: userObj });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, locationName, theme, avatar } = req.body;
    const updates = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (locationName !== undefined) updates.locationName = locationName;
    if (theme && ['light', 'dark'].includes(theme)) updates.theme = theme;
    if (avatar !== undefined) updates.avatar = avatar;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-passwordHash');
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Valid current and new password (6+ chars) required' });
    }
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    await logAudit({
      actorId: user._id,
      actorRole: user.role,
      action: 'PASSWORD_CHANGED',
      targetModel: 'User',
      targetId: user._id,
    });

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};
