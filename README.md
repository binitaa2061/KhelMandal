# KhelMandal

**KhelMandal** is a full-stack futsal discovery and booking platform. Players find futsal venues and book time slots, venue owners manage their venues and bookings, and administrators review venues and monitor the platform.

> **Status:** the backend (REST API) is complete and tested locally. The React frontend is the next phase.

---

## Problem Statement

Booking a futsal court is often informal and inefficient:

- Players rely on phone calls, social media messages, or word of mouth to find venues and check availability.
- Owners track bookings in notebooks or chat apps, which leads to scheduling conflicts and double-bookings.
- There is no single place to compare venues by location, price, and available times.
- Platform-level oversight, such as verifying venues and handling accounts, is difficult without a central system.

KhelMandal gives all three groups one role-based platform with real-time availability and conflict-free booking.

---

## Objectives

- Let players discover venues and book available times online.
- Give venue owners tools to manage their venue, pricing, opening hours, and bookings.
- Prevent double-booking, even when two players book at the same moment.
- Enforce secure authentication and role-based access control.
- Give administrators tools to review venues, manage accounts, and monitor the platform.
- Follow sound software engineering practices: clean structure, version control, documentation, and security basics.

---

## User Roles

### Player
- Sign up with a verified email, log in, and recover a forgotten password
- Discover approved venues and search by name or address
- See free times for a venue on any date within the booking window
- Book, view booking history, and cancel with a reason

### Futsal Owner
- Sign up with a verified email and log in
- Create, update, and close their own venues (venues start as pending until an admin approves them)
- Set pricing and opening hours
- View bookings at their venues and cancel one with a reason

### Admin
- Approve or reject pending venues
- List users and suspend or reactivate player and owner accounts
- View all bookings and cancel any booking with a reason
- See a platform overview: users, venues, bookings, and cancellation statistics

---

## Features (implemented in the backend)

### Accounts and security
- Email signup confirmed with a 6-digit one-time code (OTP) sent by email
- Optional phone number, validated and stored in international format (e.g. `+9779812345678`); not yet verified
- Password login with bcrypt hashing and JWT tokens
- **New-device verification:** logging in from an unknown device requires an emailed code; verified devices are remembered for 90 days
- Forgot password with an emailed code; a reset signs out every old session and forgets old devices
- Role-based access control (player, owner, admin) and account suspension that takes effect immediately
- One-time codes are stored hashed, expire after 10 minutes, allow 5 attempts, and have resend limits
- Rate limiting, security headers (helmet), CORS allow-list, and a request size limit

### Venues
- Owners create and manage venues; admins approve or reject them
- Public discovery shows only approved venues, with search and pagination
- Closing a venue keeps its booking history; a venue with upcoming bookings cannot be closed
- Venues of a suspended owner are hidden from players

### Bookings
- Start at any time (e.g. 10:30), for 60 to 240 minutes in 30-minute steps, inside the venue's opening hours
- Bookings up to 14 days ahead; all times use the Asia/Kathmandu timezone
- **Double-booking prevention:** an overlap check inside a MongoDB transaction, so simultaneous requests cannot both succeed
- Availability endpoint returning booked ranges and free ranges for a date
- Cancellation by the player, the venue's owner, or an admin; the person cancelling chooses a reason from a list for their role, or writes their own for "other"
- Booking and cancellation history for players, owners, and admins

---

## Technology Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt, email OTP (Nodemailer) |
| Validation and security | libphonenumber-js, helmet, cors, express-rate-limit |
| Frontend (planned) | React, Vite, JavaScript/JSX, Tailwind CSS |
| Maps (planned) | Google Maps Platform |
| Version control | Git, GitHub |
| Deployment (planned) | AWS |

---

## Project Structure

```
KhelMandal/
├── README.md
└── backend/
    ├── server.js
    ├── .env.example
    ├── config/          database connection
    ├── constants/       cancellation reasons per role
    ├── controllers/     request handling (auth, venues, bookings, admin)
    ├── middleware/      authentication, roles, rate limiters
    ├── models/          Mongoose schemas (User, Venue, Booking, Otp, TrustedDevice)
    ├── routes/          URL to controller mapping
    ├── services/        email, one-time codes, trusted devices
    ├── utils/           validators, venue visibility rules
    └── scripts/         developer tools (make an admin, test email, trust a device)
```

---

## API Overview

All routes are under `/api`. Errors return JSON like `{ "message": "..." }`.

### Auth (`/api/auth`)

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/signup/request-code` | Public | Email a 6-digit signup code |
| POST | `/signup/verify` | Public | Verify the code and create the account |
| POST | `/login` | Public | Log in; responds `202` if the device is new |
| POST | `/login/verify-device` | Public | Finish login with the emailed code |
| POST | `/password/request-reset` | Public | Email a password reset code |
| POST | `/password/reset` | Public | Set a new password with the code |
| GET | `/me` | Logged in | Current user |

### Venues (`/api/venues`)

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/` | Public | Approved venues (`search`, `page`, `limit`) |
| GET | `/:id` | Public | One approved venue |
| GET | `/:id/availability?date=` | Public | Booked and free time ranges |
| GET | `/mine` | Owner | Own venues |
| POST | `/` | Owner | Create a venue (starts pending) |
| PUT | `/:id` | Owner | Update own venue |
| DELETE | `/:id` | Owner | Close own venue |

### Bookings (`/api/bookings`)

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/` | Player | Book a venue |
| GET | `/mine` | Player | Own booking history |
| GET | `/my-venues` | Owner | Bookings at own venues |
| PATCH | `/:id/cancel` | Player, Owner, Admin | Cancel with a reason |
| GET | `/cancellation-reasons` | Logged in | Reasons offered to the current role |

### Admin (`/api/admin`, admin only)

| Method | Route | Purpose |
|---|---|---|
| GET | `/venues` | Venues by review status |
| PATCH | `/venues/:id/status` | Approve or reject a venue |
| GET | `/bookings` | All bookings |
| GET | `/users` | Users (`role`, `status`, `search`) |
| PATCH | `/users/:id/status` | Suspend or reactivate a user |
| GET | `/overview` | Platform statistics |

A health check is available at `GET /api/health`.

---

## Getting Started (Windows, PowerShell)

### Prerequisites
- Node.js 20 or newer
- A free MongoDB Atlas cluster, a database user, and your IP address on its access list
- An email account that can send through SMTP (for Gmail, use an app password)

### Setup

```powershell
git clone <repository-url>
cd KhelMandal\backend
npm install
Copy-Item .env.example .env
```

Open `.env` and fill in the values. Generate each secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start the API:

```powershell
npm run dev
```

The API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health`. The `.env` file is read at startup, so restart after editing it.

### Create an admin account

Admins cannot sign up through the API. Register a normal account first, then promote it:

```powershell
node scripts/makeAdmin.js you@example.com
```

---

## Roadmap

- [x] Project setup and documentation
- [x] Accounts: email OTP signup, login, new-device verification, password reset, roles
- [x] Venue management and admin review
- [x] Public discovery and availability
- [x] Bookings with double-booking prevention, cancellation reasons, and history
- [x] Admin user management and platform overview
- [x] Security hardening: CORS, security headers, rate limits, input limits
- [ ] React frontend: signup and login screens (including a phone field with country-code suggestions and flags), venue discovery with Google Maps, booking, and role dashboards
- [ ] Automated tests for the critical logic (booking overlap, authentication)
- [ ] SMS verification for phone numbers
- [ ] Deployment on AWS
- [ ] Possible mobile application using the same API

---

## Author

Developed as a final-year student portfolio project.