# mCaffeine / HYPHEN – Purchase Order Management System

**Name:** Bhavya Pandey  
**Admission No:** 23JE0233  
**Assignment:** PEP Brands – Forward Deployed Engineer Technical Assignment

## 1. Project Overview

This project is a purchase order management system built for the Operations and Finance teams of mCaffeine and HYPHEN. The main purpose is to reduce manual data entry from purchase order PDFs and provide a structured approval process.

Creators can upload PDFs, review extracted details, make corrections and submit purchase orders. Approvers can approve or reject submitted orders. Rejected orders can be corrected and resubmitted by their creators.

The application maintains an action history, prevents duplicate purchase orders and checks user permissions and mathematical validations on the backend.

## 2. Live Application and Test Credentials

**Live URL:** [https://pep-po-manager.onrender.com]

**GitHub Repository:** [https://github.com/deccanvalley/23JE0233_mCaffeine_FDE]

| Username | Password | Role |
|---|---|---|
| creator1 | [YOUR_DEMO_PASSWORD] | Creator |
| creator2 | [YOUR_DEMO_PASSWORD] | Creator |
| approver1 | [YOUR_DEMO_PASSWORD] | Approver |
| lead1 | [YOUR_DEMO_PASSWORD] | Creator + Approver |

The dual-role user can perform both Creator and Approver actions but cannot approve or reject their own purchase orders.

## 3. Features Implemented

### Core A – Authentication and Approval Workflow

- Username and password-based login with bcrypt password hashing.
- JWT authentication using HTTP-only cookies.
- Server-side role and ownership verification.
- Creation and editing of draft purchase orders.
- Submission, approval, rejection and resubmission.
- Mandatory rejection reason.
- Prevention of self-approval and self-rejection.
- Append-only action history with actor, action, timestamp and remarks.
- Submitted and approved orders are locked against editing.

### Core B – Infrastructure

- React frontend and Express backend deployed together on Render.
- Hosted PostgreSQL database using Supabase.
- Original PDFs stored in a private Supabase Storage bucket.
- Temporary signed URLs for authorized PDF access.
- `/health` endpoint to check database connectivity.
- Timestamped backend error logs and user-friendly error responses.
- Environment variables used for credentials and configuration.

### Part 1 – PDF Processing

**Level 1:** Digital PDF text extraction, PO number, date, vendor and document total extraction, editable review form, required field validation, duplicate detection and manual entry fallback.

**Level 2:** Line-item extraction, including SKU, description, quantity, unit price and line total. Mathematical validation checks both individual line calculations and the overall document total with a tolerance of ₹1.

OCR has not been implemented.

## 4. Sample Data and Testing

The four PDFs provided in the assignment were used during development and testing.

| Sample | Purpose |
|---|---|
| `sample_1_digital.pdf` | Valid PO and multiline product descriptions |
| `sample_2_mismatch.pdf` | Incorrect document total |
| `sample_3_resent.pdf` | Duplicate PO detection |
| `sample_4_garbled.pdf` | Unreadable text and manual entry fallback |

Additional test PDFs were used to check individual line mismatches, missing fields, different currency formats, tolerance boundaries, invalid dates, self-approval, concurrent approvals and file upload restrictions.

The four test users are loaded using the database seed script. Purchase orders are loaded by uploading PDFs through the application rather than inserting them directly into the database.

## 5. Running the Project Locally

### Prerequisites

- Node.js 22.12+
- npm
- Git
- Supabase project

### Installation

Clone the repository:

```bash
git clone https://github.com/deccanvalley/23JE0233_mCaffeine_FDE.git
cd 23JE0233_mCaffeine_FDE

npm install --prefix server
npm install --prefix client
```

### Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
JWT_SECRET=
JWT_EXPIRES_IN=8h
APP_ORIGIN=http://localhost:5173

DEMO_CREATOR1_PASSWORD=
DEMO_CREATOR2_PASSWORD=
DEMO_APPROVER1_PASSWORD=
DEMO_LEAD1_PASSWORD=
```

Fill in the Supabase connection string, server-side API key, JWT secret and demo passwords.

The Supabase server-side key must not be exposed to the frontend.

### Database Setup

Create a Supabase PostgreSQL database and a private storage bucket named `purchase-orders`. Set the bucket file size limit to 5 MB and allow PDF files.

Run the migration and seed scripts:

```bash
cd server
npm run db:migrate
npm run db:seed
```

The migration uses `database/schema.sql` to create four related tables:

- `users` – Credentials and roles.
- `orders` – PO details, status, creator and PDF path.
- `line_items` – Products associated with each PO.
- `history` – Approval workflow records.

Run the initial migration only on a fresh database.

### Start the Application

Run the backend and frontend in separate terminals from the project root.

```bash
npm run dev:server
```

```bash
npm run dev:client
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:5000`

Health check: `http://localhost:5000/health`

For production:

```bash
npm run build
npm start
```

## 6. Architecture

```mermaid
flowchart TD
    A[User Browser] --> B[React Frontend]
    B -->|REST API| C[Node.js / Express Backend]
    C --> D[Authentication and Permission Checks]
    D --> E[PO Service and Validation]
    D --> F[PDF Extraction Service]
    F --> E
    E --> G[(Supabase PostgreSQL)]
    E --> H[Supabase Storage]
```

React and Express are deployed as a single web service on Render. During local development, the Vite proxy forwards API requests to Express.

### Request Journey – PDF Upload

1. The Creator selects a PDF from the React frontend.
2. The frontend sends a multipart request to `POST /api/pos/upload`.
3. Express verifies the authentication cookie and Creator role.
4. Multer checks the file type and size.
5. The PDF service extracts the header and line-item information.
6. The original PDF is uploaded to Supabase Storage.
7. The extracted details and storage path are saved in PostgreSQL as a draft.
8. The backend returns the order ID, validation results and extraction warnings.
9. React opens the editable PO review form.

For approval and rejection, the backend checks permissions and the current order status before updating the order and inserting the history record within the same database transaction.

## 7. PDF Extraction Approach

I used `pdf-parse` to extract the existing text layer of the PDF and regular expressions to identify PO fields and line items.

The parser supports different date formats, currency prefixes, comma-separated amounts and wrapped product descriptions.

The system does not consider a PDF readable simply because it contains text. It checks for recognizable purchase order labels and whether meaningful header fields can be extracted.

If the text is missing or garbled, the system creates a blank draft with the extraction method set to `manual`. The original PDF is retained, and the Creator can enter the details manually.

OCR could be added using Tesseract by converting PDF pages into images and extracting their text before passing it to the existing parser. OCR may struggle with blurry scans, rotated pages, small text and complicated table layouts. The extracted information would still require validation and manual review.

## 8. Authorization and HTTP Status Codes

| Status code | Reason |
|---|---|
| `401 Unauthorized` | User is not logged in or has an invalid or expired authentication token. |
| `403 Forbidden` | User is authenticated but does not have permission to perform the action, including self-approval or self-rejection. |
| `404 Not Found` | PO does not exist or the requesting user is not allowed to access it. This avoids exposing another user's PO information. |
| `409 Conflict` | Duplicate PO number or invalid status transition. |
| `400 Bad Request` | Invalid input, missing required fields or failed validation. |

The main permission checks are implemented in:

- `server/src/middleware/auth.middleware.js` – JWT verification and role checks.
- `server/src/routes/po.routes.js` – Role restrictions for individual endpoints.
- `server/src/services/po.service.js` – Ownership checks, self-approval prevention and status transitions.
- `server/src/middleware/csrf.middleware.js` – Trusted request origin verification.

The frontend hides unavailable actions based on roles, but the backend independently verifies all permissions.

## 9. Technical Decisions

| Technology | Reason for choosing it |
|---|---|
| React + Vite | Familiar frontend stack and quick development |
| Node.js + Express | Simple REST API implementation |
| PostgreSQL + `pg` | Relational data, constraints and transactions without an ORM |
| Supabase | Free-tier hosted database and object storage |
| bcryptjs + JWT | Password hashing and session authentication |
| Multer | Multipart PDF uploads and file size restrictions |
| pdf-parse | Local PDF text extraction without paid APIs |
| Zod + Day.js | Input validation and date normalization |
| Axios + Bootstrap | Simple API integration and frontend development |
| Render | Deployment of frontend and backend through one service |

The frontend was initialized using the standard Vite React starter template.

Monetary values are stored as integer paise to avoid floating-point calculation errors. Duplicate PO numbers are prevented using a database-level unique constraint.

Database transactions and row-level locking are used to keep approval status and action history consistent and prevent simultaneous approvals from succeeding twice.

## 10. Known Limitations and Future Improvements

- PDF extraction is based on text patterns and may not work with every supplier's document layout.
- Scanned and garbled PDFs require manual entry because OCR is not implemented.
- Additional extraction warnings are not permanently stored.
- The current session system does not support server-side JWT revocation before expiry.
- Render's free tier may introduce delays after periods of inactivity.
- With more time, I would add OCR, improve support for different PDF layouts, expand automated integration tests and improve monitoring and the review interface.

The main focus within the 30-hour assignment was to complete the core business workflow, enforce backend permissions and maintain reliable purchase order data rather than spend excessive time on UI styling.

## 11. AI Usage

AI was used during development for architecture planning, implementation guidance, debugging, PDF parsing logic and generating test cases.

The development conversation is included in the `/ai-session/` directory.

**AI conversation share link:** [https://chatgpt.com/share/6b0ab315-56c0-83ee-879e-143572d858ff]