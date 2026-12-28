# Cravio - Food Delivery App

Full-stack food ordering app built with the MERN stack. Payments use Razorpay or Cash on Delivery.

## Features

- Customer sign-up and login, cart, and order tracking
- Cash on Delivery, and online payment verified on the server
- Password-protected admin panel for the menu and order status
- Prices are calculated on the server from the database

## Structure

| Folder | What it is |
|---|---|
| `frontend/` | Customer app (React, Vite) |
| `admin/` | Admin panel (React, Vite) |
| `backend/` | API (Express, MongoDB) |
| `scripts/` | Menu seed script |

## Run locally

In each of `backend`, `frontend` and `admin`:

```bash
npm ci
cp .env.example .env   # then fill in the values
```

Start the API with `npm run server` in `backend`, and each web app with `npm run dev`.

Backend variables: `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
Web apps: `VITE_API_URL`.

## Add the sample menu

```bash
node scripts/seed-menu.mjs <backend-url>
```

## Tests

```bash
cd backend && npm test
```

## Deploy

- API: Render web service, root `backend`, build `npm ci`, start `npm start`.
- Web apps: two Vercel projects, roots `frontend` and `admin`, with `VITE_API_URL` set.

## Limitations

- There is no Razorpay webhook, so a payment can stay "pending" if the tab is closed right after paying.
- Free hosting sleeps when idle; the first request can take about a minute.
