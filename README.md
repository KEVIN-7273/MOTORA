# MOTORA — Backend

REST API and admin panel for **MOTORA**, an online store for spare parts of Korean cars (Hyundai, Kia, Genesis, KGM and others).

- **REST API** for the customer website (React SPA): members, parts, cars, orders, reviews.
- **Admin panel** (server side rendered with EJS): the store owner adds parts and cars and manages users.

The frontend lives in [KEVIN-7273/MOTORA-REACT](https://github.com/KEVIN-7273/MOTORA-REACT).

## Tech stack

| Area | Tools |
| --- | --- |
| Server | Node.js, Express, TypeScript |
| Database | MongoDB, Mongoose |
| Auth | JWT in an httpOnly cookie (website), express-session stored in MongoDB (admin panel), bcryptjs |
| Files | Multer (part and member photos) |
| Views | EJS |
| Other | CORS, cookie-parser, morgan, dotenv |

## Architecture

The project follows the MVC pattern:

```
src/
├── server.ts          # MongoDB connection and server start
├── app.ts             # middlewares, sessions, views, routers, error handlers
├── router.ts          # REST API for the React website  ( / )
├── router-admin.ts    # admin panel pages               ( /admin )
├── controllers/       # read the request, send the response
├── models/            # services: business logic and database work
├── schema/            # Mongoose schemas
├── libs/              # enums, types, errors, config, file uploader
├── views/             # EJS pages of the admin panel
└── public/            # admin panel css and js
uploads/               # uploaded photos (not in git)
docs/                  # flowchart and ER model
```

**Collections:** `members`, `products`, `vehicles`, `orders`, `orderItems`, `reviews`, `views`, `sessions`.

| Flowchart | ER model |
| --- | --- |
| ![Flowchart](docs/flowchart.png) | ![ER model](docs/er-model.png) |

## Main rules

- **Members** are `USER` or `ADMIN`. There is only one admin, the store owner, and only the admin can enter the admin panel.
- **Parts** belong to one of 8 categories (engine, brake, suspension, electrical, filter, oil and fluid, body, accessory) and can be linked to the cars they fit. A part with no cars is universal.
- **Orders** go through `PAUSE` (waiting for payment) → `PROCESS` (paid, on the way) → `FINISH` (delivered). A paused order can be cancelled (`DELETE`).
- When an order is paid, the stock of every part goes down and the member gets **1 point**.
- **Reviews**: a member can review a part only after an order with this part is delivered, and only once. The part rating is updated with every review.
- **Views**: a logged-in member's view of a part is counted only once.

## REST API

Requests marked with 🔒 need the `accessToken` cookie, which the server sets on login or signup.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/member/store` | Store info (owner name, photo, phone, address) |
| POST | `/member/signup` | Sign up |
| POST | `/member/login` | Log in |
| POST | `/member/logout` 🔒 | Log out |
| GET | `/member/detail` 🔒 | Current member |
| POST | `/member/update` 🔒 | Update profile (multipart, `memberImage`) |
| GET | `/member/top-users` | Members with the most points |
| GET | `/product/all` | Parts list. Query: `order`, `page`, `limit`, `productCategory`, `search`, `vehicleId` |
| GET | `/product/:id` | One part with its cars. Counts a view for logged-in members |
| GET | `/vehicle/all` | All cars |
| POST | `/order/create` 🔒 | Create an order from cart items |
| GET | `/order/all` 🔒 | My orders. Query: `page`, `limit`, `orderStatus` |
| POST | `/order/update` 🔒 | Change order status (pay, cancel, confirm delivery) |
| POST | `/review/create` 🔒 | Write a review for a part |
| GET | `/review/all` | Reviews of a part. Query: `productId`, `page`, `limit` |

## Admin panel

Open `http://localhost:3001/admin`.

| Page | What the admin can do |
| --- | --- |
| `/admin/signup` | Create the admin account. Works only once, while there is no admin yet |
| `/admin/login` | Log in |
| `/admin/product/all` | See all parts, add a new part with up to 5 photos and the cars it fits, change the part status (`PAUSE`, `PROCESS`, `DELETE`) |
| `/admin/vehicle/all` | See, add and edit cars (brand, model, year) |
| `/admin/user/all` | See members and change their status (`ACTIVE`, `BLOCK`, `DELETE`) |

## Getting started

**Requirements:** Node.js 18 or newer and a MongoDB database (local or MongoDB Atlas).

1. Clone the repository and install packages:

   ```bash
   git clone https://github.com/KEVIN-7273/MOTORA.git
   cd MOTORA
   npm install
   ```

2. Create a `.env` file in the project root:

   ```env
   PORT=3001
   MONGO_URL=mongodb+srv://<user>:<password>@<cluster>/MOTORA
   SESSION_SECRET=<any long random text>
   SECRET_TOKEN=<any long random text>
   ```

3. Start the server:

   ```bash
   npm run start:dev
   ```

   - REST API: `http://localhost:3001`
   - Admin panel: `http://localhost:3001/admin`

4. The React website must run on `http://localhost:3002`. This address is allowed in `CLIENT_URLS` in `src/libs/utils/config.ts`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run start:dev` | Development mode, restarts on every change (nodemon) |
| `npm start` | Runs the server with ts-node |
| `npm run build` | Compiles TypeScript into `dist/` |
| `npm run start:prod` | Runs the compiled server |

## Author

**KEVIN** — [github.com/KEVIN-7273](https://github.com/KEVIN-7273)
