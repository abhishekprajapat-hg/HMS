# Hotel Management CRM (Starter)

Initial full-stack setup using:
- Frontend: React + Vite
- Backend: Node.js + Express.js
- Database: MySQL

This project now includes authentication and role-based access control with JavaScript/JSX (no TypeScript in app code).

## Project Structure

```text
HMS/
  client/
    src/
      app/
      components/
      config/
      context/
      pages/
      services/
      styles/
    .env.example
  user-frontend/
    src/
      app/
      components/
      config/
      context/
      pages/
      services/
      styles/
    .env.example
  server/
    src/
      config/
      controllers/
      middlewares/
      routes/
      services/
      utils/
      app.js
      index.js
    .env.example
    database/schema.sql
```

## Prerequisites

- Node.js 20+ (recommended)
- MySQL 8+

## Setup

1. Clone/copy this project.
2. Create environment files:
   - `client/.env` from `client/.env.example`
   - `server/.env` from `server/.env.example`
3. Create MySQL database:

```sql
CREATE DATABASE hotel_crm;
```

If your database was already created before Guest CRM changes, run this migration:

```powershell
Get-Content -Raw "C:\Users\abhishe\OneDrive\Desktop\HMS\server\database\migrations\002_guest_crm_module.sql" |
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u hotelcrm_user -p hotel_crm
```

If your database was created before Room Management changes, run this migration too:

```powershell
Get-Content -Raw "C:\Users\abhishe\OneDrive\Desktop\HMS\server\database\migrations\003_room_management_module.sql" |
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u hotelcrm_user -p hotel_crm
```

If your database was created before Booking Management changes, run this migration as well:

```powershell
Get-Content -Raw "C:\Users\abhishe\OneDrive\Desktop\HMS\server\database\migrations\004_booking_management_module.sql" |
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u hotelcrm_user -p hotel_crm
```

4. Install dependencies (if not already installed):

```bash
cd client && npm install
cd ../user-frontend && npm install
cd ../server && npm install
```

## Run the App

Open three terminals.

1. Start backend:

```bash
cd server
npm run dev
```

2. Start frontend:

```bash
cd client
npm run dev
```

Frontend runs on `http://localhost:5173` and backend on `http://localhost:5000` by default.

3. Start user booking frontend:

```bash
cd user-frontend
npm run dev
```

User booking frontend runs on `http://localhost:5174` by default.

## Roles

- `admin`
- `manager`
- `receptionist`
- `housekeeping`
- `customer`

## API Endpoints

- API root: `GET http://localhost:5000/`
- Health check: `GET http://localhost:5000/api/health`
- MySQL test: `GET http://localhost:5000/api/health/db`
- Register: `POST http://localhost:5000/api/auth/register`
- Login: `POST http://localhost:5000/api/auth/login`
- Current user: `GET http://localhost:5000/api/auth/me` (Bearer token required)
- Role dashboards:
  - `GET /api/dashboard/admin`
  - `GET /api/dashboard/manager`
  - `GET /api/dashboard/receptionist`
  - `GET /api/dashboard/housekeeping`
  - `GET /api/dashboard/customer`

## Guest CRM APIs

- `POST /api/guests` create guest
- `GET /api/guests` list guests with `search`, `page`, `limit`
- `GET /api/guests/:guestId` guest profile
- `PUT /api/guests/:guestId` update guest
- `DELETE /api/guests/:guestId` soft delete (mark inactive)
- `GET /api/guests/:guestId/bookings` guest booking history
- `GET /api/guests/:guestId/preferences` list guest preferences
- `POST /api/guests/:guestId/preferences` add/update preference
- `GET /api/guests/:guestId/notes` list internal notes
- `POST /api/guests/:guestId/notes` add internal note
- `PATCH /api/guests/:guestId/vip` mark/unmark VIP

## Room Management APIs

### Room Types

- `GET /api/room-types` list room types with `search`, `page`, `limit`
- `GET /api/room-types/:roomTypeId` get single room type
- `POST /api/room-types` create room type
- `PUT /api/room-types/:roomTypeId` update room type
- `DELETE /api/room-types/:roomTypeId` delete room type

### Rooms

- `GET /api/rooms` list rooms with `search`, `page`, `limit`, `roomTypeId`, `floorNo`, `status`
- `GET /api/rooms/:roomId` get single room detail
- `POST /api/rooms` create room
- `PUT /api/rooms/:roomId` update room
- `PATCH /api/rooms/:roomId/status` update room status
- `DELETE /api/rooms/:roomId` delete room

Allowed room statuses:

- `available`
- `booked`
- `occupied`
- `cleaning`
- `maintenance`

## Booking Management APIs

- `GET /api/bookings` list bookings with filters:
  - `search`
  - `page`
  - `limit`
  - `roomId`
  - `guestId`
  - `bookingStatus`
  - `paymentStatus`
  - `dateFrom`
  - `dateTo`
- `GET /api/bookings/availability?roomId=..&checkInDate=YYYY-MM-DD&checkOutDate=YYYY-MM-DD`
- `GET /api/bookings/:bookingId` get booking detail
- `POST /api/bookings` create booking
- `PUT /api/bookings/:bookingId` update booking
- `PATCH /api/bookings/:bookingId/cancel` cancel booking
- `PATCH /api/bookings/:bookingId/check-in` check-in guest
- `PATCH /api/bookings/:bookingId/check-out` check-out guest

## Public User Booking APIs

- `GET /api/public/rooms` list public rooms with optional filters:
  - `search`
  - `page`
  - `limit`
  - `roomTypeId`
  - `guests`
  - `checkInDate`
  - `checkOutDate`
  - `availableOnly`
- `GET /api/public/rooms/:roomId` room detail with optional date availability check
- `POST /api/customer/bookings` create booking for logged-in customer
- `GET /api/customer/bookings` list logged-in customer's bookings
- `GET /api/customer/bookings/:bookingId` fetch logged-in customer's booking detail

Booking statuses:

- `pending`
- `confirmed`
- `checked_in`
- `checked_out`
- `cancelled`

Payment statuses:

- `pending`
- `partial`
- `paid`
- `refunded`

## Payments & Invoice APIs

- `POST /api/payments` add payment for booking
- `GET /api/payments/booking/:bookingId` payment history + payment summary + invoice snapshot
- `GET /api/invoices/booking/:bookingId` fetch or generate invoice by booking id

Add payment payload:

```json
{
  "booking_id": 1,
  "amount": 2500,
  "payment_method": "upi",
  "payment_date": "2026-05-21T13:00:00.000Z",
  "transaction_reference": "UTR1234567",
  "notes": "Advance payment"
}
```

Supported payment methods:

- `cash`
- `card`
- `upi`
- `bank_transfer`

## Housekeeping APIs

- `GET /api/housekeeping/dashboard` summary cards + recent tasks
- `GET /api/housekeeping/tasks` list tasks with filters
- `GET /api/housekeeping/staff-options` assignable staff dropdown options
- `POST /api/housekeeping/tasks` create housekeeping task
- `PATCH /api/housekeeping/tasks/:taskId/assign` assign/unassign task staff
- `PATCH /api/housekeeping/tasks/:taskId/status` update task status

## Maintenance APIs

- `GET /api/maintenance` list maintenance requests with filters
- `GET /api/maintenance/staff-options` assignable staff dropdown options
- `POST /api/maintenance` create maintenance request
- `PATCH /api/maintenance/:requestId/status` update maintenance status/assignment

## Auth Request Examples

Register:

```json
{
  "fullName": "Reception Test",
  "email": "reception1@hotelcrm.local",
  "phone": "+910000000123",
  "password": "Test@123",
  "role": "receptionist"
}
```

Login:

```json
{
  "email": "reception1@hotelcrm.local",
  "password": "Test@123"
}
```

## Installed Frontend Packages

- `react-router-dom`
- `axios`
- `react-hook-form`
- `lucide-react`
- `recharts`
- `tailwindcss`

## Installed Backend Packages

- `express`
- `mysql2`
- `dotenv`
- `cors`
- `bcryptjs`
- `jsonwebtoken`
- `express-validator`
- `multer`
