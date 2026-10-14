# KhelMandal

KhelMandal is a futsal discovery and booking platform. Players can find futsal venues and book available time slots, owners can manage their venues and bookings, and admins can oversee the platform.

> Status: Planning phase. No application code yet.

## Problem

Booking a futsal court is often done through phone calls and chat messages. Players cannot easily see availability, and owners risk double-bookings when they track reservations manually.

## Objectives

- Help players discover venues and book slots online
- Give owners tools to manage their venue, pricing, and bookings
- Prevent double-booking
- Enforce secure, role-based access
- Give admins tools to review venues and monitor the platform

## User Roles

- **Player:** register, log in, discover venues, check slots, book, and manage reservations
- **Futsal Owner:** manage their venue, pricing, opening hours, availability, and bookings
- **Admin:** review venues, manage accounts, and monitor the platform

## Planned Features

- Registration and login (JWT and bcrypt)
- Role-based access control
- Venue management for owners
- Venue discovery with maps
- Slot availability and booking
- Double-booking prevention
- Admin review and monitoring tools

## Tech Stack

- **Frontend:** React, Vite, JavaScript/JSX, Tailwind CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Auth:** JWT, bcrypt
- **Maps:** Google Maps Platform
- **Version control:** Git, GitHub

## Roadmap

1. Project setup and documentation
2. Backend setup and database connection
3. Authentication and roles
4. Venue management
5. Availability and booking
6. Frontend interfaces
7. Maps integration
8. Admin tools
9. Testing and refinement
10. Deployment

## Future Plans

- Deploy on AWS
- Possible mobile application