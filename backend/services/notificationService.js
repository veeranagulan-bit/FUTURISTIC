import nodemailer from 'nodemailer';
import Notification from '../models/Notification.js';
import DonorResponse from '../models/DonorResponse.js';

let mailer = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

async function sendEmailIfConfigured(to, subject, text) {
  if (!mailer || !to) return false;
  try {
    await mailer.sendMail({
      from: process.env.SMTP_FROM || 'BloodConnect <noreply@bloodconnect.org>',
      to,
      subject,
      text,
    });
    return true;
  } catch (err) {
    console.warn('Email dispatch skipped:', err.message);
    return false;
  }
}

export async function createAndEmitNotification(io, payload) {
  const doc = await Notification.create(payload);
  if (io && payload.userId) {
    io.to(`user:${payload.userId}`).emit('notification:new', doc);
  }
  return doc;
}

/**
 * Notify matched consenting donors via In-App + Normal SMS + Email with exact distance in km.
 * Never sends real emergency SMS in demo/development mode.
 */
export async function notifyMatchedDonors(io, request, candidates) {
  const created = [];
  for (const { donor, distanceKm } of candidates) {
    const user = donor.userId;
    if (!user) continue;
    const prefs = donor.notificationPreferences || { inApp: true, sms: true, email: true };
    const channels = [];
    if (prefs.inApp !== false) channels.push('in_app');
    if (prefs.sms !== false) channels.push('sms');
    if (prefs.email !== false) channels.push('email');
    if (prefs.push) channels.push('push');

    const distText = distanceKm != null ? `${distanceKm} km from your location` : 'nearby';
    const smsPreview = `[SMS to ${user.phone || user.name}] BloodConnect URGENT: ${request.bloodGroup} blood needed (${request.units} unit/s) at ${request.hospitalName} (${distText}). Open BloodConnect to ACCEPT with ETA or DECLINE. Ref: ${request.requestCode}`;
    const emailPreview = `[EMAIL to ${user.email}] Subject: Urgent ${request.bloodGroup} Blood Request (${distText}) — ${request.hospitalName} needs ${request.units} unit(s) of ${request.bloodGroup} ${request.bloodComponent}. Distance from you: ${distText}. Ref: ${request.requestCode}`;

    const notif = await createAndEmitNotification(io, {
      userId: user._id,
      title: `${request.bloodGroup} Needed • ${distanceKm != null ? `${distanceKm} km away` : 'Nearby'}`,
      message: `${request.hospitalName} needs ${request.units} unit(s) of ${request.bloodGroup} ${request.bloodComponent} (${distText}).`,
      type: 'emergency',
      requestId: request._id,
      deliveryChannel: channels.length ? channels : ['in_app', 'sms', 'email'],
      smsPreview,
      emailPreview,
      actionRequired: true,
      isSimulated: request.isSimulated || donor.isSimulated,
    });

    if (prefs.email !== false && !request.isSimulated && !donor.isSimulated) {
      await sendEmailIfConfigured(user.email, notif.title, `${notif.message}\n\n${emailPreview}`);
    }

    // Send high-priority Android FCM push for native APK ringtone channel
    if (process.env.FCM_SERVER_KEY && user.fcmToken) {
      try {
        await fetch('https://fcm.googleapis.com/fcm/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `key=${process.env.FCM_SERVER_KEY}`,
          },
          body: JSON.stringify({
            to: user.fcmToken,
            priority: 'high',
            notification: {
              title: `URGENT ${request.bloodGroup} Blood Needed`,
              body: `${request.hospitalName} (${distText})`,
              android_channel_id: 'bloodconnect_emergency_call',
              sound: 'default',
            },
            data: {
              requestId: String(request._id),
              requestCode: request.requestCode,
              bloodGroup: request.bloodGroup,
              hospitalName: request.hospitalName,
              distanceKm: String(distanceKm ?? ''),
            },
          }),
        });
      } catch (fcmErr) {
        console.warn('FCM push skipped:', fcmErr.message);
      }
    }

    if (io) {
      io.to(`user:${user._id}`).emit('donor:matched', {
        requestId: request._id,
        requestCode: request.requestCode,
        bloodGroup: request.bloodGroup,
        bloodComponent: request.bloodComponent,
        units: request.units,
        urgency: request.urgency,
        hospitalName: request.hospitalName,
        hospitalAddress: request.hospitalAddress,
        distanceKm,
        exactMatch: donor.bloodGroup === request.bloodGroup,
        donorAvailability: donor.availability,
      });
    }
    created.push(notif);
  }
  return created;
}

/**
 * Computes ETA summary & notifies requester + hospital when a donor responds.
 * When acceptedCount >= request.units, marks other donors' notifications as "Accepted by someone else".
 */
export async function notifyOnDonorResponse(io, request, donorResponse) {
  const accepted = await DonorResponse.find({
    requestId: request._id,
    response: 'accepted',
  }).sort({ etaMinutes: 1 });

  const acceptedCount = accepted.length;
  const capacityFilled = acceptedCount >= request.units;
  const etas = accepted.map((r) => r.etaMinutes).filter((v) => typeof v === 'number');
  const earliestEta = etas.length ? Math.min(...etas) : null;
  const within30Count = etas.filter((v) => v <= 30).length;

  const summaryMsg =
    donorResponse.response === 'accepted'
      ? `${acceptedCount} of ${request.units} unit(s) accepted for ${request.requestCode}.${
          earliestEta ? ` Fastest arrival ETA: ${earliestEta} mins (${within30Count} within 30 mins).` : ''
        }`
      : `A donor declined ${request.requestCode}. Matching continues with other candidates.`;

  await createAndEmitNotification(io, {
    userId: request.requesterId,
    title:
      donorResponse.response === 'accepted'
        ? `${acceptedCount}/${request.units} Unit(s) Accepted`
        : 'Donor Response Update',
    message: summaryMsg,
    type: 'response',
    requestId: request._id,
    deliveryChannel: ['in_app', 'sms', 'email'],
    smsPreview: `[SMS] BloodConnect: ${summaryMsg}`,
    emailPreview: `[EMAIL] BloodConnect Update: ${summaryMsg}`,
    isSimulated: request.isSimulated,
  });

  // Update the responding donor's own notification
  await Notification.updateMany(
    { requestId: request._id, userId: donorResponse.userId, type: 'emergency' },
    { actionRequired: false, actionTaken: donorResponse.response }
  );

  // If required units are now fully covered, mark all OTHER donors' notifications as "filled_by_other"
  if (capacityFilled && donorResponse.response === 'accepted') {
    const acceptedUserIds = accepted.map((a) => a.userId);
    await Notification.updateMany(
      {
        requestId: request._id,
        type: 'emergency',
        userId: { $nin: acceptedUserIds },
        actionTaken: null,
      },
      {
        actionRequired: false,
        actionTaken: 'filled_by_other',
        title: `${request.requestCode} — Accepted by someone else`,
        message: `All ${request.units} required unit(s) of ${request.bloodGroup} for ${request.hospitalName} have been accepted by other donor(s). Thank you!`,
      }
    );
  }

  if (io) {
    const payload = {
      requestId: request._id,
      requestCode: request.requestCode,
      units: request.units,
      acceptedCount,
      capacityFilled,
      earliestEta,
      within30Count,
      latestResponse: donorResponse,
    };
    io.to(`user:${request.requesterId}`).emit('donor:response', payload);
    io.to(`hospital:${request.hospitalId}`).emit('donor:response', payload);
    io.to('role:admin').emit('donor:response', payload);
    io.to('role:donor').emit('request:updated', payload);
  }

  return { acceptedCount, capacityFilled, earliestEta, within30Count };
}
