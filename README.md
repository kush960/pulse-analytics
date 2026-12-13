# Pulse - SaaS analytics dashboard (full stack)

React + TypeScript + ApexCharts front end, Node/Express + MongoDB API, JWT auth.

## Run locally
1. Start MongoDB (local, or a free Atlas URI).
2. `cd server && cp .env.example .env && npm i && npm run seed && npm run dev`  (API on :4000)
3. `cd client && npm i && npm run dev`  (app on :5173)
4. Sign in with `demo@pulse.dev` / `demo1234`.

## API
| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/login | Returns a JWT |
| GET | /api/metrics/summary?days=30 | Revenue, orders, new customers, change vs previous period |
| GET | /api/metrics/revenue?days=30 | Daily revenue series |
| GET | /api/metrics/plans | Customers per plan |
| GET | /api/customers?q=&page=1 | Searchable, paginated customers |

## Deploy
Server on Render/Railway (set MONGO_URI, JWT_SECRET). Client on Vercel/Netlify (set VITE_API_URL to the API URL).
