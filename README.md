# 🏋️ Gym / Fitness Class Booking API

My first backend project — a REST API for managing gym class sessions, bookings, attendance, waitlists, and trainer/member dashboards.

I built this project as my graduation project to apply the backend concepts I learned during the course using **Node.js, Express, TypeScript, MongoDB, Mongoose, JWT authentication, role-based authorization, Swagger, and Postman**.

---

## 🚀 Project Overview

The system supports two user roles:

- **Member**
- **Trainer**

Members can browse available sessions, book classes, cancel bookings, join waitlists, view their booking history, and see their personal dashboard.

Trainers can create and manage their own sessions, manage attendance, view waitlists, and view dashboard statistics.

The backend also includes business rules for capacity limits, duplicate bookings, soft deletion, authentication, authorization, and concurrent booking protection.

---

## 🛠️ Technologies Used

### Backend

- **Node.js**
- **Express.js**
- **TypeScript**
- **MongoDB**
- **Mongoose**

### Authentication & Security

- **bcrypt** for password hashing
- **JSON Web Tokens (JWT)** for authentication
- **Bearer Token authentication**
- **Role-based authorization**
- Environment variables with **dotenv**

### API Documentation & Testing

- **Swagger / OpenAPI**
- **Postman**

### Frontend

A simple frontend was also created to demonstrate and consume the backend API using:

- **React**
- **Vite**
- **TypeScript**
- **React Router**

The backend remains independent from the frontend.

---

## 📁 Backend Structure

```text
src/
│
├── config/
│   ├── db.ts
│   └── swaggerdoc.ts
│
├── controllers/
│   ├── auth.controller.ts
│   ├── session.controller.ts
│   ├── booking.controller.ts
│   ├── waitlist.controller.ts
│   └── dashboard.controller.ts
│
├── middleware/
│   ├── auth.middleware.ts
│   ├── role.middleware.ts
│   └── logger.middleware.ts
│
├── models/
│   ├── user.model.ts
│   ├── session.model.ts
│   ├── booking.model.ts
│   └── waitlist.model.ts
│
├── routes/
│   ├── auth.routes.ts
│   ├── session.routes.ts
│   ├── booking.routes.ts
│   ├── waitlist.routes.ts
│   └── dashboard.routes.ts
│
├── types/
│   └── auth-request.ts
│
└── app.ts

server.ts
```

---

## 👤 User Roles

### Member

A member can:

- Register and log in
- Browse available sessions
- View a session by ID
- Book a session
- Cancel an active booking
- View personal bookings
- Join a waitlist when a session is full
- Leave a waitlist
- View waitlist information
- View personal dashboard statistics

### Trainer

A trainer can:

- Log in
- Create gym sessions
- View sessions
- Update their own sessions
- Delete their own sessions
- View session waitlists
- Mark members as `attended` or `no_show`
- View trainer dashboard statistics

Trainers cannot modify sessions owned by another trainer.

---

## 🔐 Authentication

Authentication is implemented using JWT.

### Registration

```http
POST /api/auth/register
```

Public registration creates a **member account**.

Passwords are hashed with bcrypt before being stored in MongoDB.

### Login

```http
POST /api/auth/login
```

After successful login, the API returns a JWT.

Protected requests use:

```http
Authorization: Bearer <JWT>
```

---

## 🛡️ Role-Based Authorization

Protected endpoints use:

- `authenticate`
- `requireRole(...)`

Example:

```ts
router.post(
  "/",
  authenticate,
  requireRole("trainer"),
  createSession
);
```

This prevents members from using trainer-only routes and trainers from using member-only operations where appropriate.

---

## 🏋️ Session Management

A session contains information such as:

```text
title
trainer
startTime
endTime
capacity
bookedCount
deletedAt
```

Supported operations include:

```http
POST   /api/sessions
GET    /api/sessions
GET    /api/sessions/:id
PATCH  /api/sessions/:id
DELETE /api/sessions/:id
```

### Session Rules

- Sessions must be created for a future time.
- `endTime` must be after `startTime`.
- Capacity must be valid.
- Trainers can only modify their own sessions.
- Deleted sessions use **soft delete**.
- Sessions with confirmed bookings are protected by business rules.

---

## 🎟️ Booking System

Members can book sessions through:

```http
POST /api/sessions/:id/book
```

The booking system checks:

- Valid MongoDB ObjectId
- Session exists
- Session is not soft-deleted
- Session has not already started
- Member does not already have an active booking
- Session capacity is not exceeded

---

## ⚡ Concurrency-Safe Booking

One of the most important parts of this project was preventing two users from taking the final available seat at the same time.

Each session stores:

```ts
bookedCount: {
  type: Number,
  default: 0,
  min: 0
}
```

Seat reservation is performed atomically using MongoDB:

```ts
Session.findOneAndUpdate(
  {
    _id: sessionId,
    deletedAt: null,
    $expr: {
      $lt: ["$bookedCount", "$capacity"]
    }
  },
  {
    $inc: {
      bookedCount: 1
    }
  },
  {
    new: true
  }
);
```

This means MongoDB checks `bookedCount < capacity` and increments `bookedCount` in a single atomic operation.

This prevents overbooking even if two requests try to book the final seat at almost the same time.

If the booking document fails to be created after reserving a seat, the API performs a compensating decrement to return the reserved seat.

---

## 🚫 Duplicate Booking Protection

Bookings use a compound partial unique index:

```ts
bookingSchema.index(
  { member: 1, session: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "booked"
    }
  }
);
```

This prevents a member from having multiple active bookings for the same session while still allowing the member to book again after cancelling.

---

## ❌ Booking Cancellation

Members can cancel their own bookings:

```http
PATCH /api/bookings/:id/cancel
```

Cancellation:

1. Changes the booking status from `booked` to `cancelled`
2. Decrements the session's `bookedCount`
3. Frees the seat
4. Can automatically promote the next eligible waitlisted member

---

## ⏳ Waitlist System

When a session is full, members can join its waitlist.

Routes include:

```http
GET    /api/waitlist/:sessionId
POST   /api/waitlist/:sessionId
DELETE /api/waitlist/:sessionId
```

Each waitlist entry stores:

```text
member
session
position
createdAt
```

A compound unique index prevents the same member from joining the same waitlist twice.

When a booked member cancels:

```text
Cancellation
    ↓
Seat becomes available
    ↓
First waitlisted member is selected
    ↓
New booking is created
    ↓
Waitlist entry is removed
    ↓
Remaining positions are updated
```

---

## ✅ Attendance Tracking

Booking status supports:

```text
booked
cancelled
attended
no_show
```

A trainer can update attendance using:

```http
PATCH /api/bookings/:id/attendance
```

Only the trainer who owns the booking's session can manage its attendance.

---

## 📊 Dashboard Statistics

### Trainer Dashboard

```http
GET /api/dashboard/trainer
```

Provides statistics such as:

- Total sessions
- Upcoming sessions
- Total bookings
- Active bookings
- Attended members
- No-shows
- Cancelled bookings
- Attendance rate

Attendance rate is calculated using:

```text
attended / (attended + noShows) × 100
```

### Member Dashboard

```http
GET /api/dashboard/member
```

Provides:

- Total bookings
- Upcoming bookings
- Attended sessions
- No-shows
- Cancelled bookings
- Waitlist count
- Attendance rate

---

## 📝 Logging Middleware

The API contains request logging middleware that records information such as:

- HTTP method
- URL
- Response status
- Response time
- Timestamp

Sensitive information such as passwords and JWT secrets is not logged.

---

## 📚 Swagger Documentation

The API is documented using Swagger / OpenAPI.

When running locally:

```text
http://localhost:3000/api-use
```

Swagger includes documentation for:

- Authentication
- Sessions
- Bookings
- Waitlist
- Attendance
- Dashboard

Protected routes support JWT Bearer authentication through the Swagger **Authorize** button.

---

## 🧪 Postman Testing

The API was manually tested using Postman.

Tested scenarios include:

### Authentication

- Valid registration
- Duplicate email
- Invalid email
- Weak password
- Successful login
- Wrong password
- Invalid user
- Missing JWT
- Invalid JWT

### Authorization

- Member attempting trainer routes
- Trainer attempting member routes
- Trainer attempting to modify another trainer's session

### Sessions

- Valid creation
- Invalid capacity
- Past session
- Invalid time range
- Invalid ObjectId
- Nonexistent ObjectId
- Update
- Soft delete

### Bookings

- Successful booking
- Duplicate booking
- Full session
- Invalid session
- Past session
- Cancellation
- Double cancellation
- Rebooking after cancellation

### Waitlist

- Join waitlist
- Duplicate waitlist entry
- Leave waitlist
- Position updates
- Automatic promotion after cancellation

### Attendance

- Mark `attended`
- Mark `no_show`
- Invalid status
- Unauthorized trainer
- Member attempting attendance update

### Dashboards

- Trainer dashboard calculations
- Member dashboard calculations
- Role protection

---

## 🔎 MongoDB ObjectId Validation

Route parameters are validated before querying MongoDB.

Example:

```ts
if (!mongoose.Types.ObjectId.isValid(id)) {
  return res.status(400).json({
    message: "Invalid id"
  });
}
```

This allows the API to distinguish between:

```text
Invalid ObjectId format → 400 Bad Request
Valid ObjectId that does not exist → 404 Not Found
```

---

## 🗄️ Database Models

### User

```text
fullName
email
password
role
timestamps
```

### Session

```text
title
trainer
startTime
endTime
capacity
bookedCount
deletedAt
timestamps
```

### Booking

```text
member
session
status
timestamps
```

### Waitlist

```text
member
session
position
createdAt
```

---

## ⚙️ Environment Variables

Create a `.env` file in the backend project root:

```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRATION=7d
```

Depending on the network setup, the project can also use:

```env
DNS_SERVERS=...
```

Never commit `.env` to GitHub.

---

## ▶️ Running the Backend Locally

Install dependencies:

```bash
npm install
```

Start the backend using the development script defined in `package.json`:

```bash
npm run dev
```

The API runs locally on:

```text
http://localhost:3000
```

Health check:

```text
http://localhost:3000/health
```

Swagger:

```text
http://localhost:3000/api-use
```

---

## 💻 Running the Frontend

The React frontend is located inside:

```text
frontend/
```

Run:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs on:

```text
http://localhost:5173
```

During development, Vite proxies API requests to the Express backend.

---

## 📌 What I Learned

This project helped me apply the backend concepts I learned during the course in one complete application.

Some of the main concepts I practiced were:

- Building REST APIs with Express
- Structuring a backend using routes, controllers, models, and middleware
- Working with TypeScript in Node.js
- MongoDB and Mongoose schemas
- Mongoose references and `populate`
- MongoDB indexes
- CRUD operations
- Authentication with JWT
- Password hashing with bcrypt
- Role-based authorization
- Protected routes
- Business-rule validation
- Handling MongoDB ObjectIds
- Atomic MongoDB updates
- Preventing booking race conditions
- Handling duplicate database records
- Soft deletion
- Waitlist logic
- Attendance tracking
- Dashboard statistics
- Request logging
- Swagger API documentation
- API testing with Postman
- Connecting a React frontend to an Express REST API

---

## 🎯 Project Purpose

This is my **first backend project**.

My main goal was not just to create endpoints, but to understand how the backend concepts I learned work together inside one application:

```text
Request
   ↓
Express Route
   ↓
Authentication / Authorization
   ↓
Controller
   ↓
Business Logic
   ↓
Mongoose
   ↓
MongoDB
   ↓
HTTP Response
```

The project started as a gym class booking API and grew to include real booking-system concerns such as capacity management, concurrency, waitlists, attendance, dashboards, and authorization.

---

## 📌 Current Status

- ✅ Backend implemented
- ✅ MongoDB integration
- ✅ JWT authentication
- ✅ Role authorization
- ✅ Sessions
- ✅ Bookings
- ✅ Concurrency-safe capacity handling
- ✅ Cancellation
- ✅ Waitlist
- ✅ Automatic waitlist promotion
- ✅ Attendance
- ✅ Dashboard statistics
- ✅ Logging
- ✅ Swagger documentation
- ✅ Postman testing
- ✅ Simple React + Vite frontend
- ✅ Source code available on GitHub
- ⏳ Production deployment not currently included

---

## 👨‍💻 Author

Built as my first complete backend project and graduation project while learning backend development with Node.js, Express, TypeScript, and MongoDB.
