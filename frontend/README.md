# Gym Booking Frontend

Simple React + Vite + TypeScript client for the existing Express API.

## Run
1. Keep backend on http://localhost:3000
2. npm install
3. npm run dev
4. Open http://localhost:5173

Vite proxies /api to port 3000, so local development needs no backend CORS change.

Important: the trainer attendance form accepts a Booking ID manually because the shared backend routes do not currently expose a trainer endpoint that lists bookings for a session.
