import BloodRequest from '../models/BloodRequest.js';
import Hospital from '../models/Hospital.js';
import Donor from '../models/Donor.js';
import DonorResponse from '../models/DonorResponse.js';
import Donation from '../models/Donation.js';
import Certificate from '../models/Certificate.js';
import { matchDonorsForRequest, findAllRegisteredMatchingDonors } from '../services/matchingService.js';
import {
  createAndEmitNotification,
  notifyMatchedDonors,
  notifyOnDonorResponse,
} from '../services/notificationService.js';
import { calculateDistanceKm } from '../services/locationService.js';
import { logAudit } from '../utils/audit.js';

export const createBloodRequest = async (req, res, next) => {
  try {
    const {
      patientName,
      contactPhone,
      bloodGroup,
      bloodComponent = 'Whole Blood',
      units = 1,
      urgency = 'urgent',
      requiredDate,
      hospitalId,
      additionalInfo = '',
    } = req.body;

    if (!patientName || !contactPhone || !bloodGroup || !hospitalId || !requiredDate) {
      return res.status(400).json({ success: false, message: 'Missing required emergency request fields' });
    }

    const hospital = await Hospital.findById(hospitalId);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Selected hospital not found' });
    }

    const requestCode = `BC-REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const bloodRequest = await BloodRequest.create({
      requestCode,
      requesterId: req.user._id,
      hospitalId: hospital._id,
      hospitalName: hospital.name,
      hospitalAddress: hospital.address,
      hospitalLocation: hospital.coordinates,
      patientName,
      contactPhone,
      bloodGroup,
      bloodComponent,
      units: Number(units),
      urgency,
      requiredDate: new Date(requiredDate),
      additionalInfo,
      status: 'Awaiting Hospital Verification',
      statusHistory: [
        { status: 'Submitted', note: 'Emergency request submitted', updatedBy: req.user._id },
        { status: 'Awaiting Hospital Verification', note: `Routed to ${hospital.name} for verification` },
      ],
    });

    const io = req.app.get('io');

    // Immediately notify all registered donors matching the requested blood group via Email + SMS with distance in km
    const matchingCandidates = await findAllRegisteredMatchingDonors(bloodRequest);
    if (matchingCandidates.length > 0) {
      bloodRequest.notifiedDonorIds = matchingCandidates.map((c) => c.donor._id);
      bloodRequest.statusHistory.push({
        status: 'Donors Notified',
        note: `Email & SMS alerts dispatched to ${matchingCandidates.length} registered ${bloodGroup} donor(s) with hospital distance`,
      });
      await bloodRequest.save();
      await notifyMatchedDonors(io, bloodRequest, matchingCandidates);
    }

    if (io) {
      io.to(`hospital:${hospital._id}`).emit('request:created', bloodRequest);
      io.to('role:admin').emit('request:created', bloodRequest);
    }

    for (const staffId of hospital.authorizedUsers || []) {
      await createAndEmitNotification(io, {
        userId: staffId,
        title: `New ${bloodGroup} Request Awaiting Verification`,
        message: `${patientName} requires ${units} unit(s) of ${bloodGroup} (${urgency.toUpperCase()}). Ref: ${requestCode}`,
        type: 'verification',
        requestId: bloodRequest._id,
        deliveryChannel: ['in_app'],
      });
    }

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'BLOOD_REQUEST_CREATED',
      targetModel: 'BloodRequest',
      targetId: bloodRequest._id,
      details: {
        requestCode,
        bloodGroup,
        units,
        urgency,
        hospitalId: hospital._id,
        notifiedDonors: matchingCandidates.length,
      },
    });

    res.status(201).json({
      success: true,
      request: bloodRequest,
      notifiedCount: matchingCandidates.length,
    });
  } catch (err) {
    next(err);
  }
};

export const listBloodRequests = async (req, res, next) => {
  try {
    const { status, bloodGroup, scope } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (bloodGroup) filter.bloodGroup = bloodGroup;

    // Public anonymized emergency feed
    if (!req.user || scope === 'public') {
      const publicReqs = await BloodRequest.find({
        status: { $in: ['Verified', 'Donor Matching', 'Donors Notified', 'Responses Received', 'Hospital Coordination'] },
        ...(bloodGroup ? { bloodGroup } : {}),
      })
        .select('requestCode hospitalName hospitalAddress hospitalLocation bloodGroup bloodComponent units urgency requiredDate status createdAt isSimulated')
        .sort({ createdAt: -1 })
        .limit(20);
      return res.json({ success: true, requests: publicReqs });
    }

    if (req.user.role === 'requester') {
      filter.requesterId = req.user._id;
    } else if (req.user.role === 'hospital') {
      const hospitals = await Hospital.find({ authorizedUsers: req.user._id }).select('_id');
      filter.hospitalId = { $in: hospitals.map((h) => h._id) };
    } else if (req.user.role === 'donor') {
      const donor = await Donor.findOne({ userId: req.user._id });
      filter.status = {
        $in: [
          'Awaiting Hospital Verification',
          'Verified',
          'Donor Matching',
          'Donors Notified',
          'Responses Received',
          'Hospital Coordination',
        ],
      };
      if (donor) {
        filter.declinedDonorIds = { $ne: donor._id };
      }

      const requests = await BloodRequest.find(filter).sort({ createdAt: -1 }).limit(100);
      const reqIds = requests.map((r) => r._id);
      const allResponses = await DonorResponse.find({
        requestId: { $in: reqIds },
        response: 'accepted',
      });

      const enriched = requests.map((r) => {
        const acceptedForReq = allResponses.filter((resp) => String(resp.requestId) === String(r._id));
        const acceptedCount = acceptedForReq.length;
        const myAccepted = donor
          ? acceptedForReq.some((resp) => String(resp.donorId) === String(donor._id))
          : false;
        const distanceKm = donor
          ? calculateDistanceKm(r.hospitalLocation?.coordinates, donor.location?.coordinates)
          : null;

        return {
          ...r.toObject(),
          distanceKm,
          acceptedCount,
          myResponse: myAccepted ? 'accepted' : null,
          acceptedByOthers: acceptedCount >= r.units && !myAccepted,
        };
      });
      return res.json({ success: true, requests: enriched });
    }

    const requests = await BloodRequest.find(filter).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, requests });
  } catch (err) {
    next(err);
  }
};

export const getBloodRequestById = async (req, res, next) => {
  try {
    const request = await BloodRequest.findById(req.params.id).populate(
      'hospitalId',
      'name address phone city coordinates verificationStatus'
    );
    if (!request) {
      return res.status(404).json({ success: false, message: 'Blood request not found' });
    }

    const responses = await DonorResponse.find({ requestId: request._id })
      .populate({
        path: 'donorId',
        select: 'donorCode bloodGroup approximateArea totalDonations isSimulated',
        populate: { path: 'userId', select: 'name' },
      })
      .sort({ etaMinutes: 1 });

    const accepted = responses.filter((r) => r.response === 'accepted');
    const etas = accepted.map((r) => r.etaMinutes).filter((v) => typeof v === 'number');

    res.json({
      success: true,
      request,
      responses,
      summary: {
        acceptedCount: accepted.length,
        declinedCount: responses.length - accepted.length,
        earliestEta: etas.length ? Math.min(...etas) : null,
        within30Count: etas.filter((v) => v <= 30).length,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const verifyBloodRequest = async (req, res, next) => {
  try {
    const { action, rejectionReason = '' } = req.body;
    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Blood request not found' });
    }

    // Only verified hospital staff (or admin) can approve/reject
    if (req.user.role === 'hospital') {
      const hospital = await Hospital.findOne({
        _id: request.hospitalId,
        authorizedUsers: req.user._id,
        verificationStatus: 'verified',
      });
      if (!hospital) {
        return res.status(403).json({
          success: false,
          message: 'Only verified hospital staff authorized for this facility can verify requests',
        });
      }
    }

    const io = req.app.get('io');

    if (action === 'reject') {
      request.status = 'Rejected';
      request.rejectionReason = rejectionReason || 'Rejected during hospital review';
      request.statusHistory.push({
        status: 'Rejected',
        note: request.rejectionReason,
        updatedBy: req.user._id,
      });
      await request.save();

      await createAndEmitNotification(io, {
        userId: request.requesterId,
        title: `Request ${request.requestCode} Not Approved`,
        message: request.rejectionReason,
        type: 'verification',
        requestId: request._id,
      });

      if (io) io.to(`user:${request.requesterId}`).emit('request:updated', request);
      return res.json({ success: true, request });
    }

    // Approve -> Verify -> Smart Match -> Notify Donors
    request.verifiedBy = req.user._id;
    request.verifiedAt = new Date();
    request.status = 'Verified';
    request.statusHistory.push({
      status: 'Verified',
      note: 'Verified by authorized hospital staff',
      updatedBy: req.user._id,
    });

    const matchResult = await matchDonorsForRequest(request);
    request.notifiedRadiusKm = matchResult.radiusKm;
    const newlyNotifiedIds = matchResult.candidates.map((c) => c.donor._id);
    request.notifiedDonorIds = [...new Set([...request.notifiedDonorIds, ...newlyNotifiedIds])];

    request.status = matchResult.candidates.length > 0 ? 'Donors Notified' : 'Donor Matching';
    request.statusHistory.push({
      status: request.status,
      note: `Smart matching (${matchResult.radiusKm} km): ${matchResult.candidates.length} consenting donor(s) notified`,
      updatedBy: req.user._id,
    });

    await request.save();
    await notifyMatchedDonors(io, request, matchResult.candidates);

    await createAndEmitNotification(io, {
      userId: request.requesterId,
      title: `Request ${request.requestCode} Verified`,
      message: `Hospital verified your request and notified ${matchResult.candidates.length} matching donor(s) within ${matchResult.radiusKm} km.`,
      type: 'verification',
      requestId: request._id,
    });

    if (io) {
      io.to(`user:${request.requesterId}`).emit('request:verified', request);
      io.to(`user:${request.requesterId}`).emit('request:updated', request);
      io.to(`hospital:${request.hospitalId}`).emit('request:updated', request);
    }

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'BLOOD_REQUEST_VERIFIED',
      targetModel: 'BloodRequest',
      targetId: request._id,
      details: { notifiedCount: matchResult.candidates.length, radiusKm: matchResult.radiusKm },
    });

    res.json({
      success: true,
      request,
      matchedCount: matchResult.candidates.length,
      radiusKm: matchResult.radiusKm,
      medicalDisclaimer: matchResult.medicalDisclaimer,
    });
  } catch (err) {
    next(err);
  }
};

export const updateRequestStatus = async (req, res, next) => {
  try {
    const { status, note = '', fulfilledByDonorId = null } = req.body;
    const request = await BloodRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Blood request not found' });
    }

    request.status = status;
    request.statusHistory.push({
      status,
      note: note || `Status updated to ${status}`,
      updatedBy: req.user._id,
    });
    await request.save();

    if (status === 'Fulfilled' && fulfilledByDonorId) {
      const donor = await Donor.findById(fulfilledByDonorId);
      if (donor) {
        const donation = await Donation.create({
          donorId: donor._id,
          userId: donor.userId,
          hospitalId: request.hospitalId,
          requestId: request._id,
          bloodGroup: request.bloodGroup,
          units: 1,
          confirmationStatus: 'verified',
          notes: `Verified fulfilment for ${request.requestCode}`,
        });
        donor.totalDonations += 1;
        donor.lastDonationDate = new Date();
        await donor.save();

        const badgeName =
          donor.totalDonations >= 10
            ? 'BloodConnect Champion'
            : donor.totalDonations >= 5
            ? 'Community Hero'
            : donor.totalDonations >= 3
            ? 'Life Saver'
            : 'First Step Hero';

        await Certificate.create({
          donorId: donor._id,
          userId: donor.userId,
          donationId: donation._id,
          badgeName,
          title: `Verified Donation Certificate (${request.bloodGroup})`,
          certificateCode: `BC-CERT-${Date.now().toString().slice(-6)}`,
          issuedBy: request.hospitalName,
        });
      }
    }

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${request.requesterId}`).emit('request:updated', request);
      io.to(`hospital:${request.hospitalId}`).emit('request:updated', request);
    }

    await logAudit({
      actorId: req.user._id,
      actorRole: req.user.role,
      action: 'BLOOD_REQUEST_STATUS_UPDATED',
      targetModel: 'BloodRequest',
      targetId: request._id,
      details: { status, note },
    });

    res.json({ success: true, request });
  } catch (err) {
    next(err);
  }
};

export const getRequestResponses = async (req, res, next) => {
  try {
    const responses = await DonorResponse.find({ requestId: req.params.id })
      .populate({
        path: 'donorId',
        select: 'donorCode bloodGroup approximateArea totalDonations isSimulated',
        populate: { path: 'userId', select: 'name' },
      })
      .sort({ etaMinutes: 1 });

    const accepted = responses.filter((r) => r.response === 'accepted');
    const etas = accepted.map((r) => r.etaMinutes).filter((v) => typeof v === 'number');

    res.json({
      success: true,
      responses,
      summary: {
        acceptedCount: accepted.length,
        earliestEta: etas.length ? Math.min(...etas) : null,
        within30Count: etas.filter((v) => v <= 30).length,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const submitDonorResponse = async (req, res, next) => {
  try {
    const {
      requestId,
      response,
      etaMinutes = null,
      shareLocationForRequest = false,
      donorCoordinates = null,
      notes = '',
    } = req.body;

    if (!requestId || !['accepted', 'declined'].includes(response)) {
      return res.status(400).json({ success: false, message: 'Valid requestId and response (accepted/declined) required' });
    }
    if (response === 'accepted' && (!etaMinutes || Number(etaMinutes) < 5)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your estimated arrival time (ETA in minutes) when accepting',
      });
    }

    const request = await BloodRequest.findById(requestId);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Blood request not found' });
    }
    if (['Fulfilled', 'Rejected', 'Cancelled', 'Expired'].includes(request.status)) {
      return res.status(400).json({ success: false, message: `Request is already ${request.status}` });
    }

    const donor = await Donor.findOne({ userId: req.user._id });
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor profile not found' });
    }

    // Check if required units are already covered by other donors
    if (response === 'accepted') {
      const existingAccepted = await DonorResponse.find({
        requestId: request._id,
        response: 'accepted',
      });
      const alreadyAcceptedByMe = existingAccepted.some(
        (r) => String(r.donorId) === String(donor._id)
      );
      if (!alreadyAcceptedByMe && existingAccepted.length >= request.units) {
        return res.status(409).json({
          success: false,
          code: 'CAPACITY_FILLED',
          message: `Accepted by someone else — all ${request.units} required unit(s) have already been covered.`,
        });
      }
    }

    const sharedCoords =
      response === 'accepted' && shareLocationForRequest
        ? Array.isArray(donorCoordinates) && donorCoordinates.length === 2
          ? donorCoordinates.map(Number)
          : donor.location?.coordinates || null
        : null;

    if (sharedCoords && Array.isArray(donorCoordinates) && donorCoordinates.length === 2) {
      donor.location = { type: 'Point', coordinates: sharedCoords };
      await donor.save();
    }

    const distanceKm = calculateDistanceKm(
      request.hospitalLocation?.coordinates,
      sharedCoords || donor.location?.coordinates
    );

    const donorResponse = await DonorResponse.findOneAndUpdate(
      { requestId: request._id, donorId: donor._id },
      {
        requestId: request._id,
        donorId: donor._id,
        userId: req.user._id,
        response,
        etaMinutes: response === 'accepted' ? Number(etaMinutes) : null,
        shareLocationForRequest: response === 'accepted' ? Boolean(shareLocationForRequest) : false,
        donorCoordinates: sharedCoords,
        distanceKm,
        notes,
        timestamp: new Date(),
      },
      { upsert: true, new: true }
    );

    if (response === 'declined') {
      await BloodRequest.findByIdAndUpdate(request._id, {
        $addToSet: { declinedDonorIds: donor._id },
      });
    } else if (['Verified', 'Donor Matching', 'Donors Notified'].includes(request.status)) {
      request.status = 'Responses Received';
      request.statusHistory.push({
        status: 'Responses Received',
        note: `Donor ${donor.donorCode} accepted (ETA: ${etaMinutes} mins)`,
        updatedBy: req.user._id,
      });
      await request.save();
    }

    const io = req.app.get('io');
    const summary = await notifyOnDonorResponse(io, request, donorResponse);

    res.json({ success: true, donorResponse, summary });
  } catch (err) {
    next(err);
  }
};
