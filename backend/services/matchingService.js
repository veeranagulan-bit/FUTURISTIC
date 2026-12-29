import { findNearbyConsentingDonors, calculateDistanceKm } from './locationService.js';
import Donor from '../models/Donor.js';

// Validated RBC & Whole Blood compatibility ruleset (medical screening still required at blood bank)
const RBC_COMPATIBILITY = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

const PLASMA_COMPATIBILITY = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

export const RADIUS_TIERS_KM = [5, 10, 20];

export function getCompatibleDonorGroups(bloodGroup, component = 'Whole Blood') {
  if (component === 'Plasma') {
    return PLASMA_COMPATIBILITY[bloodGroup] || [bloodGroup];
  }
  return RBC_COMPATIBILITY[bloodGroup] || [bloodGroup];
}

function isWithinQuietHours(prefs) {
  if (!prefs?.quietHoursEnabled) return false;
  const now = new Date();
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const start = prefs.quietHoursStart || '23:00';
  const end = prefs.quietHoursEnd || '06:00';
  if (start <= end) return hhmm >= start && hhmm <= end;
  return hhmm >= start || hhmm <= end;
}

/**
 * Smart Donor Matching with configurable radius expansion (5 -> 10 -> 20 km).
 * Respects availability, locationConsent, declinedDonorIds, and quiet hours.
 */
export async function matchDonorsForRequest(bloodRequest, { minCandidates = 3 } = {}) {
  const compatibleGroups = getCompatibleDonorGroups(
    bloodRequest.bloodGroup,
    bloodRequest.bloodComponent
  );
  const excludeIds = [
    ...(bloodRequest.declinedDonorIds || []),
    ...(bloodRequest.notifiedDonorIds || []),
  ];

  let selectedRadiusKm = RADIUS_TIERS_KM[0];
  let candidates = [];

  for (const radiusKm of RADIUS_TIERS_KM) {
    selectedRadiusKm = radiusKm;
    const found = await findNearbyConsentingDonors({
      coordinates: bloodRequest.hospitalLocation.coordinates,
      radiusKm,
      bloodGroups: compatibleGroups,
      excludeDonorIds: excludeIds,
    });

    candidates = found.filter(({ donor }) => !isWithinQuietHours(donor.notificationPreferences));
    if (candidates.length >= minCandidates) break;
  }

  // Rank: exact blood group match first, then proximity
  candidates.sort((a, b) => {
    const aExact = a.donor.bloodGroup === bloodRequest.bloodGroup ? 0 : 1;
    const bExact = b.donor.bloodGroup === bloodRequest.bloodGroup ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
  });

  return {
    compatibleGroups,
    radiusKm: selectedRadiusKm,
    candidates,
    medicalDisclaimer:
      'Blood-group matching is not final clinical compatibility testing. Qualified blood-bank professionals must perform final donor screening and cross-matching.',
  };
}

/**
 * Finds ALL registered donors matching the requested blood group (or compatible groups),
 * calculates exact distance in km from the hospital, and sorts nearest first.
 */
export async function findAllRegisteredMatchingDonors(bloodRequest) {
  const excludeIds = [
    ...(bloodRequest.declinedDonorIds || []),
    ...(bloodRequest.notifiedDonorIds || []),
  ];

  const donors = await Donor.find({
    bloodGroup: bloodRequest.bloodGroup,
    availability: true,
    ...(excludeIds.length ? { _id: { $nin: excludeIds } } : {}),
  }).populate('userId', 'name email phone bloodGroup locationName fcmToken isSimulated');

  const candidates = donors
    .filter((d) => !isWithinQuietHours(d.notificationPreferences))
    .map((donor) => ({
      donor,
      distanceKm: calculateDistanceKm(
        bloodRequest.hospitalLocation?.coordinates,
        donor.location?.coordinates
      ),
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  return candidates;
}
