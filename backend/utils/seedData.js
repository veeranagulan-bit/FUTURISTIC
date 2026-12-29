import bcrypt from 'bcryptjs';
import User, { BLOOD_GROUPS } from '../models/User.js';
import Donor from '../models/Donor.js';
import Hospital from '../models/Hospital.js';
import BloodInventory from '../models/BloodInventory.js';
import BloodRequest from '../models/BloodRequest.js';
import DonorResponse from '../models/DonorResponse.js';
import Donation from '../models/Donation.js';
import Certificate from '../models/Certificate.js';
import DonationCamp from '../models/DonationCamp.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';

export async function seedIfEmpty() {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0) return;

  console.log('🌱 Seeding Coimbatore simulated demo data for BloodConnect...');
  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  // 1. Create Demo Users (Base: Coimbatore, Tamil Nadu)
  const [adminUser, requesterUser, hospitalUser, pendingHospitalUser, ...donorUsers] =
    await User.insertMany([
      {
        name: 'Dr. Kavya Menon (Admin)',
        memberId: 'BC-ADM-1001',
        email: 'admin@bloodconnect.demo',
        phone: '+91-90000-00001',
        passwordHash,
        role: 'admin',
        locationName: 'Race Course, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Arjun Sharma (Requester)',
        memberId: 'BC-PAT-1001',
        email: 'requester@bloodconnect.demo',
        phone: '+91-90000-00002',
        passwordHash,
        role: 'requester',
        bloodGroup: 'O+',
        locationName: 'RS Puram, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Dr. Priya Nair (PSG Hospitals)',
        memberId: 'BC-HSP-1001',
        email: 'hospital@bloodconnect.demo',
        phone: '+91-90000-00003',
        passwordHash,
        role: 'hospital',
        locationName: 'Peelamedu, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Dr. Rohan Verma (Kaveri Emergency Clinic)',
        email: 'pendinghospital@bloodconnect.demo',
        phone: '+91-90000-00004',
        passwordHash,
        role: 'hospital',
        locationName: 'DB Road, RS Puram, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Aarav Patel',
        email: 'donor1@bloodconnect.demo',
        phone: '+91-90000-10001',
        passwordHash,
        role: 'donor',
        bloodGroup: 'O+',
        locationName: 'Gandhipuram, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Sneha Reddy',
        email: 'donor2@bloodconnect.demo',
        phone: '+91-90000-10002',
        passwordHash,
        role: 'donor',
        bloodGroup: 'O-',
        locationName: 'RS Puram, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Vikram Iyer',
        email: 'donor3@bloodconnect.demo',
        phone: '+91-90000-10003',
        passwordHash,
        role: 'donor',
        bloodGroup: 'A+',
        locationName: 'Peelamedu, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Ananya Krishnan',
        email: 'donor4@bloodconnect.demo',
        phone: '+91-90000-10004',
        passwordHash,
        role: 'donor',
        bloodGroup: 'B+',
        locationName: 'Saibaba Colony, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
      {
        name: 'Karthik Raj',
        email: 'donor5@bloodconnect.demo',
        phone: '+91-90000-10005',
        passwordHash,
        role: 'donor',
        bloodGroup: 'AB-',
        locationName: 'Singanallur, Coimbatore',
        termsAccepted: true,
        isSimulated: true,
      },
    ]);

  // 2. Coimbatore Hospitals, Blood Banks & Emergency Clinics
  const hospitals = await Hospital.insertMany([
    {
      name: 'PSG Hospitals Blood Bank & Trauma Center (Demo)',
      type: 'hospital',
      email: 'bloodbank@psghospitals.demo',
      phone: '+91-422-2570170',
      address: 'Avinashi Road, Peelamedu, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [77.0028, 11.0183] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-001',
      authorizedUsers: [hospitalUser._id],
      operatingHours: '24/7 Emergency Trauma & Blood Bank',
      isSimulated: true,
    },
    {
      name: 'Coimbatore Medical College Hospital (CMCH) Blood Bank (Demo)',
      type: 'hospital',
      email: 'bloodbank@cmch.demo',
      phone: '+91-422-2301393',
      address: 'Trichy Road, Gopalapuram, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9682, 11.0018] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-002',
      authorizedUsers: [],
      operatingHours: '24/7 Government Tertiary Blood Bank',
      isSimulated: true,
    },
    {
      name: 'G. Kuppuswamy Naidu Memorial (GKNM) Hospital Blood Bank (Demo)',
      type: 'hospital',
      email: 'bloodbank@gknm.demo',
      phone: '+91-422-2245000',
      address: 'Nethaji Road, Pappanaickenpalayam, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9813, 11.0114] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-003',
      authorizedUsers: [],
      operatingHours: '24/7 Emergency & Cardiac Blood Bank',
      isSimulated: true,
    },
    {
      name: 'KMCH (Kovai Medical Center) Emergency & Blood Bank (Demo)',
      type: 'hospital',
      email: 'bloodbank@kmch.demo',
      phone: '+91-422-4323800',
      address: '99 Avinashi Road, Sitra, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [77.0398, 11.0416] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-004',
      authorizedUsers: [],
      operatingHours: '24/7 Level-1 Trauma & Blood Centre',
      isSimulated: true,
    },
    {
      name: 'Sri Ramakrishna Hospital Blood Bank (Demo)',
      type: 'hospital',
      email: 'bloodbank@sriramakrishna.demo',
      phone: '+91-422-4500000',
      address: '395 Sarojini Naidu Road, Siddhapudur, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9765, 11.0246] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-005',
      authorizedUsers: [],
      operatingHours: '24/7 Emergency Blood Bank',
      isSimulated: true,
    },
    {
      name: 'GEM Hospital & Emergency Clinic (Demo)',
      type: 'hospital',
      email: 'emergency@gemhospital.demo',
      phone: '+91-422-2325100',
      address: '45 Pankaja Mill Road, Ramanathapuram, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9942, 10.9968] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-006',
      authorizedUsers: [],
      operatingHours: '24/7 Emergency Clinic & Surgical Support',
      isSimulated: true,
    },
    {
      name: 'Royal Care Super Speciality Emergency Clinic & Blood Bank (Demo)',
      type: 'hospital',
      email: 'care@royalcare.demo',
      phone: '+91-422-2227000',
      address: '1/520 L&T Bypass Road, Neelambur, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [77.0812, 11.0642] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-007',
      authorizedUsers: [],
      operatingHours: '24/7 Highway Trauma & Emergency Clinic',
      isSimulated: true,
    },
    {
      name: 'Indian Red Cross Society Blood Bank Coimbatore (Demo)',
      type: 'blood_bank',
      email: 'ircs@coimbatore.demo',
      phone: '+91-422-2221484',
      address: 'Huzur Road, Race Course, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9708, 11.0005] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-008',
      authorizedUsers: [],
      operatingHours: '24/7 Regional Blood Bank',
      isSimulated: true,
    },
    {
      name: 'IMA Rotary Blood Bank Coimbatore (Demo)',
      type: 'blood_bank',
      email: 'imarotary@coimbatore.demo',
      phone: '+91-422-2222345',
      address: 'Race Course Road, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9735, 11.0042] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-009',
      authorizedUsers: [],
      operatingHours: '24/7 Component & Whole Blood Bank',
      isSimulated: true,
    },
    {
      name: 'Shanthi Social Services (SSS) Blood Bank (Demo)',
      type: 'blood_bank',
      email: 'bloodbank@shanthitrust.demo',
      phone: '+91-422-2274900',
      address: 'Trichy Road, Singanallur, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [77.0289, 10.9985] },
      verificationStatus: 'verified',
      licenseNumber: 'TN-CBE-BB-2024-010',
      authorizedUsers: [],
      operatingHours: '07:00 AM - 10:00 PM',
      isSimulated: true,
    },
    {
      name: 'Kaveri Emergency Clinic & Blood Care (Demo)',
      type: 'hospital',
      email: 'verify@kaveriemergency.demo',
      phone: '+91-422-4000109',
      address: 'DB Road, RS Puram, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9512, 11.0089] },
      verificationStatus: 'pending',
      licenseNumber: 'TN-CBE-BB-2026-109',
      authorizedUsers: [pendingHospitalUser._id],
      operatingHours: '24/7 Emergency Clinic',
      isSimulated: true,
    },
  ]);

  const [psgHospital, cmchHospital, gknmHospital, kmchHospital] = hospitals;

  // 3. Create Blood Inventory for verified Coimbatore hospitals & blood banks
  const inventoryDocs = [];
  const sampleUnits = {
    'A+': 16,
    'A-': 4,
    'B+': 20,
    'B-': 3,
    'AB+': 8,
    'AB-': 2,
    'O+': 24,
    'O-': 6,
  };
  for (const hosp of hospitals.filter((h) => h.verificationStatus === 'verified')) {
    for (const bg of BLOOD_GROUPS) {
      inventoryDocs.push({
        hospitalId: hosp._id,
        bloodGroup: bg,
        units: sampleUnits[bg],
        minThreshold: bg.includes('-') ? 4 : 8,
        history: [
          {
            previousUnits: 0,
            newUnits: sampleUnits[bg],
            change: sampleUnits[bg],
            reason: 'Initial Coimbatore simulated stock calibration',
            updatedBy: hospitalUser._id,
          },
        ],
      });
    }
  }
  await BloodInventory.insertMany(inventoryDocs);

  // 4. Create Donor Profiles with Coimbatore 2dsphere coordinates
  const donorCoords = [
    { coords: [76.9661, 11.0183], area: 'Gandhipuram, Coimbatore', donations: 4 },
    { coords: [76.9512, 11.0089], area: 'RS Puram, Coimbatore', donations: 7 },
    { coords: [77.001, 11.024], area: 'Peelamedu, Coimbatore', donations: 2 },
    { coords: [76.9438, 11.0276], area: 'Saibaba Colony, Coimbatore', donations: 1 },
    { coords: [77.0289, 10.9985], area: 'Singanallur, Coimbatore', donations: 5 },
  ];

  const donors = await Donor.insertMany(
    donorUsers.map((u, idx) => ({
      userId: u._id,
      donorCode: `BC-CBE-${1001 + idx}`,
      bloodGroup: u.bloodGroup,
      location: { type: 'Point', coordinates: donorCoords[idx].coords },
      approximateArea: donorCoords[idx].area,
      availability: true,
      locationConsent: true,
      totalDonations: donorCoords[idx].donations,
      lastDonationDate: new Date(Date.now() - (120 + idx * 15) * 86400000),
      isSimulated: true,
    }))
  );

  // 5. Sample Donations & Blood Hero Certificates
  const [don1, don2] = await Donation.insertMany([
    {
      donorId: donors[0]._id,
      userId: donorUsers[0]._id,
      hospitalId: psgHospital._id,
      bloodGroup: 'O+',
      units: 1,
      donationDate: new Date(Date.now() - 120 * 86400000),
      confirmationStatus: 'verified',
      notes: 'Verified voluntary whole blood donation at PSG Hospitals, Coimbatore',
      isSimulated: true,
    },
    {
      donorId: donors[1]._id,
      userId: donorUsers[1]._id,
      hospitalId: cmchHospital._id,
      bloodGroup: 'O-',
      units: 1,
      donationDate: new Date(Date.now() - 135 * 86400000),
      confirmationStatus: 'verified',
      notes: 'Emergency rare O- trauma support at CMCH Coimbatore',
      isSimulated: true,
    },
  ]);

  await Certificate.insertMany([
    {
      donorId: donors[0]._id,
      userId: donorUsers[0]._id,
      donationId: don1._id,
      badgeName: 'First Step Hero',
      title: 'Certificate of Voluntary Blood Donation',
      certificateCode: 'BC-CBE-CERT-001',
      issuedBy: psgHospital.name,
      isSimulated: true,
    },
    {
      donorId: donors[1]._id,
      userId: donorUsers[1]._id,
      donationId: don2._id,
      badgeName: 'Life Saver',
      title: 'Rare Blood Group Emergency Support Recognition',
      certificateCode: 'BC-CBE-CERT-002',
      issuedBy: cmchHospital.name,
      isSimulated: true,
    },
  ]);

  // 6. Sample Emergency Requests in Coimbatore
  const requests = await BloodRequest.insertMany([
    {
      requestCode: 'BC-CBE-2026-101',
      requesterId: requesterUser._id,
      hospitalId: psgHospital._id,
      hospitalName: psgHospital.name,
      hospitalAddress: psgHospital.address,
      hospitalLocation: psgHospital.coordinates,
      patientName: 'Meera Nair (Simulated)',
      contactPhone: '+91-90000-00002',
      bloodGroup: 'O+',
      bloodComponent: 'Packed RBC',
      units: 2,
      urgency: 'critical',
      requiredDate: new Date(Date.now() + 3 * 3600000),
      additionalInfo: 'Surgical trauma standby at PSG Peelamedu (Simulated demo)',
      status: 'Responses Received',
      verifiedBy: hospitalUser._id,
      verifiedAt: new Date(Date.now() - 25 * 60000),
      notifiedRadiusKm: 10,
      notifiedDonorIds: [donors[0]._id, donors[1]._id],
      statusHistory: [
        { status: 'Submitted', note: 'Request submitted by requester' },
        { status: 'Verified', note: 'Verified by PSG Hospitals Coimbatore staff', updatedBy: hospitalUser._id },
        { status: 'Donors Notified', note: 'Notified matching donors within 10 km in Coimbatore' },
        { status: 'Responses Received', note: '2 consenting donors responded with ETA' },
      ],
      isSimulated: true,
    },
    {
      requestCode: 'BC-CBE-2026-102',
      requesterId: requesterUser._id,
      hospitalId: psgHospital._id,
      hospitalName: psgHospital.name,
      hospitalAddress: psgHospital.address,
      hospitalLocation: psgHospital.coordinates,
      patientName: 'Ramesh Rao (Simulated)',
      contactPhone: '+91-90000-00002',
      bloodGroup: 'AB-',
      bloodComponent: 'Whole Blood',
      units: 1,
      urgency: 'urgent',
      requiredDate: new Date(Date.now() + 8 * 3600000),
      additionalInfo: 'Rare AB- unit needed for oncology care',
      status: 'Awaiting Hospital Verification',
      statusHistory: [{ status: 'Awaiting Hospital Verification', note: 'Pending hospital staff review' }],
      isSimulated: true,
    },
    {
      requestCode: 'BC-CBE-2026-103',
      requesterId: requesterUser._id,
      hospitalId: gknmHospital._id,
      hospitalName: gknmHospital.name,
      hospitalAddress: gknmHospital.address,
      hospitalLocation: gknmHospital.coordinates,
      patientName: 'Lakshmi Devi (Simulated)',
      contactPhone: '+91-90000-00002',
      bloodGroup: 'B+',
      bloodComponent: 'Platelets',
      units: 2,
      urgency: 'normal',
      requiredDate: new Date(Date.now() - 2 * 86400000),
      status: 'Fulfilled',
      verifiedBy: hospitalUser._id,
      verifiedAt: new Date(Date.now() - 3 * 86400000),
      isSimulated: true,
    },
    {
      requestCode: 'BC-CBE-2026-104',
      requesterId: requesterUser._id,
      hospitalId: kmchHospital._id,
      hospitalName: kmchHospital.name,
      hospitalAddress: kmchHospital.address,
      hospitalLocation: kmchHospital.coordinates,
      patientName: 'Suresh Babu (Simulated)',
      contactPhone: '+91-90000-00002',
      bloodGroup: 'A+',
      bloodComponent: 'Whole Blood',
      units: 1,
      urgency: 'urgent',
      requiredDate: new Date(Date.now() - 5 * 86400000),
      status: 'Fulfilled',
      isSimulated: true,
    },
  ]);

  // 7. Donor Responses with ETA & Location Consent
  await DonorResponse.insertMany([
    {
      requestId: requests[0]._id,
      donorId: donors[0]._id,
      userId: donorUsers[0]._id,
      response: 'accepted',
      etaMinutes: 18,
      shareLocationForRequest: true,
      donorCoordinates: [76.9661, 11.0183],
      distanceKm: 4.0,
      notes: 'Leaving from Gandhipuram via Avinashi Road',
      coordinationStatus: 'coordinated',
    },
    {
      requestId: requests[0]._id,
      donorId: donors[1]._id,
      userId: donorUsers[1]._id,
      response: 'accepted',
      etaMinutes: 28,
      shareLocationForRequest: true,
      donorCoordinates: [76.9512, 11.0089],
      distanceKm: 5.7,
      notes: 'Starting from RS Puram',
      coordinationStatus: 'pending',
    },
  ]);

  // 8. Coimbatore Donation Camps
  await DonationCamp.insertMany([
    {
      name: 'PSG Tech & Peelamedu Mega Blood Drive (Demo)',
      organizer: 'PSG Hospitals & Rotary Coimbatore',
      hospitalId: psgHospital._id,
      date: new Date(Date.now() + 5 * 86400000),
      time: '09:30 AM - 04:30 PM',
      address: 'Avinashi Road, Peelamedu, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [77.0028, 11.0245] },
      totalSlots: 150,
      contactPhone: '+91-422-2570170',
      description: 'Voluntary blood donation camp with digital donor card onboarding.',
      status: 'upcoming',
      isSimulated: true,
    },
    {
      name: 'RS Puram & Brookefields Community Blood Camp (Demo)',
      organizer: 'Indian Red Cross Society Coimbatore',
      hospitalId: cmchHospital._id,
      date: new Date(Date.now() + 12 * 86400000),
      time: '10:00 AM - 03:30 PM',
      address: 'DB Road, RS Puram, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [76.9512, 11.0089] },
      totalSlots: 120,
      contactPhone: '+91-422-2221484',
      description: 'Community voluntary blood donation camp.',
      status: 'upcoming',
      isSimulated: true,
    },
    {
      name: 'TIDEL Park IT Corridor Lifesavers Camp (Demo)',
      organizer: 'KMCH & Shanthi Social Services',
      hospitalId: kmchHospital._id,
      date: new Date(Date.now() + 20 * 86400000),
      time: '09:00 AM - 03:00 PM',
      address: 'ELCOT SEZ, Vilankurichi Road, Peelamedu, Coimbatore',
      city: 'Coimbatore',
      coordinates: { type: 'Point', coordinates: [77.0225, 11.0315] },
      totalSlots: 180,
      contactPhone: '+91-422-4323800',
      description: 'IT park blood donation drive supporting rare blood group registry.',
      status: 'upcoming',
      isSimulated: true,
    },
  ]);

  // 9. Sample Notifications
  await Notification.insertMany([
    {
      userId: donorUsers[0]._id,
      title: 'O+ Needed • 4.0 km away',
      message: 'PSG Hospitals Blood Bank & Trauma Center needs 2 unit(s) of O+ Packed RBC (4.0 km from your location).',
      type: 'emergency',
      requestId: requests[0]._id,
      deliveryChannel: ['in_app', 'sms', 'email'],
      smsPreview: '[SMS to +91-90000-10001] BloodConnect URGENT: O+ blood needed (2 unit/s) at PSG Hospitals Coimbatore (4.0 km from your location).',
      emailPreview: '[EMAIL to donor1@bloodconnect.demo] Urgent O+ Blood Request (4.0 km from your location) at PSG Hospitals Coimbatore.',
      actionRequired: true,
      actionTaken: 'accepted',
      isSimulated: true,
    },
    {
      userId: requesterUser._id,
      title: '2/2 Unit(s) Accepted',
      message: '2 of 2 unit(s) accepted for BC-CBE-2026-101. Earliest arrival ETA: 18 mins.',
      type: 'response',
      requestId: requests[0]._id,
      deliveryChannel: ['in_app', 'sms', 'email'],
      smsPreview: '[SMS] BloodConnect: 2 donors accepted BC-CBE-2026-101. Earliest arrival: 18 mins.',
      isSimulated: true,
    },
  ]);

  await AuditLog.create({
    actorId: adminUser._id,
    actorRole: 'admin',
    action: 'COIMBATORE_SEED_INITIALIZED',
    targetModel: 'System',
    details: { message: 'Coimbatore hospitals, blood banks, emergency clinics & demo dataset initialized' },
  });

  console.log('✅ Coimbatore simulated demo data seeded successfully.');
}

// Allow running directly: node utils/seedData.js
if (process.argv[1]?.endsWith('seedData.js')) {
  import('dotenv/config').then(async () => {
    const { connectDB, disconnectDB } = await import('../config/db.js');
    await connectDB();
    await seedIfEmpty();
    await disconnectDB();
    process.exit(0);
  });
}
