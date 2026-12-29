import Hospital from '../models/Hospital.js';
import BloodInventory from '../models/BloodInventory.js';
import { BLOOD_GROUPS } from '../models/User.js';
import { logAudit } from '../utils/audit.js';

export const listHospitals = async (req, res, next) => {
  try {
    const { verifiedOnly, city, type } = req.query;
    const filter = {};
    if (verifiedOnly === 'true') filter.verificationStatus = 'verified';
    if (city) filter.city = new RegExp(city, 'i');
    if (type) filter.type = type;

    const hospitals = await Hospital.find(filter).sort({ verificationStatus: -1, name: 1 });
    res.json({ success: true, hospitals });
  } catch (err) {
    next(err);
  }
};

export const getMyHospital = async (req, res, next) => {
  try {
    const hospital = await Hospital.findOne({ authorizedUsers: req.user._id });
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'No hospital linked to this account' });
    }
    res.json({ success: true, hospital });
  } catch (err) {
    next(err);
  }
};

export const updateHospitalProfile = async (req, res, next) => {
  try {
    const { name, phone, address, city, operatingHours, licenseNumber } = req.body;
    const hospital = await Hospital.findOneAndUpdate(
      { _id: req.params.id, authorizedUsers: req.user._id },
      { name, phone, address, city, operatingHours, licenseNumber },
      { new: true }
    );
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found or unauthorized' });
    }
    res.json({ success: true, hospital });
  } catch (err) {
    next(err);
  }
};

export const getInventory = async (req, res, next) => {
  try {
    const { hospitalId, bloodGroup } = req.query;
    const filter = {};
    if (hospitalId) filter.hospitalId = hospitalId;
    if (bloodGroup) filter.bloodGroup = bloodGroup;

    const inventory = await BloodInventory.find(filter)
      .populate('hospitalId', 'name city address type verificationStatus')
      .sort({ bloodGroup: 1 });

    // Aggregated summary across verified blood banks for public Blood Group Availability
    const summary = {};
    for (const bg of BLOOD_GROUPS) summary[bg] = 0;
    for (const item of inventory) {
      if (item.hospitalId?.verificationStatus === 'verified') {
        summary[item.bloodGroup] = (summary[item.bloodGroup] || 0) + item.units;
      }
    }

    res.json({ success: true, inventory, summary });
  } catch (err) {
    next(err);
  }
};

export const updateInventory = async (req, res, next) => {
  try {
    const { hospitalId, bloodGroup, units, reason = 'Manual stock update' } = req.body;
    if (!hospitalId || !BLOOD_GROUPS.includes(bloodGroup) || units == null || Number(units) < 0) {
      return res.status(400).json({ success: false, message: 'Valid hospitalId, bloodGroup, and non-negative units required' });
    }

    if (req.user.role === 'hospital') {
      const hospital = await Hospital.findOne({
        _id: hospitalId,
        authorizedUsers: req.user._id,
        verificationStatus: 'verified',
      });
      if (!hospital) {
        return res.status(403).json({
          success: false,
          message: 'Only verified hospital staff can update blood inventory',
        });
      }
    }

    let record = await BloodInventory.findOne({ hospitalId, bloodGroup });
    const prevUnits = record ? record.units : 0;
    const nextUnits = Number(units);

    if (!record) {
      record = await BloodInventory.create({
        hospitalId,
        bloodGroup,
        units: nextUnits,
        history: [
          {
            previousUnits: 0,
            newUnits: nextUnits,
            change: nextUnits,
            reason,
            updatedBy: req.user._id,
          },
        ],
      });
    } else {
      record.units = nextUnits;
      record.history.unshift({
        previousUnits: prevUnits,
        newUnits: nextUnits,
        change: nextUnits - prevUnits,
        reason,
        updatedBy: req.user._id,
      });
      record.history = record.history.slice(0, 30);
      await record.save();
    }

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'INVENTORY_UPDATED',
      targetModel: 'BloodInventory',
      targetId: record._id,
      details: { hospitalId, bloodGroup, previousUnits: prevUnits, newUnits: nextUnits, reason },
    });

    res.json({ success: true, record });
  } catch (err) {
    next(err);
  }
};
