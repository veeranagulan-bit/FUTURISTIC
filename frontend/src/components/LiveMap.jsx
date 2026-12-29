import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Circle, Polyline, useMap } from 'react-leaflet';
import { Crosshair } from 'lucide-react';

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

/**
 * Interactive Leaflet + OpenStreetMap component.
 * Displays approximate donor locations (red), verified hospitals/blood banks (blue),
 * donation camps (green), and emergency requests (amber).
 */
export default function LiveMap({
  center = [11.0168, 76.9558],
  radiusKm = 10,
  donors = [],
  hospitals = [],
  camps = [],
  requests = [],
  acceptingDonors = [],
  destinationCoords = null,
  height = '440px',
  onLocateUser,
}) {
  const [mapCenter, setMapCenter] = useState(center);

  useEffect(() => {
    setMapCenter(center);
  }, [center[0], center[1]]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = [pos.coords.latitude, pos.coords.longitude];
        setMapCenter(next);
        onLocateUser?.({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        // Permission denied or unavailable
      }
    );
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-card">
      <button
        type="button"
        onClick={handleUseMyLocation}
        className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#171717] px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white shadow-md border border-slate-200 dark:border-white/15 hover:bg-slate-50"
      >
        <Crosshair className="h-3.5 w-3.5 text-[#C62828]" />
        My Location
      </button>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2 rounded-xl bg-white/95 dark:bg-[#141824]/95 px-3 py-1.5 text-[11px] font-medium shadow-md border border-slate-200 dark:border-white/10">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C62828]" /> Donors (Approx.)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Hospitals / Blood Banks
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Donation Camps
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Active Requests
        </span>
      </div>

      <MapContainer
        center={mapCenter}
        zoom={12}
        style={{ height, width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={mapCenter} />

        {radiusKm > 0 && (
          <Circle
            center={mapCenter}
            radius={radiusKm * 1000}
            pathOptions={{ color: '#C62828', fillColor: '#C62828', fillOpacity: 0.06, weight: 1.5 }}
          />
        )}

        {/* Donors (approximate coordinates) */}
        {donors.map((d) => {
          const coords = d.coordinates;
          if (!coords || coords.length < 2) return null;
          return (
            <CircleMarker
              key={`donor-${d._id}`}
              center={[coords[1], coords[0]]}
              radius={8}
              pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#C62828', fillOpacity: 0.9 }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-[#C62828]">
                    Donor ({d.bloodGroup}) {d.isSimulated ? '• Simulated' : ''}
                  </p>
                  <p>Area: {d.approximateArea || 'Approximate Zone'}</p>
                  {d.distanceKm != null && <p>Distance: ~{d.distanceKm} km</p>}
                  <p>Status: {d.availability ? 'Available' : 'Unavailable'}</p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Hospitals & Blood Banks */}
        {hospitals.map((h) => {
          const coords = h.coordinates?.coordinates;
          if (!coords || coords.length < 2) return null;
          return (
            <CircleMarker
              key={`hosp-${h._id}`}
              center={[coords[1], coords[0]]}
              radius={9}
              pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#2563EB', fillOpacity: 0.95 }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-blue-700">{h.name}</p>
                  <p>{h.address}</p>
                  <p>Status: {h.verificationStatus.toUpperCase()}</p>
                  <p>{h.operatingHours}</p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Donation Camps */}
        {camps.map((c) => {
          const coords = c.coordinates?.coordinates;
          if (!coords || coords.length < 2) return null;
          return (
            <CircleMarker
              key={`camp-${c._id}`}
              center={[coords[1], coords[0]]}
              radius={8}
              pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#16A34A', fillOpacity: 0.95 }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-emerald-700">{c.name}</p>
                  <p>{c.address}</p>
                  <p>{new Date(c.date).toLocaleDateString()} • {c.time}</p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Emergency Requests */}
        {requests.map((r) => {
          const coords = r.hospitalLocation?.coordinates;
          if (!coords || coords.length < 2) return null;
          return (
            <CircleMarker
              key={`req-${r._id}`}
              center={[coords[1], coords[0]]}
              radius={10}
              pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#F59E0B', fillOpacity: 0.95 }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <p className="font-bold text-amber-700">
                    {r.requestCode} ({r.bloodGroup})
                  </p>
                  <p>{r.hospitalName}</p>
                  <p>Units: {r.units} • Urgency: {r.urgency.toUpperCase()}</p>
                  <p>Status: {r.status}</p>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Accepting Donors En Route (Location-Sharing Consented) */}
        {acceptingDonors.map((resp) => {
          const coords = resp.donorCoordinates;
          if (!coords || coords.length < 2) return null;
          return (
            <React.Fragment key={`enroute-${resp._id}`}>
              {destinationCoords && destinationCoords.length === 2 && (
                <Polyline
                  positions={[
                    [coords[1], coords[0]],
                    [destinationCoords[1], destinationCoords[0]],
                  ]}
                  pathOptions={{ color: '#16A34A', weight: 3, dashArray: '6 6' }}
                />
              )}
              <CircleMarker
                center={[coords[1], coords[0]]}
                radius={10}
                pathOptions={{ color: '#ffffff', weight: 2.5, fillColor: '#16A34A', fillOpacity: 1 }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-emerald-700">
                      Donor {resp.donorId?.donorCode} ({resp.donorId?.bloodGroup})
                    </p>
                    <p className="font-semibold">ETA: {resp.etaMinutes} min(s) • En Route</p>
                    {resp.distanceKm != null && <p>Distance: {resp.distanceKm} km</p>}
                    {resp.notes && <p className="italic">"{resp.notes}"</p>}
                  </div>
                </Popup>
              </CircleMarker>
            </React.Fragment>
          );
        })}
      </MapContainer>
    </div>
  );
}
