import Donor from '../models/Donor.js';
import User from '../models/User.js';
import Donation from '../models/Donation.js';
import Certificate from '../models/Certificate.js';
import { findNearbyConsentingDonors, obfuscateCoordinates } from '../services/locationService.js';
import { logAudit } from '../utils/audit.js';

export const getDonorProfile = async (req, res, next) => {
  try {
    const donor = await Donor.findOne({ userId: req.user._id }).populate(
      'userId',
      'name email phone locationName avatar isSimulated'
    );
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor profile not found' });
    }
    res.json({ success: true, donor });
  } catch (err) {
    next(err);
  }
};

export const updateDonorProfile = async (req, res, next) => {
  try {
    const {
      bloodGroup,
      coordinates,
      approximateArea,
      locationConsent,
      notificationPreferences,
      lastDonationDate,
    } = req.body;

    const updates = {};
    if (bloodGroup) {
      updates.bloodGroup = bloodGroup;
      await User.findByIdAndUpdate(req.user._id, { bloodGroup });
    }
    if (Array.isArray(coordinates) && coordinates.length === 2) {
      updates.location = { type: 'Point', coordinates: coordinates.map(Number) };
    }
    if (approximateArea !== undefined) updates.approximateArea = approximateArea;
    if (typeof locationConsent === 'boolean') {
      updates.locationConsent = locationConsent;
      updates.locationConsentUpdatedAt = new Date();
    }
    if (notificationPreferences) updates.notificationPreferences = notificationPreferences;
    if (lastDonationDate !== undefined) updates.lastDonationDate = lastDonationDate;

    const donor = await Donor.findOneAndUpdate({ userId: req.user._id }, updates, { new: true });
    res.json({ success: true, donor });
  } catch (err) {
    next(err);
  }
};

export const updateAvailability = async (req, res, next) => {
  try {
    const { availability } = req.body;
    if (typeof availability !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Boolean availability is required' });
    }
    const donor = await Donor.findOneAndUpdate(
      { userId: req.user._id },
      { availability },
      { new: true }
    );
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor profile not found' });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('donor:availabilityChanged', {
        donorId: donor._id,
        bloodGroup: donor.bloodGroup,
        availability: donor.availability,
      });
    }

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DONOR_AVAILABILITY_UPDATED',
      targetModel: 'Donor',
      targetId: donor._id,
      details: { availability },
    });

    res.json({ success: true, donor });
  } catch (err) {
    next(err);
  }
};

/**
 * Nearby donor search.
 * Public/ordinary users only receive obfuscated coordinates & approximate area (never phone/exact coords).
 */
export const getNearbyDonors = async (req, res, next) => {
  try {
    const lng = Number(req.query.lng || 76.9558);
    const lat = Number(req.query.lat || 11.0168);
    const radiusKm = Math.min(Number(req.query.radius || 15), 50);
    const bloodGroup = req.query.bloodGroup || '';
    const availableOnly = req.query.availableOnly !== 'false';

    const results = await findNearbyConsentingDonors({
      coordinates: [lng, lat],
      radiusKm,
      bloodGroups: bloodGroup ? [bloodGroup] : null,
      includeUnavailable: !availableOnly,
    });

    const isPrivileged = req.user && ['hospital', 'admin'].includes(req.user.role);

    const donors = results.map(({ donor, distanceKm }) => ({
      _id: donor._id,
      donorCode: donor.donorCode,
      bloodGroup: donor.bloodGroup,
      availability: donor.availability,
      approximateArea: donor.approximateArea,
      distanceKm,
      coordinates: obfuscateCoordinates(donor.location?.coordinates),
      totalDonations: donor.totalDonations,
      isSimulated: donor.isSimulated,
      ...(isPrivileged ? { displayName: donor.userId?.name } : {}),
    }));

    res.json({ success: true, count: donors.length, donors });
  } catch (err) {
    next(err);
  }
};

export const getDonorHistory = async (req, res, next) => {
  try {
    const donor = await Donor.findOne({ userId: req.user._id });
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor profile not found' });
    }
    const donations = await Donation.find({ donorId: donor._id })
      .populate('hospitalId', 'name city address')
      .sort({ donationDate: -1 });
    const certificates = await Certificate.find({ donorId: donor._id }).sort({ issuedAt: -1 });

    // Compute milestone badges from verified donation count
    const verifiedCount = donations.filter((d) => d.confirmationStatus === 'verified').length;
    const totalCount = Math.max(verifiedCount, donor.totalDonations || 0);
    const badges = [
      {
        name: 'First Step Hero',
        description: 'Completed your first verified voluntary blood donation',
        unlocked: totalCount >= 1,
        threshold: 1,
      },
      {
        name: 'Life Saver',
        description: 'Completed 3+ verified blood donations',
        unlocked: totalCount >= 3,
        threshold: 3,
      },
      {
        name: 'Community Hero',
        description: 'Completed 5+ verified blood donations',
        unlocked: totalCount >= 5,
        threshold: 5,
      },
      {
        name: 'BloodConnect Champion',
        description: 'Completed 10+ verified blood donations',
        unlocked: totalCount >= 10,
        threshold: 10,
      },
    ];

    res.json({
      success: true,
      totalDonations: totalCount,
      donations,
      certificates,
      badges,
    });
  } catch (err) {
    next(err);
  }
};

export const saveFcmToken = async (req, res, next) => {
  try {
    const { fcmToken } = req.body;
    if (!fcmToken) {
      return res.status(400).json({ success: false, message: 'fcmToken is required' });
    }
    await User.findByIdAndUpdate(req.user._id, { fcmToken });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
