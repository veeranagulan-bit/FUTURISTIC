import Donor from '../models/Donor.js';

export function calculateDistanceKm(coordsA, coordsB) {
  if (!coordsA || !coordsB || coordsA.length < 2 || coordsB.length < 2) return null;
  const [lon1, lat1] = coordsA;
  const [lon2, lat2] = coordsB;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

/**
 * Obfuscates donor coordinates (~450m grid) so public & ordinary users
 * never receive exact donor home coordinates.
 */
export function obfuscateCoordinates(coordinates) {
  if (!coordinates || coordinates.length < 2) return [76.9558, 11.0168];
  const [lng, lat] = coordinates;
  return [Number(lng.toFixed(2)), Number(lat.toFixed(2))];
}

/**
 * MongoDB 2dsphere geospatial query for consenting, available donors
 */
export async function findNearbyConsentingDonors({
  coordinates,
  radiusKm = 10,
  bloodGroups = null,
  excludeDonorIds = [],
  includeUnavailable = false,
}) {
  const query = {
    locationConsent: true,
    ...(includeUnavailable ? {} : { availability: true }),
    ...(bloodGroups?.length ? { bloodGroup: { $in: bloodGroups } } : {}),
    ...(excludeDonorIds.length ? { _id: { $nin: excludeDonorIds } } : {}),
    location: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates },
        $maxDistance: radiusKm * 1000,
      },
    },
  };

  const donors = await Donor.find(query)
    .populate('userId', 'name bloodGroup locationName isSimulated')
    .limit(50);

  return donors.map((d) => ({
    donor: d,
    distanceKm: calculateDistanceKm(coordinates, d.location?.coordinates),
  }));
}
