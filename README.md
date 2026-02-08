# Shem Receipt

React + Firebase web app for generating and storing receipts with **Admin** and **Agent** roles.

## Features

- **Auth**: Firebase Authentication; roles (admin / agent) stored in Firestore
- **Receipt generator**: Auto receipt number & date; client, device (brand/model from catalog), IMEI (15 digits), price; save to Firestore
- **Color-coded sections**: Customer (light blue), Device (light green), Payment (light orange); completed state with checkmark
- **Admin**: View all receipts, filter by agent, create new agents (email + temp password + name)

## Setup

1. **Firebase project**
   - Create a project at [Firebase Console](https://console.firebase.google.com)
   - Enable **Authentication** → Sign-in method → **Email/Password**
   - Create **Firestore** database (start in test mode or set rules as below)

2. **Firestore rules** (optional, tighten for production)
   - Allow read/write for `users` and `receipts` only for authenticated users (or restrict by role using custom claims / doc fields).

3. **First admin user**
   - In Firebase Console → **Authentication** → Add user (email + password). Copy the user **UID**.
   - In **Firestore** → Start collection `users` → Add document with **Document ID** = that UID, and fields:
     - `name` (string): e.g. "Admin"
     - `role` (string): `"admin"`
   - You can now log in with that email/password; the app will redirect admins to `/admin`.

4. **Env config**
   - Copy `.env.example` to `.env`
   - In Firebase Console → Project settings → Your apps → Web app → copy config into `.env`:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - (Others optional for this app.)

5. **Install and run**
   ```bash
   npm install
   npm run dev
   ```
   Open the URL shown (e.g. http://localhost:5173).

6. **Firestore index** (if the app shows an index error in console)
   - Open the link from the error message to create the index for `receipts` ordered by `date` (descending).

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run preview` — preview production build

## Data shape

- **users** (collection): `{ name, role: "agent" | "admin" }` (document ID = Firebase Auth UID)
- **receipts** (collection): `{ receiptNumber, date, agentName, customer: { name, phone, idNumber }, device: { brand, model, imei }, payment: { price } }`

## Answers to your questions

1. **Web app or mobile?** — This is a **web app** (React + Firebase). It can be wrapped later (e.g. Capacitor, PWA) or rebuilt in Flutter/React Native if you want a native mobile app.
2. **PDF printing?** — Not included yet. Can add next (e.g. browser print, or a library like jsPDF/react-pdf).
3. **Single shop or multiple branches?** — Current structure is **single shop**. Branch support would mean adding a `branchId` (or similar) to users and receipts and filtering by it.
