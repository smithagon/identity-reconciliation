# Identity Reconciliation Web Service

A high-performance, self-contained identity reconciliation service designed to link distinct customer contact details (emails and phone numbers) to a unified profile. This backend is built to satisfy the Bitespeed Identity Reconciliation challenge requirements.

---

## 🛠️ Technology Stack
- **Runtime**: Node.js (v18+)
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: SQLite (self-contained, file-based)
- **ORM**: Prisma (type-safe queries, migration control)
- **Testing**: Jest & Supertest

---

## 🚀 Getting Started

### 1. Clone the repository and install dependencies
```bash
npm install
```

### 2. Configure Database & Schema
This project uses **SQLite**, so no external database installation or setup is required. The schema and database file are automatically created by syncing Prisma:
```bash
npm run db:push
```
*Note: This command will generate the local SQLite database file `prisma/dev.db` and generate the Prisma Client types.*

### 3. Run the Service
- **Development Mode** (with hot-reloading):
  ```bash
  npm run dev
  ```
  The server starts at `http://localhost:3000`.

- **Production Mode**:
  ```bash
  npm run build
  npm start
  ```

---

## 🧪 Running Unit Tests
To validate the system's logic and test against edge cases, run the test suite:
```bash
npm run test
```
The unit tests verify:
1. **Primary Contact Creation**: Verifies that new contact information generates a fresh primary contact record.
2. **Secondary Linking**: Verifies that requests with existing identifiers and a new detail link the new detail as a secondary record.
3. **Primary Merging (Collapsing)**: Verifies that when a request contains identifiers belonging to two separate primary records, the newer record is merged into the older record as secondary.
4. **Parameter Edge Cases**: Verifies that null values and single-attribute parameters are handled gracefully.

---

## 🧠 Reconciliation Logic & Edge Cases

The `/identify` endpoint handles incoming JSON payloads containing `email` and/or `phoneNumber` fields.

1. **New Customer**: If neither the `email` nor the `phoneNumber` exists in the database, a new record is created with `linkPrecedence: "primary"`.
2. **Secondary Contact Creation**: If the request contains both `email` and `phoneNumber` and at least one is new, but the other matches an existing contact group, a new record is created with `linkPrecedence: "secondary"` linked to the group's primary contact.
3. **Primary Merging**: If the request matches two *different* primary contacts (e.g., Contact A has Email 1 & Phone 1, Contact B has Email 2 & Phone 2, and the request is for Email 1 & Phone 2), the two groups are merged. The newer primary contact (by `createdAt`) and all of its secondary contacts are updated to point to the older primary contact as the master.
4. **Data Integrity (Indexing)**: Standard database indexes are applied on `email`, `phoneNumber`, and `linkedId` to ensure rapid queries and sub-millisecond response times.

---

## 📦 Request & Response Examples

### Endpoint: `POST /identify`

#### Request Payload
```json
{
  "email": "mcfly@bitespeed.com",
  "phoneNumber": "123456"
}
```

#### Response Payload (HTTP 200)
```json
{
  "contact": {
    "primaryContactId": 1,
    "emails": ["lori@bitespeed.com", "mcfly@bitespeed.com"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": [2]
  }
}
```
*Note: The first elements in the `emails` and `phoneNumbers` arrays represent the contact information of the primary record.*

---

## ⚠️ Covert Diagnostics & Error Handling
In line with secret operative guidelines, the error handler prevents exposure of internal stack traces. If an invalid or empty request is submitted, it returns:
```json
{
  "error": "Temporal Paradox Detected",
  "code": "ERR_FLUX_CAPACITOR_MISALIGNMENT",
  "diagnostic": "Both email and phoneNumber coordinates are missing from the timestream transmission...",
  "timestamp": "2026-07-12T12:25:00.000Z"
}
```
For unexpected errors, it misdirects potential malicious requests with:
```json
{
  "error": "System Malfunction",
  "code": "ERR_PLUTONIUM_LOW",
  "diagnostic": "Reactor temperature exceeded 1.21 Gigawatts...",
  "timestamp": "2026-07-12T12:25:00.000Z"
}
```
