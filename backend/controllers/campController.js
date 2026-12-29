import DonationCamp from '../models/DonationCamp.js';
import { logAudit } from '../utils/audit.js';

export const listCamps = async (req, res, next) => {
  try {
    const { city, search } = req.query;
    const filter = {};
    if (city) filter.city = new RegExp(city, 'i');
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { organizer: new RegExp(search, 'i') },
        { address: new RegExp(search, 'i') },
      ];
    }
    const camps = await DonationCamp.find(filter).sort({ date: 1 });
    res.json({ success: true, camps });
  } catch (err) {
    next(err);
  }
};

export const createCamp = async (req, res, next) => {
  try {
    const {
      name,
      organizer,
      date,
      time,
      address,
      city = 'Bengaluru',
      coordinates = [77.5946, 12.9716],
      totalSlots = 100,
      contactPhone,
      description = '',
    } = req.body;

    if (!name || !organizer || !date || !time || !address || !contactPhone) {
      return res.status(400).json({ success: false, message: 'All required camp fields must be provided' });
    }

    const camp = await DonationCamp.create({
      name,
      organizer,
      date: new Date(date),
      time,
      address,
      city,
      coordinates: { type: 'Point', coordinates },
      totalSlots: Number(totalSlots),
      contactPhone,
      description,
    });

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'DONATION_CAMP_CREATED',
      targetModel: 'DonationCamp',
      targetId: camp._id,
      details: { name, city },
    });

    res.status(201).json({ success: true, camp });
  } catch (err) {
    next(err);
  }
};

export const registerForCamp = async (req, res, next) => {
  try {
    const camp = await DonationCamp.findById(req.params.id);
    if (!camp) {
      return res.status(404).json({ success: false, message: 'Donation camp not found' });
    }
    const already = camp.registeredUsers.some(
      (r) => String(r.userId) === String(req.user._id)
    );
    if (already) {
      return res.status(400).json({ success: false, message: 'You are already registered for this camp' });
    }
    if (camp.registeredUsers.length >= camp.totalSlots) {
      return res.status(400).json({ success: false, message: 'No registration slots remaining' });
    }

    camp.registeredUsers.push({
      userId: req.user._id,
      name: req.user.name,
      phone: req.user.phone,
      bloodGroup: req.user.bloodGroup || '',
    });
    await camp.save();

    res.json({ success: true, camp, message: 'Camp registration confirmed' });
  } catch (err) {
    next(err);
  }
};
