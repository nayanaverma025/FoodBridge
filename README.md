# FoodBridge — AI-Powered Food Donation & Redistribution Platform

**Tagline:** *"Rescue Food. Reduce Waste. Feed Communities."*

FoodBridge connects food donors (restaurants, hotels, commercial kitchens), NGOs/charities, volunteer couriers, and platform coordinators to rescue surplus edible food before it goes to waste.

---

## Key Capabilities

- **Four Role Experiences**:
  - **Food Donor**: Upload food photos, run Gemini visual food recognition, confirm mandatory food safety & handling checks, pin pickup coordinates on OpenStreetMap, accept/reject NGO requests.
  - **NGO / Charity**: Browse surplus marketplace, filter by category/quantity/distance, inspect transparent weighted Smart Matching scores, submit pickup requests (protected by single-NGO Firestore transactions).
  - **Volunteer Courier**: Claim accepted pickup tasks, view donor-to-NGO routes on Leaflet maps, advance delivery status through `PICKUP SCHEDULED → COLLECTED → DELIVERED → COMPLETED`.
  - **Admin Coordinator**: Monitor live vs. sample platform activity, verify partner organisations, and inspect status distribution.
- **Four Gemini AI Integrations** (`server.ts` using `@google/genai`, server-side only):
  1. **AI Food Recognition** (`/api/ai/food-recognize`): Suggests visible food type, category, description, and tags from an uploaded photo. Never claims visual recognition proves food safety or freshness; donor verification checkboxes are mandatory.
  2. **Intelligent NGO Matching** (`src/services/matchingEngine.ts` + `/api/ai/match-explain`): Deterministic weighted scoring (Proximity 30%, Category 20%, Quantity 20%, NGO Availability 15%, Timing 15%) with optional Gemini rationale. Never fabricates GPS coordinates or availability.
  3. **AI FoodBridge Assistant** (`/api/ai/assistant`): Integrated chat drawer guiding donors, NGOs, and volunteers through platform workflows.
  4. **AI Impact Insights** (`/api/ai/impact-insights`): Summarizes completed vs. sample redistribution records with explicit estimation formulas (`0.5 kg/meal`, `2.5 kg CO2e/kg`).
- **Interactive Maps & Analytics**: Leaflet + OpenStreetMap donor/NGO pins and route overlays; Recharts impact trends and category breakdowns.
- **Clearly Labelled Sample Mode**: Includes an Interactive Demo Mode and sample seed records (`isSample: true`) strictly separated from live Firebase Firestore transactions.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Leaflet, Recharts
- **Backend / API Proxy**: Node.js + Express (`server.ts`), `@google/genai`
- **Database & Auth**: Firebase Authentication & Cloud Firestore (`firebase-applet-config.json`, `firestore.rules`)

---

## Local Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` (never commit secrets):
   ```bash
   cp .env.example .env
   ```
   Set:
   - `GEMINI_API_KEY`: Your Google Gemini API key (used exclusively on the Express backend in `server.ts`, never exposed to the browser).
   - `FIREBASE_ADMIN_EMAIL` (optional): Coordinator email for `/api/admin/metrics`.

3. **Firebase Configuration**:
   - Ensure `firebase-applet-config.json` contains your Firebase project configuration (`projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`).
   - Enable **Google Sign-In** (and optionally Email/Password) in Firebase Authentication Console.
   - Deploy `firestore.rules` to your Firestore database before running in production:
     ```bash
     firebase deploy --only firestore:rules
     ```

4. **Start the development server** (runs Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```

---

## Production Build & Deployment

1. **Type-check & build the frontend bundle**:
   ```bash
   npm run lint
   npm run build
   ```

2. **Run the production server**:
   ```bash
   NODE_ENV=production npm start
   ```
   The Express server serves the built `dist/` bundle alongside all `/api/*` Gemini and verification endpoints on `PORT` (defaults to `3000`).

---

## Security & Safety Notes

- **API Keys**: `GEMINI_API_KEY` stays exclusively on the server (`server.ts`).
- **Single-NGO Reservation Lock**: `acceptDonationRequest` executes inside a Firestore transaction (`runTransaction`) so two NGOs cannot reserve the same listing simultaneously.
- **Food Safety Responsibility**: Visual AI assists with listing metadata only and never classifies food as safe for consumption; donors must explicitly complete all commercial handling, temperature, and packaging checks before publishing.
