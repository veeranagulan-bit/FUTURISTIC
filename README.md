# BloodConnect — Every Drop Matters. Every Second Counts.

Smart blood donation, emergency blood request verification, geospatial donor matching, and hospital coordination platform.

## Architecture
- **Frontend**: React + Vite, Tailwind CSS, Framer Motion, Three.js + Rapier3D (`BloodstreamScene`), Leaflet + OpenStreetMap, Recharts, Socket.IO Client
- **Backend**: Node.js + Express, MongoDB Atlas / Mongoose (`2dsphere` geospatial indexing), Socket.IO, JWT + bcrypt, Nodemailer, Rate Limiting, Audit Logs

## Quick Start

### 1. Backend
```bash
cd backend
npm install
# Optional: set MONGODB_URI in .env for MongoDB Atlas (if empty, uses in-memory MongoDB with auto-seeded simulated demo data)
npm run dev
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

## Simulated Demo Accounts (Password: `Demo@1234`)
- **Donor (O+)**: `donor1@bloodconnect.demo`
- **Donor (O- Rare)**: `donor2@bloodconnect.demo`
- **Patient / Requester**: `requester@bloodconnect.demo`
- **Hospital (Verified)**: `hospital@bloodconnect.demo`
- **Admin**: `admin@bloodconnect.demo`

> **Medical & Safety Note**: Blood-group matching is not a substitute for clinical compatibility testing. Qualified blood-bank professionals perform final donor screening and cross-matching. Seeded data is clearly labeled as simulated demo data.
