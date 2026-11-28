PEP Brands FDE Technical Assignment(1).pdf
PDF

sample_1_digital(1).pdf
PDF

sample_2_mismatch(1).pdf
PDF

sample_3_resent(1).pdf
PDF

sample_4_garbled(1).pdf
PDF
Act like a forward deployed engineer, I have mcaffiene/hyphen assignment, state the objectives/functional requirements and easy guide to fulfill the required objectives i.e core a, core b, part1. This has to be completed in less than 30 hrs, use the tech stacks mentioned using node.js as runtime environment.
mCaffeine / HYPHEN FDE Assignment — Implementation Guide
1. Understanding the business objective
The assignment is to build a Purchase Order Management and Approval System for the Enterprise Engineering team at PEP Brands (mCaffeine and HYPHEN).

Currently, the Operations team receives purchase orders through emails, manually enters their details into spreadsheets and gets approval from the Finance team through WhatsApp or email.

Your application needs to replace this entire process with a centralized, secure, publicly deployed web application.

Existing business problem

Your application's solution

Manual data entry

Automatic PDF data extraction

Incorrect prices and quantities

Mathematical validation

Duplicate purchase orders

Database-level uniqueness check

Unauthorized approvals

Role-based access control

Self-approval of purchase orders

Server-side authorization

Missing approval records

Append-only action history

Lost PDF documents

Cloud object storage

Dependency on someone's laptop

Publicly hosted application

From an FDE perspective, the objective is not to build a sophisticated ERP system. It is to build a small, reliable business application that solves these specific operational problems. 
PEP Brands FDE Technical Assignment(1).pdf

Expected application workflow

Every submission, approval, rejection and resubmission is recorded in the action history.
2. Assignment priorities and marking scheme
Core A — Authentication and workflow

25 marks

Core B — Deployment and infrastructure

20 marks

Part 1 — PDF processing

15 marks

README

5 marks

AI transcript

5 marks

Interview

30 marks

Component

Marks

Priority

Core A

25

Compulsory

Core B

20

Compulsory

Part 1 — Level 1

8

High

Part 1 — Level 2

7

High

README

5

Compulsory

AI transcript

5

Compulsory

Interview

30

After shortlisting

The implementation and submission together account for 70 marks. The remaining 30 are interview marks.

Complete Core A and Core B first, followed by PDF extraction. Do not start with OCR. OCR is optional and carries no additional screening marks. 
PEP Brands FDE Technical Assignment(1).pdf

Deadline: 28 November 2026, 10:00 PM IST. Given the current time, you have less than 24 hours before submission, so I would target approximately 20 focused development hours rather than the full 30.

3. Recommended technology stack
I recommend a Node.js monolithic application using Express.js, EJS, Supabase and Render.

This avoids the complexity of maintaining and deploying separate frontend and backend applications.

Component

Technology

Purpose

Runtime

Node.js 22 LTS

Execute JavaScript on the server

Backend

Express.js

Routes, APIs and business logic

Frontend

EJS + Bootstrap 5

Forms, dashboards and tables

Database

Supabase PostgreSQL

Users, POs and action history

Object storage

Supabase Storage

Store original PDFs

Authentication

bcryptjs + JWT

Password hashing and login

PDF upload

Multer

Handle PDF uploads

PDF extraction

pdf-parse

Extract digital PDF text

Data validation

Zod

Validate incoming requests

Date processing

Day.js

Normalize date formats

Deployment

Render

Public web application

Version control

GitHub

Source code and submission

API testing

Postman / curl

Test server-side permissions

Why this stack?
JavaScript throughout the entire application.

Only one application to deploy.

Supabase provides both PostgreSQL and object storage.

No separate authentication server required.

SQL makes uniqueness constraints, relationships and atomic approvals straightforward.

PDF processing does not require an external AI API.

No Docker, Redis, microservices or message queues required.

EJS is sufficient because your application consists mainly of login screens, tables, forms and approval buttons. The assignment explicitly states that visual sophistication is not scored.

If you are already comfortable with React, you can use React with Vite instead and serve its production build from Express. Otherwise, EJS is the faster route.

4. System architecture

One public deployment, one backend and two managed data services.
All business logic should reside inside your Express backend. The browser must not directly decide whether a PO can be approved or whether a user has permission to access it.

5. Core A — Login, roles and approvals (25 marks)
This is the most important component of the assignment.

A1. Authentication — 4 marks
Functional requirements
Users must be able to log in using a username or email and password. Passwords must be hashed before storing them in the database.

You must create the following four test accounts:

Username

Creator

Approver

creator1

✓

—

creator2

✓

—

approver1

—

✓

lead1

✓

✓

The lead1 account exists specifically to test whether a user with both roles can approve their own PO.

How to implement
Use bcryptjs for password hashing and jsonwebtoken for authentication.

When creating users:

const passwordHash = await bcrypt.hash(password, 12);

When logging in:

const valid = await bcrypt.compare(
  password,
  user.password_hash
);

If the password is correct, issue a signed JWT containing the user's ID, with a limited expiry. Store it in an HTTP-only cookie, using Secure in production and SameSite protection.

Every protected request should pass through an authentication middleware that verifies the token and loads the user's identity and roles from the database.

Return 401 Unauthorized when authentication fails.

Do not build registration, password reset, email verification or Google login. None of these are required.

A2. Role-based access control — 9 marks
This carries the highest individual weight in Core A.

Functional requirements
Action

Creator

Approver

Create PO

Yes

No

View own POs

Yes

Not applicable

View other creators' submitted POs

No

Yes

Edit own draft/rejected PO

Yes

No

Submit own PO

Yes

No

Approve another user's submitted PO

No

Yes

Reject another user's submitted PO

No

Yes

Approve or reject own PO

Never

Never

A dual-role user receives both sets of permissions, but the self-approval restriction always applies.

These restrictions must be implemented on the server, not just by hiding buttons. 
PEP Brands FDE Technical Assignment(1).pdf

How to implement
Create two middleware functions:

requireAuth
requireRole

Use the middleware on every protected route.

router.post(
  "/:id/approve",
  requireAuth,
  requireRole("approver"),
  approvePO
);

Inside the approval service, enforce the ownership restriction:

if (po.created_by === req.user.id) {
  return res.status(403).json({
    message: "You cannot approve your own PO."
  });
}

When a Creator fetches their purchase orders, enforce ownership in the database query:

SELECT *
FROM purchase_orders
WHERE created_by = $1;

Never accept created_by, roles or an arbitrary new status from the browser as authoritative values.

HTTP error codes to use
Situation

Response

No valid login

401

Logged in but wrong role

403

Attempt to approve own PO

403

Creator attempts to view another creator's PO

404

PO does not exist

404

Invalid status transition

409

Duplicate PO number

409

Invalid values or missing rejection reason

400

File larger than 5 MB

413

Unexpected server failure

500

I recommend returning 404 when a Creator attempts to access another creator's PO because it avoids confirming that the other PO exists. Document this decision in the README.

A3. Approval workflow — 8 marks
Every PO has exactly one of four statuses.


Current status

Allowed action

New status

DRAFT

Submit

SUBMITTED

SUBMITTED

Approve

APPROVED

SUBMITTED

Reject with reason

REJECTED

REJECTED

Edit and resubmit

SUBMITTED

APPROVED

None

Final state

Important implementation rules
A Creator can edit only a DRAFT or REJECTED PO. Submitted and approved POs are locked. After rejection, the Creator must correct the existing PO rather than create a new one.

Use dedicated endpoints for submission, approval and rejection instead of a generic endpoint that accepts any status.

For additional reliability, use an atomic SQL update:

UPDATE purchase_orders
SET status = 'APPROVED'
WHERE id = $1
  AND status = 'SUBMITTED'
  AND created_by <> $2
RETURNING id;

If no row is updated, reject the request with the appropriate error.

Execute this update and the corresponding action-history insertion in the same database transaction. This prevents two simultaneous approvals from both succeeding and prevents approvals without audit records.

A4. Action history — 4 marks
Every submit, approve, reject and resubmit must record:

Field

Example

PO ID

Internal UUID

Actor

approver1

Action

REJECT

Previous status

SUBMITTED

New status

REJECTED

Remark

Incorrect unit price

Timestamp

Server-generated timestamp

The action history must appear on the PO details page.

For example:

PO-2026-001 — Action history
Submitted by creator1

27 Nov 2026 · 10:00 AM
Rejected by approver1

27 Nov 2026 · 10:15 AM
Incorrect unit price. Please verify with the vendor.

Resubmitted by creator1

27 Nov 2026 · 10:30 AM
Approved by approver1

27 Nov 2026 · 10:45 AM
Do not expose any API to edit or delete action-history records.

6. Database design
You only need four primary tables.


Critical database decisions
Data

Recommended type

IDs

UUID

PO date

DATE

Status

Enum or CHECK-constrained text

Money

BIGINT, in integer paise

Quantity

Positive integer for this MVP

Timestamps

TIMESTAMPTZ

Roles

TEXT array

PO number

TEXT with UNIQUE constraint

The most important database constraint is:

UNIQUE (po_number)

This guarantees that duplicate POs cannot be created even if two users upload the same PO at exactly the same time.

Allow a null PO number in incomplete manual-entry drafts, but require a valid and unique number before submission.

Why store money in integer paise?
JavaScript floating-point numbers can introduce rounding errors. Represent monetary amounts as integers instead.

Actual amount

Stored value

₹120.00

12000

₹245.50

24550

₹1,24,500.00

12450000

This is also explicitly required by the assignment, which permits either exact decimal values or integer paise.

7. Core B — Deployment and infrastructure (20 marks)
Core B ensures that your application is actually usable by the company, rather than being a project that only works on your laptop.

B1. Public deployment and hosted database — 6 marks
Functional requirements
Your application must be accessible through a public URL, and all data must persist across server restarts.

Implementation guide
Step 1: Initialize the Node.js project.

mkdir pep-po-manager
cd pep-po-manager
npm init -y

Install the required dependencies:

npm install express ejs pg dotenv
npm install bcryptjs jsonwebtoken cookie-parser
npm install @supabase/supabase-js
npm install multer pdf-parse zod dayjs
npm install helmet express-rate-limit
npm install -D nodemon

Use Node.js 22 with a current supported patch release and commit your package-lock.json.

Step 2: Create a Supabase project.

Visit Supabase.

Create a free project, open the SQL editor, create the four database tables and obtain the PostgreSQL connection string. Use the Supabase session pooler connection if your hosting environment does not support direct IPv6 connections.

Step 3: Create a basic Express server.

import express from "express";

const app = express();

app.get("/", (req, res) => {
  res.send("PEP Brands PO Management System");
});

app.listen(process.env.PORT || 3000, "0.0.0.0");

Set "type": "module" in package.json and configure the start script.

Step 4: Deploy to Render.

Visit Render.

Configuration

Value

Service type

Web Service

Runtime

Node

Instance type

Free

Build command

npm ci

Start command

npm start

Repository

Your GitHub repository

Add the environment variables through the Render dashboard.

Deploy this basic version within the first three hours, as specifically instructed in the assignment.

Render offers free web services, and Supabase offers free hosted PostgreSQL databases suitable for this project. 

Render Docs
+1

B2. Original PDF storage — 4 marks
Functional requirements
Every purchase order must retain its original PDF. The authorized user must be able to reopen the document from the PO details page.

Implementation guide
Create a private Supabase Storage bucket named:

purchase-orders
Use Multer to receive the uploaded file in memory.

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
});

Check the file type and PDF signature before processing it.

Store the PDF using a generated UUID-based path rather than the original filename.

const { error } = await supabase.storage
  .from("purchase-orders")
  .upload(filePath, req.file.buffer, {
    contentType: "application/pdf",
    upsert: false
  });

Save filePath in the purchase order database record.

When an authorized user clicks View original PDF, generate a temporary signed URL.

const { data, error } = await supabase.storage
  .from("purchase-orders")
  .createSignedUrl(filePath, 300);

The URL is valid for five minutes. Generate it only after checking that the user is authorized to view that PO.

If the PDF upload succeeds but PO creation fails, attempt to remove the orphaned storage object and log any cleanup failure.

Never store the PDFs permanently on Render's local filesystem.

B3. Health check, friendly errors and logs — 4 marks
Health check
Create a public /health endpoint that checks database connectivity.

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "OK",
      database: "connected"
    });
  } catch (error) {
    console.error(new Date().toISOString(), error.message);

    res.status(503).json({
      status: "unavailable",
      database: "disconnected"
    });
  }
});

A health check that always returns 200 is not sufficient.

Friendly errors
Technical problem

Message shown to the user

Invalid login

Incorrect username or password.

Duplicate PO

A PO with this number already exists.

Invalid transition

This PO is no longer awaiting approval.

Garbled PDF

This PDF cannot be read automatically. Please enter the details manually.

Mathematical mismatch

The document total does not match the calculated total.

Database failure

Service temporarily unavailable. Please try again.

Logging
Log errors with timestamps and useful diagnostic information.

console.error({
  timestamp: new Date().toISOString(),
  route: req.originalUrl,
  userId: req.user?.id,
  message: error.message
});

Do not expose stack traces, passwords, JWTs or database credentials to users. Avoid logging confidential document contents.

B4. Secrets management — 2 marks
Create a local .env file.

Your committed .env.example should contain only variable names:

PORT=
NODE_ENV=
DATABASE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
JWT_SECRET=
DEMO_USER_PASSWORD=
Add the following to .gitignore:

node_modules/
.env
.env.*
!.env.example
The Supabase service-role key must remain on the server. Do not include it in frontend JavaScript.

Use disposable passwords for the four publicly shared test accounts, not personal passwords or production credentials.

B5. Request journey in README — 4 marks
Describe the complete upload lifecycle.

Browser

Creator selects a PDF and clicks Upload.

Express middleware

Verify authentication, role, file type and size.

PDF parser

Extract text and identify PO fields.

Supabase Storage

Upload the original document.

Validation service

Check required fields, duplicate numbers and mathematical consistency.

PostgreSQL

Create a DRAFT with the storage path and extracted data.

Browser response

Display an editable review form with validation warnings.

Validation failures such as incorrect totals should permit an editable draft but prevent submission. Duplicate PO numbers must be rejected by the database.

Free-tier limitations
Render's free web service can sleep after 15 minutes of inactivity, and its filesystem is ephemeral. Supabase can pause free projects after seven days of low activity. Mention both limitations in your README and verify that the deployment remains accessible during the evaluation period. 

Render Docs
+2

8. Part 1 — PDF reading and validation (15 marks)
This part automates the manual work performed by the Operations Executive.

It is divided into two levels.

Requirement

Level 1

Level 2

Upload PDF up to 5 MB

✓

✓

Extract PO number

✓

✓

Extract PO date

✓

✓

Extract vendor

✓

✓

Extract PO total

✓

✓

Editable review form

✓

✓

Duplicate validation

✓

✓

Mathematical validation when line items exist

✓

✓

Automatically extract line items

—

✓

Editable line-item table

Manual entry

✓

Marks

8

7

Level 1: Header and total extraction
Step 1: Extract the text layer
Use the pdf-parse library.

For its version 2 API:

import { PDFParse } from "pdf-parse";

export async function extractText(buffer) {
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

The current library supports Node.js 22. Pin the installed version and avoid mixing older pdf-parse tutorials with the version 2 API. 

npm
+1

Step 2: Identify the required fields
Extract the following using regular expressions:

Field

Possible labels

PO number

PO Number, P.O. #, Order No.

Date

PO Date, Order Date

Vendor

Vendor, Supplier

Total

PO Total, Grand Total

For example:

const poNumberPattern =
  /(?:PO\s*Number|P\.?\s*O\.?\s*#|Order\s*No\.?)\s*:?\s*([A-Z0-9-]+)/i;

const poNumber =
  text.match(poNumberPattern)?.[1] || null;

Use separate extraction functions:

extractPONumber(text)
extractPODate(text)
extractVendor(text)
extractDocumentTotal(text)

This modular approach makes your code easier to debug and defend during the interview.

Step 3: Normalize dates
Handle the formats mentioned in the assignment.

Input

Database value

15-11-2026

2026-11-15

15/11/2026

2026-11-15

15.11.2026

2026-11-15

15 Nov 2026

2026-11-15

Use Day.js with its customParseFormat plugin and strict parsing. Reject invalid calendar dates.

Display the dates to the user in DD-MM-YYYY format.

Step 4: Normalize monetary values
All of these must be interpreted identically.

Input

Integer paise

₹1,24,500.00

12450000

Rs. 124500

12450000

INR 1,24,500

12450000

124,500

12450000

Example implementation:

function parseMoney(value) {
  const cleaned = String(value)
    .replace(/₹|INR|Rs\.?/gi, "")
    .replace(/,/g, "")
    .trim();

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error("Invalid money value");
  }

  const [whole, fraction = ""] = cleaned.split(".");

  const paise =
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, "0"));

  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Amount too large");
  }

  return Number(paise);
}

This avoids performing currency conversion using floating-point multiplication.

Step 5: Detect unreadable PDFs
Do not assume that a PDF is readable simply because it contains text.

Check whether the extracted text contains recognizable labels, a plausible PO number, parseable dates and monetary values.

const readable =
  hasRecognizableLabels(text) &&
  hasSufficientMeaningfulText(text);

If the text is unusable, return blank fields and set the extraction method to manual.

Show the following message:

This PDF cannot be read automatically. Please enter the purchase order details manually. Your original PDF has been retained.

Do not fill the form with guessed values.

For the assignment, you do not need to implement OCR. This manual fallback is explicitly accepted. 
PEP Brands FDE Technical Assignment(1).pdf

Level 2: Line-item extraction
I inspected the actual text layers of your attached sample PDFs. Samples 1–3 use essentially the same layout, which makes a deterministic parser practical.

You do not need an LLM or a complex document-processing pipeline to extract these samples.

Actual contents of sample 1
SKU

Description

Qty

Unit price

Amount

MC-001

Body Wash 200ml

500

₹120

₹60,000

MC-014

Coffee Face Scrub 100g

300

₹95

₹28,500

HY-203

Sunscreen SPF50 50ml

200

₹180

₹36,000

MC-027

Coffee Body Scrub with Arabica Extract and Walnut Shell 250g

150

₹210

₹31,500

HY-118

Vitamin C Face Serum 30ml

400

₹245.50

₹98,200

Total

₹2,54,200

sample_1_digital(1).pdf
Notice that the fourth product description wraps onto another line. Your parser must account for this.
Suggested parsing algorithm
1. Extract the PDF text while preserving row breaks and, where necessary, text positions.
2. Locate the table header containing SKU, Description, Qty, Unit Price and Amount.
3. Locate the footer containing PO TOTAL.
4. Process the lines between the table header and footer.
5. Identify new product rows using a SKU and the numeric columns on the right.
6. Append wrapped descriptions to the preceding product row.
7. Normalize quantities and monetary values.
8. Return structured line items and run mathematical validation.

A sample structured line item could look like this:
{
  "sku": "MC-001",
  "description": "Body Wash 200ml",
  "quantity": 500,
  "unit_price_paise": 12000,
  "line_total_paise": 6000000
}


For the initial implementation, use regular expressions and parse numeric fields from right to left.

If flattened PDF text does not preserve columns reliably, use PDF.js text coordinates or the table-extraction facilities of your PDF library to reconstruct the rows.

Do not hardcode the sample PO numbers, vendors, filenames or totals.

9. Server-side validation engine
Create a dedicated module:
services/validation.service.js


This module should contain all business validation rules, independently of the frontend and PDF parser.
Required validation rules
Validation	Condition
Required fields	PO number, date, vendor and total must exist
Quantity	Must be positive
Unit price	Must be positive
Line-item mathematics	Quantity × unit price matches printed line total within ₹1
PO mathematics	Sum of line totals matches document total within ₹1
Duplicate PO	Number must be globally unique across all users and statuses
No line items	Display “Line items not checked”

The assignment requires validation on the server and revalidation upon submission, regardless of what the browser sends. PEP Brands FDE Technical Assignment(1).pdf

Mathematical validation example
Using integer paise:
const TOLERANCE = 100;

function validateLineItem(item) {
  const calculated =
    BigInt(item.quantity) *
    BigInt(item.unit_price_paise);

  const difference =
    calculated - BigInt(item.line_total_paise);

  return difference >= -100n &&
         difference <= 100n;
}


The function assumes that the input has already been validated as positive, safe integers where appropriate.
Interactive example of the PO validation
The second sample PDF deliberately contains an incorrect document total. You can use this example to understand how the validation UI should behave.
Review purchase order
PO-2026-003 · XYZ Cosmetics LLP

DRAFT

SKU	Quantity	Unit price	Line total
MC-001			
MC-014			
HY-203			


Printed PO total (₹)
Calculated total₹1,24,500

Difference₹18,000


Submission blocked. Correct the invalid values.

Set document total to calculated totalInteractive UI illustration only. The actual application must repeat all checks on the server, and corrections should be verified against the original document.
Duplicate checking
Before saving, normalize the PO number consistently, for example by trimming whitespace and converting it to uppercase.

A preliminary database lookup can provide fast feedback, but the database's UNIQUE constraint remains authoritative.

Handle PostgreSQL error code 23505 for a violation of the PO-number unique constraint and return:
{
  "message": "A PO with this number already exists."
}


Do not disclose the existing PO's owner, status or other details.

10. Expected results for all four sample PDFs
These should become your acceptance tests.
sample_1_digital.pdf
PO-2026-001 · ABC IndustriesExpected: valid
Five line items, including one multiline description. Extracted total: ₹2,54,200.



sample_2_mismatch.pdf
PO-2026-003 · XYZ Cosmetics LLPExpected: submission blocked
Printed total: ₹1,42,500.

Calculated total: ₹1,24,500.

Difference: ₹18,000.



sample_3_resent.pdf
PO-2026-001 · Signed copyExpected: duplicate rejected
Upload after saving sample 1. It must fail even if uploaded by a different creator.



sample_4_garbled.pdf
Unreadable text layerExpected: manual entry
Preserve the original PDF and display an empty editable form with a clear warning.



These expected results are based on the actual supplied documents. sample_1_digital(1).pdf
sample_2_mismatch(1).pdf
sample_3_resent(1).pdf
sample_4_garbled(1).pdf


11. Required backend API endpoints
You do not need more than approximately 12 endpoints.
Method	Endpoint	Purpose
POST	/api/auth/login	Authenticate user
POST	/api/auth/logout	Clear login cookie
GET	/api/auth/me	Current user and roles
GET	/api/pos	List authorized POs
POST	/api/pos/upload	Upload, extract and create draft
GET	/api/pos/:id	View PO and history
PATCH	/api/pos/:id	Edit draft or rejected PO
POST	/api/pos/:id/submit	Submit or resubmit
POST	/api/pos/:id/approve	Approve
POST	/api/pos/:id/reject	Reject with reason
GET	/api/pos/:id/pdf	Retrieve authorized signed PDF URL
GET	/health	Application and database health

Add a separate manual-create endpoint if you want to support PO creation without automatic PDF processing.

Every business endpoint should go through the following pipeline:
Request
  → Authentication
  → Role verification
  → Resource ownership verification
  → Status verification
  → Input validation
  → Database transaction
  → Response


For cookie-based authentication, also implement CSRF protection for state-changing requests, such as verifying the request origin and using a CSRF token.

For edits and submissions, lock the relevant PO row within the database transaction or use an equivalent concurrency control mechanism. This prevents a simultaneous edit from changing the contents of a PO that has just been submitted.

12. Frontend requirements
You only need four main screens.

The following are suggested interface wireframes, not screenshots of an implemented application.
SCREEN 1 — LOGINPEP Brands
Purchase Order Management
Usernamecreator1


Password••••••••

Sign in



Username and password authentication with clear error messages.

SCREEN 2 — CREATOR DASHBOARDMy purchase orders

+ Upload PO


Drafts2


Submitted3


Approved5


Rejected1



PO number	Vendor	Status
PO-2026-001	ABC Industries	Approved
PO-2026-003	XYZ Cosmetics	Draft
PO-2026-004	Vendor Ltd.	Rejected

Creators can see only their own POs, their statuses and available actions.

SCREEN 3 — PO REVIEW AND DETAILSPO-2026-001

DRAFT

VendorABC Industries

PO date15-11-2026

Extraction methodText layer

Document total₹2,54,200


Original purchase order
View PDF


Mathematical validation passed


Save draft

Submit for approval


Editable header and line-item table, validation warnings, original PDF and action history.

SCREEN 4 — FINANCE APPROVAL DASHBOARDAwaiting approval
Submitted purchase orders from all creatorsPO number	Creator	Amount
PO-2026-001	creator1	₹2,54,200
PO-2026-003	creator2	₹1,24,500


Selected purchase order
Reject

Approve


Approvers can review submitted POs and approve or reject them. Rejection opens a mandatory reason field.

For lead1, provide both a My POs tab and an Approval Queue tab. Disable self-approval in the UI and independently enforce the restriction on the backend.

13. Recommended project folder structure
pep-po-manager/
│
├── src/
│   ├── app.js
│   │
│   ├── config/
│   │   ├── database.js
│   │   └── supabase.js
│   │
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── authorize.js
│   │   ├── csrf.js
│   │   ├── upload.js
│   │   └── errorHandler.js
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── po.routes.js
│   │   └── page.routes.js
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── po.controller.js
│   │
│   ├── services/
│   │   ├── po.service.js
│   │   ├── workflow.service.js
│   │   ├── pdf.service.js
│   │   ├── storage.service.js
│   │   └── validation.service.js
│   │
│   ├── utils/
│   │   ├── money.js
│   │   ├── dates.js
│   │   └── logger.js
│   │
│   ├── views/
│   │   ├── login.ejs
│   │   ├── dashboard.ejs
│   │   ├── po-review.ejs
│   │   ├── po-details.ejs
│   │   └── approval-queue.ejs
│   │
│   └── public/
│       ├── styles.css
│       └── review.js
│
├── database/
│   ├── schema.sql
│   └── seed.js
│
├── tests/
│   ├── validation.test.js
│   ├── permissions.test.js
│   └── parser.test.js
│
├── ai-session/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md


The key separation is between routing, authorization, PDF extraction, validation and workflow. Avoid building everything inside one enormous app.js file.

14. Development roadmap — 20-hour implementation
Although the assignment allows 30 hours, the remaining time before the actual submission deadline is shorter. I recommend the following implementation schedule.
Target development time20 hours


Assignment allowance30 hours













Hour 0–2
Project setup and first deployment



Hour 2–4
Database, authentication and roles



Hour 4–7.5
PO creation, approval workflow and audit history



Hour 7.5–10
File storage, health check and logging



Hour 10–12.5
Level 1 PDF extraction and review form



Hour 12.5–15
Level 2 line items and mathematical validation



Hour 15–17
Testing and bug fixing



Hour 17–19
README and AI transcript



Hour 19–20
Final deployment and submission buffer



Development milestones
Milestone	Definition of done
Hour 2	Public URL works
Hour 4	All four accounts can log in
Hour 7.5	Core approval workflow works through API and UI
Hour 10	PDFs persist, health check works and Core A/B are live
Hour 12.5	Digital PDF headers are automatically extracted
Hour 15	Line items, duplicate detection and maths checks work
Hour 17	Acceptance and security tests passed
Hour 20	Repository and submission ready

If you are falling behind at Hour 13, complete Level 1 properly before attempting Level 2. Never sacrifice the compulsory Core functionality for PDF processing.

15. Testing checklist
The evaluators may deliberately bypass your frontend and call your API directly. This is where your application needs to be particularly reliable.
Acceptance testing

0/31 passed



Authentication
[ ] Unauthenticated PO request returns 401
[ ] Incorrect password is rejected
[ ] All four test accounts can log in


Authorization
[ ] creator1 cannot view creator2's PO
[ ] creator1 cannot edit creator2's PO
[ ] Creator cannot call the approval endpoint
[ ] Approver cannot edit PO contents
[ ] lead1 cannot approve or reject their own PO
[ ] Unauthorized user cannot retrieve another user's PDF


Workflow
[ ] DRAFT can be submitted
[ ] SUBMITTED cannot be edited
[ ] Rejection requires a non-empty reason
[ ] REJECTED can be edited and resubmitted
[ ] APPROVED cannot be edited or resubmitted
[ ] Second approval is rejected
[ ] Every transition creates one history record
[ ] Concurrent approvals cannot both succeed


PDF processing
[ ] Sample 1 extracts all five line items
[ ] Wrapped product description is preserved
[ ] Sample 2 flags ₹18,000 mismatch
[ ] Sample 3 is rejected as a duplicate
[ ] Sample 4 opens a blank manual-entry form
[ ] Invalid quantities and prices block submission
[ ] Files larger than 5 MB are rejected
[ ] Missing line items show an explicit warning


Deployment
[ ] Public URL works from an incognito browser
[ ] /health checks actual database connectivity
[ ] PDFs and data persist after server restart
[ ] No real secrets are committed to GitHub
[ ] README contains four test logins
[ ] Full AI transcript is included


Use Postman for API-level testing and Node's built-in node:test module for a small number of automated tests. Automated tests are not mandatory, but tests demonstrating permission enforcement and mathematical validation can strengthen your submission.

16. Final submission requirements
Do not overlook these requirements, even if the application works perfectly.
Deliverable	Requirement
GitHub repository	New and public
Repository name	<AdmissionNumber>_mCaffeine_FDE
Git history	Incremental commits throughout development
Live URL	Public Render deployment
Test accounts	All four usernames and passwords
AI transcript	Full, unedited conversation inside /ai-session/
AI share link	Include if supported
README	Approximately two pages
Demo video	Optional, maximum three minutes

The assignment specifically permits AI usage without penalizing you for how much you use it. However, the evaluators want to see your problem decomposition, verification of generated code and corrections to AI mistakes. PEP Brands FDE Technical Assignment(1).pdf

Suggested README structure
# PEP Brands Purchase Order Management System

## Student Details
## Live Application and Test Credentials
## Business Problem
## Implemented Features
## Technology Stack
## Architecture Diagram
## Upload Request Journey
## Authentication and Authorization
## PDF Extraction Approach
## Validation Rules
## Local Installation
## Testing
## Known Limitations
## Future Improvements


Include your actual limitations. For example, if OCR is not implemented, state that rather than claiming that all PDF formats are supported.

17. Interview preparation
As an FDE, you will also be evaluated on whether you understand the system you have built.
Likely interview question	Expected explanation
Why Node.js?	One language, rapid development, suitable for this web application
Why PostgreSQL?	Unique constraints, transactions and relational integrity
Why not store PDFs in the database?	Object storage separates binary files from structured data
Why not use an LLM to extract every PDF?	Deterministic parsing is cheaper, predictable and avoids hallucinated values
How do you prevent self-approval?	Check both role and resource ownership on the server
What if someone bypasses the frontend?	API authorization independently enforces every rule
What if two approvers click simultaneously?	Conditional update and transaction
What if the PDF contains incorrect totals?	Independent mathematical validation blocks submission
Why integer paise?	Prevent currency rounding errors
How do you detect a duplicate signed copy?	Global PO-number uniqueness rather than file hash alone
Why can a PDF look normal but have unreadable text?	Visible glyphs and the underlying text mapping can differ
How would you add OCR?	Render pages as images, use an OCR engine, reconstruct fields and apply the same validation
Why private object storage?	Prevent unrestricted access to confidential supplier documents

Important troubleshooting scenario
The assignment asks what you would do if Finance reports that the Approve button is failing while 12 purchase orders need to be cleared.

Your response should be:
1. Check /health to verify application and database connectivity.
2. Reproduce the issue using a test approver.
3. Inspect the failed request and its HTTP response.
4. Check Render logs using timestamps and the affected route.
5. Verify user permissions, current PO status, database connectivity and environment configuration.
6. Fix the underlying issue, retest the workflow and redeploy.
7. Communicate the issue and its resolution to Finance without bypassing approval controls.

18. What not to build
Avoid these features for the initial submission because they are either unnecessary or offer little return on development time.
Feature	Decision
OCR using Tesseract	Skip initially
AI-powered extraction	Not necessary
Gmail integration	Not required
Email notifications	Not required
WhatsApp integration	Not required
User registration	Not required
Admin user-management dashboard	Not required
Vendor management system	Not required
Payment processing	Not required
Complex analytics dashboard	Not required
Docker and Kubernetes	Unnecessary
Microservice architecture	Unnecessary
Multi-level approval hierarchy	Outside scope

19. Final recommended implementation
PEP Brands — PO Management System
RuntimeNode.js 22


BackendExpress.js


FrontendEJS + Bootstrap


DatabaseSupabase PostgreSQL


StorageSupabase Storage


DeploymentRender


PDF extractionpdf-parse + Regex


Authenticationbcryptjs + JWT




Target cost₹0

Target effort20h

Submission marks70/70


Implementation targets, not guaranteed marks or development time.
My recommendation is to implement the project in this exact order:

Deploy → Database → Authentication → Authorization → Manual PO creation → Approval workflow → Audit history → PDF storage → Header extraction → Line-item extraction → Validation → Testing → README.

I selected EJS instead of React, custom authentication instead of hosted authentication, integer paise instead of decimal arithmetic, and deterministic PDF parsing instead of AI to reduce implementation complexity. These are proposed engineering decisions, not additional assignment requirements.

The main limitation is that the actual Node.js implementation and deployment have not yet been built or tested. The proposed parser targets the supplied digital PDF layout and reasonable variations, rather than arbitrary supplier document templates.

Your strongest submission will be a small, working, secure purchase order management system that you can explain line by line, rather than a larger application containing features that are only partially functional.
Start with the flow, just keep in mind that I want to use react over EJS as I am more comfortable with it.
We will use React + Vite for the frontend and Node.js + Express for the backend, with Supabase for the database and PDF storage, and Render for deployment.

We will proceed phase by phase, building and testing each functionality before moving to the next. This will also make your AI transcript demonstrate a structured engineering approach, as required by the assignment.

Phase 0 — Finalize the architecture and flow
0.1 Final technology stack
Component

Technology

Frontend

React + Vite

Styling

Bootstrap 5

Routing

React Router

Backend

Node.js + Express.js

Database

Supabase PostgreSQL

Object storage

Supabase Storage

Database driver

pg

Authentication

JWT + bcryptjs

API calls

Axios

File upload

Multer

PDF extraction

pdf-parse

Input validation

Zod

Deployment

Render

Version control

GitHub

We will maintain a single GitHub repository containing the frontend and backend. Express will serve the compiled React frontend in production, so we only need one Render deployment.

0.2 Application architecture

0.3 Development sequence
Phase 1 — Project setup and initial deployment

React, Express, GitHub and Render.

Phase 2 — Database setup

Supabase, database schema and seed users.

Phase 3 — Authentication

Login, logout, password hashing and JWT middleware.

Phase 4 — Core A

Role-based authorization, PO CRUD, approval workflow and action history.

Phase 5 — Core B

PDF storage, health check, logging and error handling.

Phase 6 — Part 1, Level 1

PDF upload, header extraction and editable review form.

Phase 7 — Part 1, Level 2

Line-item extraction, mathematical validation and duplicate prevention.

Phase 8 — Testing and submission

Security testing, README, transcript and final deployment.

We will start with Phase 1 now. The objective is to get React and Express communicating locally and deploy the basic application before implementing any complex functionality.

Phase 1 — Project setup and initial deployment
Target duration: 1–2 hours

At the end of this phase, you should have a working React frontend connected to an Express backend, hosted at a public URL.

Step 1: Verify prerequisites
Open the VS Code terminal and execute:

node -v
npm -v
git --version

Use Node.js 22.12 or newer within the Node.js 22 LTS release line. Current Vite versions require at least Node.js 22.12 when using Node 22. 

Vite

You will also need accounts on GitHub, Render and Supabase.

Step 2: Initialize the project
Execute the following commands:

mkdir 23JE0200_mCaffeine_FDE
cd 23JE0200_mCaffeine_FDE

git init
npm init -y

npm create vite@latest client -- --template react

mkdir server
cd server
npm init -y
cd ..

I have used your admission number in the repository name according to the assignment's naming convention.

Your initial folder structure should look like:

23JE0200_mCaffeine_FDE/
├── client/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
├── server/
│   └── package.json
└── package.json
Step 3: Install frontend dependencies
cd client
npm install
npm install axios react-router-dom bootstrap
cd ..

Package

Purpose

axios

Communicate with the backend API

react-router-dom

Navigate between application pages

bootstrap

Quickly create forms, tables and dashboards

We don't need Redux for this project. React Context and useState will be sufficient.

Step 4: Install backend dependencies
cd server

npm install express dotenv pg
npm install bcryptjs jsonwebtoken cookie-parser
npm install @supabase/supabase-js
npm install multer pdf-parse zod dayjs
npm install helmet express-rate-limit

npm install -D nodemon

npm pkg set type=module
npm pkg set scripts.start="node src/app.js"
npm pkg set scripts.dev="nodemon src/app.js"

mkdir src
cd ..

Do not install cors at this stage. We will use a Vite development proxy and a same-origin production deployment to simplify authentication and avoid unnecessary CORS configuration.

Step 5: Create the Express server
Create server/src/app.js.


import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();

app.use(express.json());

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);

// Temporary endpoint to test connectivity
app.get("/api/ping", (req, res) => {
  res.json({
    success: true,
    message: "Express backend is connected"
  });
});

// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});

// Serve React in production
if (process.env.NODE_ENV === "production") {
  const clientPath = path.resolve(
    __dirname,
    "../../client/dist"
  );

  app.use(express.static(clientPath));

  app.get("/{*splat}", (req, res) => {
    res.sendFile(path.join(clientPath, "index.html"));
  });
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

What this code does
It starts an Express server on port 5000 locally, provides an endpoint for testing connectivity and serves the compiled React application in production.

The /{*splat} route is intentional: Express 5 requires named wildcard routes, unlike many older Express tutorials. 

Express.js

We are using /api/ping temporarily. The assignment's actual /health endpoint will be implemented when we connect the database, because it must verify real database connectivity.

Step 6: Configure the React development proxy
Replace client/vite.config.js with:


import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    port: 5173,

    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true
      },
      "/health": {
        target: "http://localhost:5000",
        changeOrigin: true
      }
    }
  }
});

Why use a proxy?
Local development
React — localhost:5173

GET /api/ping
Vite proxy
Forward request to port 5000
Express — localhost:5000

Production
Single Render URL

React frontend + Express API

Your React application can simply call /api/ping in both local development and production without changing its API URL.

Step 7: Connect React with Express
Replace client/src/App.jsx with:


import { useEffect, useState } from "react";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";

function App() {
  const [message, setMessage] = useState("Connecting...");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    axios.get("/api/ping")
      .then((response) => {
        setMessage(response.data.message);
        setConnected(true);
      })
      .catch(() => {
        setMessage("Unable to connect to backend");
      });
  }, []);

  return (
    <div className="container py-5">
      <h1>PEP Brands</h1>

      <h4 className="text-secondary">
        Purchase Order Management System
      </h4>

      <hr />

      <div
        className={`alert ${
          connected ? "alert-success" : "alert-secondary"
        }`}
      >
        {message}
      </div>

      <p>mCaffeine | HYPHEN</p>
    </div>
  );
}

export default App;

Step 8: Configure the root package.json
Replace the root package.json with:


{
  "name": "pep-po-management",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "install:all": "npm ci --prefix server && npm ci --prefix client",
    "dev:server": "npm run dev --prefix server",
    "dev:client": "npm run dev --prefix client",
    "build": "npm run build --prefix client",
    "start": "npm start --prefix server"
  },
  "engines": {
    "node": "22.x"
  }
}

This allows you to manage both applications from the root directory.

Step 9: Configure environment variables
Create server/.env:

PORT=5000
NODE_ENV=development
Create server/.env.example:

PORT=
NODE_ENV=
DATABASE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
JWT_SECRET=
DEMO_USER_PASSWORD=
Create .gitignore in the root directory:

node_modules/
dist/

.env
.env.*
!.env.example

*.log
.DS_Store
Never enter actual credentials or secret keys into .env.example, GitHub or the AI transcript.

Step 10: Run the application locally
Open two terminals in VS Code.

Terminal 1 — Backend

npm run dev:server

Expected output:

Server running on port 5000
Terminal 2 — Frontend

npm run dev:client

Open http://localhost:5173.

Your application should resemble this:


localhost:5173
PEP Brands
Purchase Order Management System

Express backend is connected

mCaffeine | HYPHEN

You can also test the backend independently by opening http://localhost:5000/api/ping.

Expected response:

{
  "success": true,
  "message": "Express backend is connected"
}

Step 11: Push the project to GitHub
Create a new public repository named:

23JE0200_mCaffeine_FDE

Do not initialize it with a README if you already initialized Git locally.

Run:

git add .
git commit -m "chore: initialize React and Express application"

git branch -M main

git remote add origin https://github.com/YOUR_USERNAME/23JE0200_mCaffeine_FDE.git

git push -u origin main

Replace YOUR_USERNAME with your actual GitHub username.

Before pushing, ensure the .env file is ignored and both frontend and backend package-lock.json files are included.

Step 12: Deploy on Render
Visit the Render Dashboard.

Select New → Web Service, connect GitHub and select your repository.

Use the following configuration:

Field

Value

Name

pep-po-manager

Language

Node

Branch

main

Root directory

Leave empty

Instance type

Free

Build command

npm run install:all && npm run build

Start command

npm start

Auto deploy

Enabled

Add the environment variable:

NODE_ENV=production
Render will supply the production port automatically.

Render supports deploying Express applications directly from GitHub repositories. 

Render Docs
+1

After deployment, test both your public homepage and the /api/ping endpoint.

Phase 1 completion checklist
Phase 1 progress
0/10 completed


Node.js and Git installed

React project initialized

Express backend initialized

Frontend and backend dependencies installed

Vite proxy configured

React communicates with Express locally

Environment variables and .gitignore configured

Project pushed to public GitHub repository

Application deployed on Render

Public homepage and /api/ping work
What comes next?
Phase 2 — Supabase database setup

We will create the four database tables, configure their relationships and constraints, connect PostgreSQL to Express, seed the four compulsory test users and implement the database-connected /health endpoint.

The code above is the initial scaffold, not the completed application. I have not executed it on your machine or deployed it to your accounts. Verify Phase 1 before proceeding so that configuration errors don't accumulate during subsequent development.
I have achieved basic deployment, now i have to create database setup, I am thinking to have 4 tables like- users, orders, history etc, and have relation among them, along with that guide me to create schemas
Phase 2 — Database design and Supabase setup
Now that your basic deployment is working, we can establish the database foundation for Core A, Core B and Part 1.

Your idea of using four relational tables is appropriate. We will use PostgreSQL on Supabase, accessed through the pg library in our Node.js backend.

The objective of this phase is to create a database that supports the entire assignment without requiring major schema changes later.

1. Database tables
Table

Purpose

users

User credentials, identity and roles

orders

Purchase order details, status, creator and PDF reference

line_items

Individual products belonging to a purchase order

history

Append-only record of submissions, approvals and rejections

We don't need separate tables for roles, vendors, products or PDF files for this assignment. Keeping four tables will reduce development time while satisfying the functional requirements.

2. Entity Relationship Diagram (ERD)

PK = Primary Key · FK = Foreign Key · 1:N = One-to-many relationship
Relationships between tables
Parent table

Child table

Relationship

Foreign key

users

orders

One-to-many

orders.created_by

orders

line_items

One-to-many

line_items.order_id

orders

history

One-to-many

history.order_id

users

history

One-to-many

history.actor_id

For example, creator1 can create multiple purchase orders. Each purchase order can have multiple line items and multiple history entries. Each history entry identifies the user who performed that action.

3. Design the database schemas
Before creating the tables, we need to understand what each column does and why it is required.

3.1 Users table
This table handles authentication and role-based access control for Core A.

Column

Data type

Constraint

id

UUID

Primary key

username

TEXT

Unique, not null

password_hash

TEXT

Not null

roles

TEXT[]

Not null

created_at

TIMESTAMPTZ

Default current time

Why use an array for roles?
The assignment requires four users, including one with both roles.

Username

Roles

creator1

["creator"]

creator2

["creator"]

approver1

["approver"]

lead1

["creator", "approver"]

Using a PostgreSQL array eliminates the need for separate roles and user_roles tables.

In JavaScript, checking permissions becomes as simple as:

user.roles.includes("approver")

SQL schema
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    username TEXT UNIQUE NOT NULL,

    password_hash TEXT NOT NULL,

    roles TEXT[] NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_roles CHECK (
        cardinality(roles) > 0
        AND roles <@ ARRAY['creator', 'approver']::TEXT[]
        AND array_position(roles, NULL) IS NULL
    )
);

The valid_roles constraint prevents invalid roles from being stored in the database.

3.2 Orders table
This is the central table of your application. It stores the header information extracted from the PDF, the approval status and ownership information.

Column

Data type

Purpose

id

UUID

Internal order identifier

po_number

TEXT

Unique business PO number

po_date

DATE

Purchase order date

vendor_name

TEXT

Supplier name

document_total_paise

BIGINT

Total printed on PDF

status

ENUM

Current approval status

created_by

UUID

Foreign key to users

pdf_path

TEXT

Supabase Storage object path

extraction_method

ENUM

Text extraction or manual entry

created_at

TIMESTAMPTZ

Creation timestamp

updated_at

TIMESTAMPTZ

Last modification timestamp

Create enums first
An enum limits a column to a predefined set of values.

CREATE TYPE order_status AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'APPROVED',
    'REJECTED'
);

CREATE TYPE extraction_method AS ENUM (
    'text_layer',
    'manual'
);

This ensures that an invalid status such as PENDING or COMPLETED cannot accidentally be inserted.

SQL schema
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    po_number TEXT UNIQUE,

    po_date DATE,

    vendor_name TEXT,

    document_total_paise BIGINT CHECK (
        document_total_paise >= 0
    ),

    status order_status NOT NULL DEFAULT 'DRAFT',

    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    pdf_path TEXT NOT NULL,

    extraction_method extraction_method
        NOT NULL DEFAULT 'manual',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT normalized_po_number CHECK (
        po_number IS NULL OR (
            po_number = UPPER(BTRIM(po_number))
            AND po_number <> ''
        )
    ),

    CONSTRAINT required_order_fields CHECK (
        status = 'DRAFT'
        OR (
            po_number IS NOT NULL
            AND po_date IS NOT NULL
            AND vendor_name IS NOT NULL
            AND BTRIM(vendor_name) <> ''
            AND document_total_paise IS NOT NULL
        )
    )
);

Important design decisions
Why are some columns nullable?

Suppose the user uploads sample_4_garbled.pdf. The application cannot extract the PO number, date or vendor.

However, we still need to create a draft so that the user can enter those details manually.

The database therefore allows incomplete drafts but requires the header fields when the PO is submitted.

Why have both id and po_number?

id

po_number

Internal identifier

Business identifier

Generated automatically

Extracted from PDF

Never changes

Can be corrected during review

Used in foreign keys

Used for duplicate detection

UUID

Example: PO-2026-001

Using a UUID as the primary key ensures that correcting the PO number does not break relationships with line items or history.

Why is the PO number unique?

The assignment specifically requires duplicate detection at the database level, across all users and statuses.

po_number TEXT UNIQUE

PostgreSQL allows multiple NULL values under an ordinary unique constraint, which lets us store multiple incomplete drafts.

Why store money in paise?

Actual amount

Stored value

₹120.00

12000

₹245.50

24550

₹2,54,200.00

25420000

This avoids floating-point rounding errors during financial calculations.

3.3 Line items table
A purchase order can contain multiple products. Instead of storing those products as multiple columns inside orders, we create a separate relational table.

Column

Data type

Purpose

id

UUID

Primary key

order_id

UUID

Foreign key to orders

sku

TEXT

Product identifier

description

TEXT

Product description

quantity

INTEGER

Number of units

unit_price_paise

BIGINT

Price per unit

line_total_paise

BIGINT

Printed line amount

position

INTEGER

Original row order in PDF

SQL schema
CREATE TABLE line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    sku TEXT NOT NULL,

    description TEXT NOT NULL,

    quantity INTEGER NOT NULL CHECK (
        quantity > 0
    ),

    unit_price_paise BIGINT NOT NULL CHECK (
        unit_price_paise > 0
    ),

    line_total_paise BIGINT NOT NULL CHECK (
        line_total_paise >= 0
    ),

    position INTEGER NOT NULL CHECK (
        position > 0
    ),

    UNIQUE (order_id, position)
);

Why do we store the line total separately?
We could calculate the line total from quantity and unit price. However, that would defeat one of the objectives of the assignment: detecting errors in the original PDF.

We need to distinguish between:

Calculated line total
=
Quantity
×
Unit price
Calculated line total=Quantity×Unit price
and the line total printed in the document.

Example: Line-item validation
Quantity
500
Unit price (₹)
120
Printed total (₹)
65000
Calculated amount
₹60,000
Difference
₹5,000
 Validation failed — submission blocked

The assignment allows a monetary difference of up to ₹1.
Do not create a database constraint requiring the calculated total and printed total to match. Otherwise, you cannot store a draft containing a mathematical mismatch for the user to review and correct.

One implementation decision here is that incomplete or invalid line-item edits remain in the React review form until they satisfy the basic database constraints. Monetary mismatches can still be saved as drafts. The full validation will run again on the server before submission.

3.4 History table
This table implements the audit trail required under Core A.

Column

Data type

Purpose

id

UUID

Primary key

order_id

UUID

PO being acted upon

actor_id

UUID

User performing the action

action

ENUM

Submit, approve, reject or resubmit

previous_status

ENUM

Status before action

new_status

ENUM

Status after action

remark

TEXT

Rejection reason or optional remark

created_at

TIMESTAMPTZ

Server-generated timestamp

Create an action enum
CREATE TYPE history_action AS ENUM (
    'SUBMIT',
    'APPROVE',
    'REJECT',
    'RESUBMIT'
);

SQL schema
CREATE TABLE history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    actor_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    action history_action NOT NULL,

    previous_status order_status NOT NULL,

    new_status order_status NOT NULL,

    remark TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT rejection_reason_required CHECK (
        action <> 'REJECT'
        OR (
            remark IS NOT NULL
            AND BTRIM(remark) <> ''
        )
    ),

    CONSTRAINT valid_history_transition CHECK (
        (
            action = 'SUBMIT'
            AND previous_status = 'DRAFT'
            AND new_status = 'SUBMITTED'
        )
        OR (
            action = 'APPROVE'
            AND previous_status = 'SUBMITTED'
            AND new_status = 'APPROVED'
        )
        OR (
            action = 'REJECT'
            AND previous_status = 'SUBMITTED'
            AND new_status = 'REJECTED'
        )
        OR (
            action = 'RESUBMIT'
            AND previous_status = 'REJECTED'
            AND new_status = 'SUBMITTED'
        )
    )
);

Example of how history works
Suppose creator1 creates PO-2026-001, Finance rejects it, the creator corrects it and Finance approves it.

The orders table will contain only one record for that PO, with its current status as APPROVED.

The history table will contain four records:

Actor

Action

Previous

New

creator1

SUBMIT

DRAFT

SUBMITTED

approver1

REJECT

SUBMITTED

REJECTED

creator1

RESUBMIT

REJECTED

SUBMITTED

approver1

APPROVE

SUBMITTED

APPROVED

The rejection record also contains the rejection reason.

This gives the audit team a complete record of what happened without duplicating the purchase order itself.

4. Additional database constraints and automation
These improvements require little development effort and make the system more reliable.

4.1 Automatically update updated_at
PostgreSQL does not automatically change an updated_at column whenever a record is modified.

Create a trigger to handle this.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

Now, whenever an order is edited or its status changes, the timestamp is automatically updated.

4.2 Make history append-only
The assignment requires that history cannot be modified or deleted through the API or UI.

We can additionally enforce that rule at the database level.

CREATE OR REPLACE FUNCTION protect_history()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION
        'History records cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER history_append_only
BEFORE UPDATE OR DELETE ON history
FOR EACH ROW
EXECUTE FUNCTION protect_history();

Your application can insert and read history entries, but ordinary update and delete operations will fail.

Do not expose update or delete history endpoints either.

4.3 Create indexes
Indexes make frequently executed queries faster.

CREATE INDEX idx_orders_created_by
ON orders(created_by);

CREATE INDEX idx_orders_status
ON orders(status);

CREATE INDEX idx_history_order_id
ON history(order_id, created_at);

CREATE INDEX idx_history_actor_id
ON history(actor_id);

The unique constraints on po_number, username and (order_id, position) already create indexes, so separate indexes for those fields are unnecessary.

4.4 Enable Row Level Security
Since React will communicate only with Express, we do not want browsers accessing our database tables directly through Supabase's public Data API.

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

ALTER TABLE line_items ENABLE ROW LEVEL SECURITY;

ALTER TABLE history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    users, orders, line_items, history
FROM anon, authenticated;

We will not create any public-access RLS policies for these tables.

Our Express server will access PostgreSQL through its private database connection. A privileged database connection can bypass RLS, so Express must still enforce all authorization rules independently.

5. Create the database on Supabase
Step 1 — Create a Supabase project
Open the Supabase Dashboard.

How to Implement Drag-and-Drop File Uploads with React and Supabase
Select New Project and configure:

Project name: pep-po-manager

Database password: strong generated password

Region: nearest available region

Plan: Free

Keep the database password somewhere secure. Do not put it in your GitHub repository or AI transcript.

Step 2 — Open the SQL Editor
GraphQL | Supabase Docs
Navigate to SQL Editor → New query.

Execute the schema queries from the previous sections in the correct order.

Correct execution order
Create users table

Create order_status and extraction_method enums

Create orders table

Create line_items table

Create history_action enum

Create history table

Create functions and triggers
Create indexes
Enable RLS and revoke public access
The order matters because foreign keys reference tables that must already exist.

Step 3 — Verify the tables
Navigate to the Supabase Table Editor.

You should see the following four tables:

Database Tables

public schema
users

RLS enabled

orders

RLS enabled

line_items

RLS enabled

history

RLS enabled

You can also verify the tables with SQL:

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

Step 4 — Save the schema in your repository
Even though you executed the SQL using Supabase, you should also save all the SQL statements in your project.

Create:

server/
├── database/
│   └── schema.sql
├── src/
├── .env
└── package.json
Put all the schema creation queries into schema.sql, in the same execution order.

This makes your database reproducible and allows the evaluator to understand your schema without accessing your Supabase account.

6. Connect Node.js to PostgreSQL
Step 1 — Get the database connection string
Open your Supabase project and select Connect.

Choose the Session pooler connection string.

The session pooler is a suitable choice for our long-running Express application on Render and avoids potential IPv6 connectivity problems with direct database connections.

The connection string should resemble:

postgresql://postgres.PROJECT_REF:PASSWORD@POOLER_HOST:5432/postgres
Use the actual connection string supplied by Supabase. If your password contains reserved URL characters, URL-encode the password component.

Step 2 — Update your .env file
Inside server/.env:

PORT=5000
NODE_ENV=development

DATABASE_URL=YOUR_DATABASE_CONNECTION_STRING
Your DATABASE_URL should never be placed inside the React application.

Step 3 — Create the database configuration file
Create the following file:

server/src/config/database.js

import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: {
    rejectUnauthorized: true
  },

  max: 5,

  idleTimeoutMillis: 30000,

  connectionTimeoutMillis: 10000
});

pool.on("error", (error) => {
  console.error({
    timestamp: new Date().toISOString(),
    message: "Unexpected database connection error",
    error: error.message
  });
});

export default pool;

If your Supabase connection requires an additional CA certificate, configure the certificate supplied by Supabase rather than disabling certificate verification.

Why use a connection pool?
Without connection pooling, every incoming request might establish a new database connection.

A pool allows the backend to reuse existing connections.


A maximum of five connections is sufficient for our small application.
You can now execute database queries from any service or controller:

import pool from "../config/database.js";

const result = await pool.query(
  "SELECT id, username, roles FROM users"
);

console.log(result.rows);

7. Implement the /health endpoint
This completes an important requirement of Core B.

Open your existing server/src/app.js.

Add the import:

import pool from "./config/database.js";

Then add the following route before the production React fallback route:


app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "OK",
      database: "connected"
    });

  } catch (error) {
    console.error({
      timestamp: new Date().toISOString(),
      message: "Database health check failed",
      error: error.message
    });

    res.status(503).json({
      status: "unavailable",
      database: "disconnected"
    });
  }
});

Restart your backend:

npm run dev:server

Open:

http://localhost:5000/health

Expected result:

200 OK

{
  "status": "OK",
  "database": "connected"
}

If the database is unreachable, your API should return HTTP 503 instead of 200.

8. Seed the four compulsory users
We now need to create the four user accounts specified in the assignment.

Do not manually insert plaintext passwords into PostgreSQL. Use a Node.js seed script to generate bcrypt password hashes.

Step 1 — Add demo passwords to .env
DEMO_CREATOR1_PASSWORD=
DEMO_CREATOR2_PASSWORD=
DEMO_APPROVER1_PASSWORD=
DEMO_LEAD1_PASSWORD=
Fill these with disposable demo passwords locally.

These accounts are specifically for evaluation, so their login credentials will eventually be shared with the evaluators.

Step 2 — Create a seed script
Create:

server/database/seed.js

import bcrypt from "bcryptjs";
import pool from "../src/config/database.js";

const users = [
  {
    username: "creator1",
    password: process.env.DEMO_CREATOR1_PASSWORD,
    roles: ["creator"]
  },
  {
    username: "creator2",
    password: process.env.DEMO_CREATOR2_PASSWORD,
    roles: ["creator"]
  },
  {
    username: "approver1",
    password: process.env.DEMO_APPROVER1_PASSWORD,
    roles: ["approver"]
  },
  {
    username: "lead1",
    password: process.env.DEMO_LEAD1_PASSWORD,
    roles: ["creator", "approver"]
  }
];

async function seedUsers() {
  try {
    for (const user of users) {
      if (!user.password) {
        throw new Error(
          `Missing demo password for ${user.username}`
        );
      }
    }

    for (const user of users) {
      const passwordHash = await bcrypt.hash(
        user.password,
        12
      );

      await pool.query(
        `INSERT INTO users
            (username, password_hash, roles)
         VALUES ($1, $2, $3)
         ON CONFLICT (username) DO NOTHING`,
        [
          user.username,
          passwordHash,
          user.roles
        ]
      );

      console.log(`Seeded user: ${user.username}`);
    }

    console.log("User seeding completed.");

  } catch (error) {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;

  } finally {
    await pool.end();
  }
}

seedUsers();

Why use $1, $2 and $3?
These are parameterized SQL queries.

pool.query(
  "SELECT * FROM users WHERE username = $1",
  [username]
);

Parameterized queries help prevent SQL injection. Use this pattern for all database operations involving user input.

Step 3 — Add the seed command
From the root project directory:

cd server

npm pkg set scripts.seed="node database/seed.js"

npm run seed

Expected output:

Seeded user: creator1
Seeded user: creator2
Seeded user: approver1
Seeded user: lead1
User seeding completed.
The script is safe to rerun because it ignores existing usernames. It will not create duplicate users or reset existing passwords.

Step 4 — Verify the users
In Supabase SQL Editor, execute:

SELECT id, username, roles, created_at
FROM users
ORDER BY username;

Expected records:

Username

Roles

approver1

["approver"]

creator1

["creator"]

creator2

["creator"]

lead1

["creator", "approver"]

You should have four users with bcrypt-hashed passwords in the database.

9. Set up Supabase Storage
Since we are already configuring Supabase, we can create the storage bucket now and implement its upload functionality later.

Navigate to Storage → New bucket.

Configuration

Value

Bucket name

purchase-orders

Public bucket

No

Maximum file size

5 MB

Allowed MIME type

application/pdf

Keep the bucket private.

We will eventually store objects with paths such as:

purchase-orders/
├── 391e4b2a-.../original.pdf
├── 73eb42cb-.../original.pdf
└── 859a3bac-.../original.pdf
The UUID directory represents the internal order identifier.

The corresponding pdf_path column will contain:

391e4b2a-.../original.pdf
Store the object path, not the temporary signed URL, because signed URLs expire.

Add the required environment variables to your server .env when configuring the storage client:

SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
The service-role key must remain exclusively on the backend.

10. How the tables will work together
Consider a Creator uploading a digital purchase order.

Example database records
users

id
username
roles
U1	creator1	creator
U3	approver1	approver
U1 creates order O1
orders

id
PO number
created_by
status
O1	PO-2026-001	U1	
APPROVED

O1 contains multiple products
line_items

id
order_id
SKU
Quantity
L1	O1	MC-001	500
L2	O1	MC-014	300
L3	O1	HY-203	200
Actions recorded against O1
history

id
order_id
actor_id
action
H1	O1	U1	SUBMIT
H2	O1	U3	APPROVE
Illustrative records. Actual primary and foreign keys will be UUIDs.
Retrieving an order with its creator
SELECT
    o.*,
    u.username AS creator_name
FROM orders o
JOIN users u
    ON o.created_by = u.id
WHERE o.id = $1;

Retrieving all orders created by a user
SELECT *
FROM orders
WHERE created_by = $1
ORDER BY created_at DESC;

Retrieving the approver's queue
SELECT
    o.*,
    u.username AS creator_name
FROM orders o
JOIN users u
    ON o.created_by = u.id
WHERE o.status = 'SUBMITTED'
ORDER BY o.created_at ASC;

Retrieving the audit history
SELECT
    h.*,
    u.username AS actor_name
FROM history h
JOIN users u
    ON h.actor_id = u.id
WHERE h.order_id = $1
ORDER BY h.created_at ASC, h.id ASC;

These four queries will cover much of your dashboard and PO details functionality later. The backend must authenticate the user and verify their permissions before executing the relevant queries.

11. Update Render deployment
Open your existing Render service and navigate to its environment variables.

Add:

DATABASE_URL=YOUR_CONNECTION_STRING
Keep the existing NODE_ENV=production configuration.

You don't need to set PORT=5000 on Render, since Render supplies its own port.

Update server/.env.example so that it lists all required variable names without values.

Then commit your progress:

git add .
git commit -m "feat: add PostgreSQL schema and database connectivity"
git push

Once the new deployment is live, open:

https://YOUR-APP.onrender.com/health
Confirm that the deployed application can connect to the hosted database, not just your local application.

12. Updated project structure
After completing this phase, your project should resemble:

23JE0200_mCaffeine_FDE/
│
├── client/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── database/
│   │   ├── schema.sql
│   │   └── seed.js
│   │
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   └── app.js
│   │
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── package.json
13. Phase 2 completion checklist
Database setup progress
0/15


Supabase project created

Users table created

Orders table created

Line items table created

History table created

Foreign keys and unique constraints configured

Triggers and indexes created

RLS enabled

Schema saved in repository

Node.js connected to PostgreSQL

Four test users seeded with hashed passwords

Local /health endpoint works

Private PDF storage bucket created

Render environment variables configured

Public /health endpoint works
14. What we will implement next
Phase

Status

Phase 1 — Basic deployment

Completed

Phase 2 — Database setup

In progress

Phase 3 — Authentication

Upcoming

Phase 4 — Core A workflow

Upcoming

Phase 5 — Core B infrastructure

Partially implemented

Phase 6 — PDF extraction L1

Upcoming

Phase 7 — PDF extraction L2

Upcoming

Phase 8 — Testing and submission

Upcoming

Target time for Phase 2: 60–90 minutes.

The schema is intentionally designed with only four tables. I chose UUID primary keys, role arrays, integer paise, private PDF storage and database-level history protection to balance simplicity and reliability.

We do not store calculated_total or totals_match as separate columns because those values can be derived from the line items whenever needed, avoiding stale calculations.

The schemas and code have not been executed against your Supabase project. Also, database constraints alone do not enforce ownership, self-approval prevention or the complete approval workflow. Those checks will be implemented in the Express backend, with database transactions ensuring that status changes and history entries are recorded together.

Once this phase is complete, our next step is authentication using bcrypt, JWT, HTTP-only cookies, Express middleware and a React login page.

I understood the flow for database, give me steps to implement this concept in code
Phase 2 — Database implementation in code
Since you have already completed the basic React + Express deployment and understood the database relationships, we will now focus directly on implementation.

We will use Supabase PostgreSQL with raw SQL and the pg package. You don't need Prisma, Sequelize or another ORM for this project. Four tables are simple enough to manage using SQL.

Implementation flow
Install database dependencies
Create Supabase project and obtain connection string
Configure PostgreSQL connection in Node.js
Write SQL schemas for all four tables
Execute schemas using a Node.js migration script
Seed four compulsory test users
Implement database-connected health check
Update Render deployment
Step 1 — Set up the folder structure
Inside your existing project, create the following files:

server/
├── src/
│   ├── config/
│   │   └── database.js
│   └── app.js
│
├── database/
│   ├── schema.sql
│   ├── migrate.js
│   └── seed.js
│
├── .env
├── .env.example
└── package.json
File

Responsibility

database.js

Establish PostgreSQL connection

schema.sql

Define tables, relationships and constraints

migrate.js

Execute the database schema

seed.js

Insert initial test users

.env

Store private credentials

app.js

Express server and health endpoint

Step 2 — Install dependencies
Open your terminal:

cd server
npm install pg dotenv bcryptjs

If these packages are already installed, you can skip this step.

We will continue using ES modules, so make sure your server/package.json contains:

{
  "type": "module"
}

Step 3 — Create the Supabase database
Go to Supabase Dashboard and create a new project.

Use the following configuration:

Setting

Value

Project name

pep-po-manager

Database password

Generate a strong password

Region

Nearest available region

Plan

Free

Once the project is created, click Connect → Session pooler → Connection string.

Copy the connection string and add it to server/.env.

server/.env
PORT=5000
NODE_ENV=development

DATABASE_URL=YOUR_SUPABASE_CONNECTION_STRING

DEMO_CREATOR1_PASSWORD=YOUR_DEMO_PASSWORD
DEMO_CREATOR2_PASSWORD=YOUR_DEMO_PASSWORD
DEMO_APPROVER1_PASSWORD=YOUR_DEMO_PASSWORD
DEMO_LEAD1_PASSWORD=YOUR_DEMO_PASSWORD
Replace the placeholders with your actual values. Use disposable passwords for the evaluation accounts.

Ensure .env is included in .gitignore.

Step 4 — Configure the database connection
Create server/src/config/database.js.


import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing");
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: true
  },
  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000
});

pool.on("error", (error) => {
  console.error(
    new Date().toISOString(),
    "Database error:",
    error.message
  );
});

export default pool;

If your connection requires a Supabase CA certificate, configure that certificate rather than disabling SSL verification.

How this works
Whenever we want to interact with PostgreSQL from the backend, we can import pool and execute a query.

import pool from "./config/database.js";

const result = await pool.query(
  "SELECT NOW()"
);

console.log(result.rows);

We do not need to establish a new database connection inside every controller.

Step 5 — Create all four database schemas
Create server/database/schema.sql.

Copy the complete SQL code below into this file.


-- =========================================
-- 1. ENUMS
-- =========================================

CREATE TYPE order_status AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'APPROVED',
    'REJECTED'
);

CREATE TYPE extraction_method AS ENUM (
    'text_layer',
    'manual'
);

CREATE TYPE history_action AS ENUM (
    'SUBMIT',
    'APPROVE',
    'REJECT',
    'RESUBMIT'
);


-- =========================================
-- 2. USERS TABLE
-- =========================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    username TEXT UNIQUE NOT NULL,

    password_hash TEXT NOT NULL,

    roles TEXT[] NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_roles CHECK (
        cardinality(roles) > 0
        AND roles <@ ARRAY[
            'creator', 'approver'
        ]::TEXT[]
        AND array_position(roles, NULL) IS NULL
    )
);


-- =========================================
-- 3. ORDERS TABLE
-- =========================================

CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    po_number TEXT UNIQUE,

    po_date DATE,

    vendor_name TEXT,

    document_total_paise BIGINT CHECK (
        document_total_paise >= 0
    ),

    status order_status NOT NULL DEFAULT 'DRAFT',

    created_by UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    pdf_path TEXT NOT NULL,

    extraction_method extraction_method
        NOT NULL DEFAULT 'manual',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT normalized_po_number CHECK (
        po_number IS NULL OR (
            po_number = UPPER(BTRIM(po_number))
            AND po_number <> ''
        )
    ),

    CONSTRAINT required_order_fields CHECK (
        status = 'DRAFT'
        OR (
            po_number IS NOT NULL
            AND po_date IS NOT NULL
            AND vendor_name IS NOT NULL
            AND BTRIM(vendor_name) <> ''
            AND document_total_paise IS NOT NULL
        )
    )
);


-- =========================================
-- 4. LINE ITEMS TABLE
-- =========================================

CREATE TABLE line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    sku TEXT NOT NULL,

    description TEXT NOT NULL,

    quantity INTEGER NOT NULL CHECK (
        quantity > 0
    ),

    unit_price_paise BIGINT NOT NULL CHECK (
        unit_price_paise > 0
    ),

    line_total_paise BIGINT NOT NULL CHECK (
        line_total_paise >= 0
    ),

    position INTEGER NOT NULL CHECK (
        position > 0
    ),

    UNIQUE (order_id, position)
);


-- =========================================
-- 5. HISTORY TABLE
-- =========================================

CREATE TABLE history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    actor_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    action history_action NOT NULL,

    previous_status order_status NOT NULL,

    new_status order_status NOT NULL,

    remark TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT rejection_reason_required CHECK (
        action <> 'REJECT'
        OR (
            remark IS NOT NULL
            AND BTRIM(remark) <> ''
        )
    ),

    CONSTRAINT valid_history_transition CHECK (
        (
            action = 'SUBMIT'
            AND previous_status = 'DRAFT'
            AND new_status = 'SUBMITTED'
        )
        OR (
            action = 'APPROVE'
            AND previous_status = 'SUBMITTED'
            AND new_status = 'APPROVED'
        )
        OR (
            action = 'REJECT'
            AND previous_status = 'SUBMITTED'
            AND new_status = 'REJECTED'
        )
        OR (
            action = 'RESUBMIT'
            AND previous_status = 'REJECTED'
            AND new_status = 'SUBMITTED'
        )
    )
);


-- =========================================
-- 6. INDEXES
-- =========================================

CREATE INDEX idx_orders_created_by
ON orders(created_by);

CREATE INDEX idx_orders_status
ON orders(status);

CREATE INDEX idx_history_order_id
ON history(order_id, created_at);

CREATE INDEX idx_history_actor_id
ON history(actor_id);


-- =========================================
-- 7. AUTOMATIC TIMESTAMP UPDATE
-- =========================================

CREATE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();


-- =========================================
-- 8. PROTECT ACTION HISTORY
-- =========================================

CREATE FUNCTION protect_history()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION
        'History cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER history_append_only
BEFORE UPDATE OR DELETE ON history
FOR EACH ROW
EXECUTE FUNCTION protect_history();


-- =========================================
-- 9. DATABASE ACCESS SECURITY
-- =========================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
    users, orders, line_items, history
FROM anon, authenticated;

This single file defines the entire database.

Important constraints implemented
Constraint

What it achieves

PRIMARY KEY

Uniquely identifies each record

FOREIGN KEY

Establishes relationships between tables

UNIQUE

Prevents duplicate PO numbers and usernames

CHECK

Prevents invalid data

ENUM

Restricts allowed statuses and actions

TRIGGER

Automatically updates timestamps and protects history

INDEX

Improves query performance

RLS

Restricts direct public Data API access

Since we are implementing our own authentication, we will use the custom public.users table, not Supabase's auth.users table.

Step 6 — Create a migration script
Instead of manually executing every SQL query through the Supabase dashboard, we can create a Node.js script that reads and executes schema.sql.

Create server/database/migrate.js.


import fs from "node:fs/promises";
import pool from "../src/config/database.js";

async function migrate() {
  let client;

  try {
    const schema = await fs.readFile(
      new URL("./schema.sql", import.meta.url),
      "utf-8"
    );

    client = await pool.connect();

    await client.query("BEGIN");

    await client.query(schema);

    await client.query("COMMIT");

    console.log("Database schema created successfully.");

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error("Migration failed:", error.message);

    process.exitCode = 1;

  } finally {
    client?.release();
    await pool.end();
  }
}

migrate();

Why use a transaction?

If creating the third table fails, PostgreSQL rolls back the preceding schema changes as well. This avoids leaving the database partially configured.

Add the migration command
Inside the server directory, execute:

npm pkg set scripts.db:migrate="node database/migrate.js"

Now run:

npm run db:migrate

Expected output:

Database schema created successfully.
Run this migration only once on a fresh database. It is an initial schema migration, not a repeatable migration system. If you already created the tables manually, do not run it again.

Step 7 — Verify database creation
Open Supabase and navigate to Table Editor.

You should find:

Public schema

users

User credentials and roles
RLS enabled

orders

Purchase order records
RLS enabled

line_items

Products belonging to orders
RLS enabled

history

Approval audit trail
RLS enabled

You can also go to SQL Editor and execute:

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public';

If the migration succeeded, all four tables should appear.

Step 8 — Seed the four compulsory users
We now have the users table, but it is empty.

The assignment requires four specific test users. We will create these using a seed script instead of building an unnecessary registration system.

Create server/database/seed.js.


import bcrypt from "bcryptjs";
import pool from "../src/config/database.js";

const users = [
  {
    username: "creator1",
    password: process.env.DEMO_CREATOR1_PASSWORD,
    roles: ["creator"]
  },
  {
    username: "creator2",
    password: process.env.DEMO_CREATOR2_PASSWORD,
    roles: ["creator"]
  },
  {
    username: "approver1",
    password: process.env.DEMO_APPROVER1_PASSWORD,
    roles: ["approver"]
  },
  {
    username: "lead1",
    password: process.env.DEMO_LEAD1_PASSWORD,
    roles: ["creator", "approver"]
  }
];

async function seedUsers() {
  let client;

  try {
    for (const user of users) {
      if (!user.password) {
        throw new Error(
          `Password missing for ${user.username}`
        );
      }
    }

    client = await pool.connect();

    await client.query("BEGIN");

    for (const user of users) {

      const passwordHash = await bcrypt.hash(
        user.password,
        12
      );

      const result = await client.query(
        `INSERT INTO users
            (username, password_hash, roles)
         VALUES ($1, $2, $3)
         ON CONFLICT (username) DO NOTHING
         RETURNING username`,
        [
          user.username,
          passwordHash,
          user.roles
        ]
      );

      console.log(
        result.rowCount
          ? `Created: ${user.username}`
          : `Already exists: ${user.username}`
      );
    }

    await client.query("COMMIT");

    console.log("User seeding completed.");

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK");
    }

    console.error("Seed failed:", error.message);
    process.exitCode = 1;

  } finally {
    client?.release();
    await pool.end();
  }
}

seedUsers();

Password storage flow
Plaintext password

Supplied through .env
bcrypt.hash(password, 12)

Hashed password

Example: $2b$12$K8r2nV7...

PostgreSQL users table

Execute the seed script
npm pkg set scripts.db:seed="node database/seed.js"

npm run db:seed

Expected output:

Created: creator1
Created: creator2
Created: approver1
Created: lead1
User seeding completed.
Unlike the initial migration, this script can be safely rerun. Existing accounts will be skipped.

Verify the data
Execute this in Supabase SQL Editor:

SELECT id, username, roles
FROM users;

Expected result:

Username

Roles

creator1

creator

creator2

creator

approver1

approver

lead1

creator, approver

Step 9 — Implement the health endpoint
Open your existing server/src/app.js.

Import the database connection:

import pool from "./config/database.js";

Add this endpoint before the React wildcard fallback route:


app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    return res.status(200).json({
      status: "OK",
      database: "connected"
    });

  } catch (error) {

    console.error({
      timestamp: new Date().toISOString(),
      message: "Health check failed",
      error: error.message
    });

    return res.status(503).json({
      status: "unavailable",
      database: "disconnected"
    });
  }
});

Start your backend:

npm run dev

Visit:

http://localhost:5000/health

200 OK

Database connected
{
  "status": "OK",
  "database": "connected"
}

503 Unavailable

Database disconnected
{
  "status": "unavailable",
  "database": "disconnected"
}

This directly fulfils the database connectivity health check requirement of Core B.

Step 10 — Understand how to perform database operations in Node.js
Now that the database is configured, you will use the same connection pool throughout the application.

Fetch a user by username
We will use this query during authentication.

const result = await pool.query(
  `SELECT id, username, password_hash, roles
   FROM users
   WHERE username = $1`,
  [username]
);

const user = result.rows[0];

Create a draft order
const result = await pool.query(
  `INSERT INTO orders (
      po_number,
      po_date,
      vendor_name,
      document_total_paise,
      created_by,
      pdf_path
   )
   VALUES ($1, $2, $3, $4, $5, $6)
   RETURNING *`,
  [
    poNumber,
    poDate,
    vendorName,
    documentTotalPaise,
    userId,
    pdfPath
  ]
);

const order = result.rows[0];

Insert a line item
await pool.query(
  `INSERT INTO line_items (
      order_id,
      sku,
      description,
      quantity,
      unit_price_paise,
      line_total_paise,
      position
   )
   VALUES ($1, $2, $3, $4, $5, $6, $7)`,
  [
    orderId,
    "MC-001",
    "Body Wash 200ml",
    500,
    12000,
    6000000,
    1
  ]
);

Fetch orders belonging to a creator
const result = await pool.query(
  `SELECT *
   FROM orders
   WHERE created_by = $1
   ORDER BY created_at DESC`,
  [userId]
);

const orders = result.rows;

Fetch an order's action history
const result = await pool.query(
  `SELECT
      h.*,
      u.username AS actor_name
   FROM history h
   JOIN users u ON h.actor_id = u.id
   WHERE h.order_id = $1
   ORDER BY h.created_at ASC`,
  [orderId]
);

These are examples for your future controllers and services. You do not need to create these API endpoints yet. Authentication and authorization must be implemented before exposing them.

When creating an order with multiple line items, insert the order and its items within a single database transaction.

Step 11 — Create the PDF storage bucket
We can finish the remaining Supabase configuration now.

In your Supabase dashboard, navigate to Storage → New bucket.

Property

Value

Bucket name

purchase-orders

Public bucket

Disabled

File size limit

5 MB

Allowed MIME type

application/pdf

Install the Supabase client if you haven't already:

npm install @supabase/supabase-js

Add the following environment variables to server/.env:

SUPABASE_URL=YOUR_PROJECT_URL
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_KEY
Create server/src/config/supabase.js.


import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  }
);

export default supabase;

This client will be used for uploading PDFs and generating signed URLs in a later phase.

Never expose the server key to your React frontend.

Step 12 — Update package.json and environment template
Your server/package.json should now have the following scripts, along with its existing dependencies:

{
  "type": "module",
  "scripts": {
    "start": "node src/app.js",
    "dev": "nodemon src/app.js",
    "db:migrate": "node database/migrate.js",
    "db:seed": "node database/seed.js"
  }
}

Update server/.env.example:

PORT=
NODE_ENV=
DATABASE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
JWT_SECRET=
DEMO_CREATOR1_PASSWORD=
DEMO_CREATOR2_PASSWORD=
DEMO_APPROVER1_PASSWORD=
DEMO_LEAD1_PASSWORD=
The example file should contain variable names only, not actual credentials.

Step 13 — Update your deployed application
Open your Render dashboard and add the following environment variables to your existing service:

DATABASE_URL=YOUR_CONNECTION_STRING
SUPABASE_URL=YOUR_PROJECT_URL
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVER_KEY
Since both your local application and Render use the same hosted database, you do not need to migrate or seed it again on Render.

Commit and push your changes:

git add .
git commit -m "feat: implement database schemas, migrations and seed users"
git push

After Render redeploys, test the public /health endpoint.

Final execution sequence
For convenience, these are the commands you need to run after creating all the above files.

cd server

npm install pg dotenv bcryptjs @supabase/supabase-js

npm run db:migrate

npm run db:seed

npm run dev

Phase 2 completion checklist
Implementation progress
0/15


Create Supabase project

Configure DATABASE_URL

Create database.js

Create schema.sql

Create migrate.js

Successfully execute migration

Verify all four tables in Supabase

Create seed.js

Seed all four test users

Verify hashed passwords are stored

Implement /health endpoint

Create private PDF storage bucket

Configure Render environment variables

Verify deployed /health endpoint

Commit changes to GitHub
Estimated implementation effort: 45–75 minutes.

I have chosen raw SQL instead of an ORM, a one-time migration script, integer quantities and integer paise to keep the implementation manageable within your deadline. The code has not been executed against your actual database. Invalid or incomplete line items will need correction in the review form before saving them, while mathematical mismatches can be retained in drafts.

Once these steps are complete, we can proceed directly to Phase 3 — Authentication, implementing the login API, JWT generation, authentication middleware, role-based middleware and React login page.

I have completed the database creation and integration part along with all the tables that needed to be created, now i have to create and implement the authentication , login part, guide me through the process
Phase 3 — Authentication and Login
Now that your Supabase database, tables and Node.js database integration are complete, we can implement authentication without changing the existing database schema.

We will use our existing stack:

React: Login page, authentication context and protected routes.

Express.js: Login API, logout API and authentication middleware.

bcryptjs: Password verification.

JWT: User identity verification.

HTTP-only cookies: Secure storage of authentication tokens.

PostgreSQL: User credentials and roles.

This phase covers the login functionality of Core A (4 marks) and establishes the foundation for server-side role-based authorization (9 marks).

Target implementation effort: 1–2 hours.

1. Understand the authentication flow

After login, the browser automatically sends the authentication cookie with subsequent API requests. The backend verifies the JWT and retrieves the user's current roles from PostgreSQL.

APIs we will implement
Method

Endpoint

Purpose

POST

/api/auth/login

Verify credentials and log in

POST

/api/auth/logout

Clear authentication cookie

GET

/api/auth/me

Retrieve logged-in user

GET

/api/auth/test/creator

Temporarily test creator permissions

GET

/api/auth/test/approver

Temporarily test approver permissions

The last two endpoints are for development testing and can be removed after we implement the actual PO APIs.

2. Updated folder structure
Create the following new files in your existing project.

server/
├── database/
│   ├── schema.sql
│   ├── migrate.js
│   └── seed.js
├── src/
│   ├── config/
│   │   ├── database.js
│   │   └── supabase.js
│   ├── controllers/
│   │   └── auth.controller.js       NEW
│   ├── middleware/
│   │   ├── auth.middleware.js       NEW
│   │   └── csrf.middleware.js       NEW
│   ├── routes/
│   │   └── auth.routes.js          NEW
│   ├── utils/
│   │   └── token.js                NEW
│   └── app.js
├── .env
└── package.json

client/
├── src/
│   ├── api/
│   │   └── axios.js                NEW
│   ├── context/
│   │   └── AuthContext.jsx         NEW
│   ├── components/
│   │   └── ProtectedRoute.jsx      NEW
│   ├── pages/
│   │   ├── Login.jsx               NEW
│   │   └── Dashboard.jsx           NEW
│   ├── App.jsx
│   └── main.jsx
└── vite.config.js
We will implement the backend first, test it, and then connect the React frontend.

Part A — Backend authentication
Step 1: Install the required dependencies
From your project root, execute:

cd server

npm install bcryptjs jsonwebtoken cookie-parser
npm install express-rate-limit zod

If you have already installed these dependencies during project initialization, you can skip this step.

Package

Responsibility

bcryptjs

Hash and verify passwords

jsonwebtoken

Generate and verify JWTs

cookie-parser

Read authentication cookies

express-rate-limit

Limit repeated login attempts

zod

Validate login request inputs

Step 2: Configure environment variables
Generate a secure JWT secret using Node.js.

node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

This will generate a random 128-character hexadecimal string.

Add the following variables to your existing server/.env file:

JWT_SECRET=YOUR_GENERATED_SECRET
JWT_EXPIRES_IN=8h
APP_ORIGIN=http://localhost:5173
Do not remove your existing database or Supabase environment variables.

Also update .env.example:

JWT_SECRET=
JWT_EXPIRES_IN=
APP_ORIGIN=
Never share the actual JWT secret or commit it to GitHub.

Step 3: Verify that the four test users exist
Before implementing login, verify that you have successfully executed the previous seed script.

npm run db:seed

Alternatively, execute this query inside Supabase SQL Editor:

SELECT
    username,
    roles,
    LENGTH(password_hash) AS hash_length
FROM users;

Expected result:

Username

Roles

Hash length

creator1

{creator}

60

creator2

{creator}

60

approver1

{approver}

60

lead1

{creator,approver}

60

The passwords are already hashed by our seed script, so we don't need to hash them again during login.

We will use bcrypt.compare() to verify passwords.

Step 4: Create the JWT utility
Create the file:

server/src/utils/token.js


import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT_SECRET is missing");
}

export const COOKIE_NAME = "auth_token";

export function generateToken(userId) {
  return jwt.sign(
    {},
    JWT_SECRET,
    {
      subject: String(userId),
      expiresIn: process.env.JWT_EXPIRES_IN || "8h",
      algorithm: "HS256",
      issuer: "pep-po-manager"
    }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: "pep-po-manager"
  });
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
  };
}

Understanding this code
The JWT contains the user's UUID as its subject (sub), along with standard token information.

For example:

{
  "sub": "user-uuid",
  "iat": 1795800000,
  "exp": 1795828800,
  "iss": "pep-po-manager"
}

We deliberately do not store the user's roles in the token. Instead, we retrieve their current roles from PostgreSQL during authenticated requests.

This prevents outdated JWT roles from remaining valid if the user's permissions change in the database.

Why HTTP-only cookies?
Option

Purpose

httpOnly: true

Prevents JavaScript from reading the token

secure: true in production

Cookie travels only over HTTPS

sameSite: "lax"

Reduces cross-site request forgery risks

path: "/"

Makes the cookie available throughout the application

We will not use localStorage to store JWTs.

Step 5: Create the authentication controller
Create:

server/src/controllers/auth.controller.js


import bcrypt from "bcryptjs";
import { z } from "zod";

import pool from "../config/database.js";

import {
  generateToken,
  COOKIE_NAME,
  cookieOptions
} from "../utils/token.js";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(128)
});

// POST /api/auth/login
export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: "Username and password are required"
      });
    }

    const { username, password } = parsed.data;

    const result = await pool.query(
      `SELECT id, username, password_hash, roles
       FROM users
       WHERE username = $1`,
      [username.toLowerCase()]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        message: "Invalid username or password"
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid username or password"
      });
    }

    const token = generateToken(user.id);

    res.cookie(
      COOKIE_NAME,
      token,
      {
        ...cookieOptions(),
        maxAge: 8 * 60 * 60 * 1000
      }
    );

    return res.status(200).json({
      message: "Login successful",
      user: {
        id: user.id,
        username: user.username,
        roles: user.roles
      }
    });

  } catch (error) {
    next(error);
  }
}


// POST /api/auth/logout
export function logout(req, res) {
  res.clearCookie(
    COOKIE_NAME,
    cookieOptions()
  );

  return res.status(200).json({
    message: "Logout successful"
  });
}


// GET /api/auth/me
export function getCurrentUser(req, res) {
  return res.status(200).json({
    user: req.user
  });
}

How the login function works
Validate the username and password received from React.
Fetch the corresponding user from PostgreSQL using a parameterized query.
Compare the entered password with the bcrypt hash.
Generate a signed JWT if the credentials are correct.
Send the JWT through an HTTP-only cookie.
Return the user's ID, username and roles to React.
Notice that we never return password_hash in the API response.

Also, both an incorrect username and an incorrect password produce the same error message. This avoids explicitly revealing which usernames exist.

Step 6: Create authentication and authorization middleware
This is one of the most important files for your entire assignment. We will reuse it when implementing PO creation, viewing, editing and approvals.

Create:

server/src/middleware/auth.middleware.js


import pool from "../config/database.js";

import {
  verifyToken,
  COOKIE_NAME
} from "../utils/token.js";


// Verify that a user is logged in
export async function requireAuth(req, res, next) {

  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  let decoded;

  try {
    decoded = verifyToken(token);

  } catch {
    return res.status(401).json({
      message: "Invalid or expired session"
    });
  }

  try {
    const result = await pool.query(
      `SELECT id, username, roles
       FROM users
       WHERE id = $1`,
      [decoded.sub]
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists"
      });
    }

    req.user = user;

    next();

  } catch (error) {
    next(error);
  }
}


// Verify that a user has the required role
export function requireRole(...allowedRoles) {

  return function (req, res, next) {

    if (!req.user) {
      return res.status(401).json({
        message: "Authentication required"
      });
    }

    const hasPermission = allowedRoles.some(
      role => req.user.roles.includes(role)
    );

    if (!hasPermission) {
      return res.status(403).json({
        message: "You do not have permission"
      });
    }

    next();
  };
}

Authentication vs authorization
Authentication

Who is the user?

requireAuth

Verifies JWT and loads the user from the database.

Failure: HTTP 401

Authorization

What can the user do?

requireRole

Checks whether the user has the required role.

Failure: HTTP 403

How we will use these later
For example, creating a purchase order requires the Creator role:

router.post(
  "/upload",
  requireAuth,
  requireRole("creator"),
  uploadPO
);

Approving a purchase order requires the Approver role:

router.post(
  "/:id/approve",
  requireAuth,
  requireRole("approver"),
  approvePO
);

For endpoints that allow both roles:

requireRole("creator", "approver")

This automatically supports lead1, who has both roles.

However, preventing self-approval requires an additional ownership check in the PO controller. Role middleware alone is not sufficient.

Step 7: Add CSRF protection
Because our authentication uses cookies, the browser automatically sends credentials with requests. We should prevent unauthorized websites from initiating state-changing requests.

For this small, same-origin application, we can enforce an exact trusted-origin check.

Create:

server/src/middleware/csrf.middleware.js


export function verifyOrigin(req, res, next) {

  const safeMethods = ["GET", "HEAD", "OPTIONS"];

  if (safeMethods.includes(req.method)) {
    return next();
  }

  const expectedOrigin =
    process.env.APP_ORIGIN;

  if (!expectedOrigin) {
    return next(
      new Error("APP_ORIGIN is not configured")
    );
  }

  const requestOrigin = req.get("origin");

  if (requestOrigin !== expectedOrigin) {
    return res.status(403).json({
      message: "Untrusted request origin"
    });
  }

  next();
}

During development, the trusted origin is:

APP_ORIGIN=http://localhost:5173
In production, it will be your Render URL without a trailing slash.

This check will also apply to future purchase order submission, approval, rejection and upload requests.

Step 8: Create authentication routes
Create:

server/src/routes/auth.routes.js


import express from "express";
import rateLimit from "express-rate-limit";

import {
  login,
  logout,
  getCurrentUser
} from "../controllers/auth.controller.js";

import {
  requireAuth,
  requireRole
} from "../middleware/auth.middleware.js";

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    message: "Too many login attempts. Try again later."
  }
});


// Authentication routes

router.post(
  "/login",
  loginLimiter,
  login
);

router.post(
  "/logout",
  logout
);

router.get(
  "/me",
  requireAuth,
  getCurrentUser
);


// Temporary permission testing routes

router.get(
  "/test/creator",
  requireAuth,
  requireRole("creator"),
  (req, res) => {
    res.json({
      message: "Creator access granted",
      user: req.user
    });
  }
);

router.get(
  "/test/approver",
  requireAuth,
  requireRole("approver"),
  (req, res) => {
    res.json({
      message: "Approver access granted",
      user: req.user
    });
  }
);

export default router;

The rate limiter allows a maximum of 30 login attempts per IP address in 15 minutes. This provides basic protection against brute-force password attempts while allowing sufficient testing.

For this assignment, an in-memory rate limiter is adequate for a single server instance.

Step 9: Integrate authentication into Express
Open your existing:

server/src/app.js

Merge the authentication imports and routes into your existing server. The complete file should look approximately like this, assuming you have retained our earlier deployment setup.


import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import path from "node:path";
import { fileURLToPath } from "node:url";

import pool from "./config/database.js";
import authRoutes from "./routes/auth.routes.js";
import { verifyOrigin } from "./middleware/csrf.middleware.js";

dotenv.config();

const app = express();

const __dirname = path.dirname(
  fileURLToPath(import.meta.url)
);


// Behind Render's reverse proxy
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}


// Middleware
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());


// CSRF protection for API requests
app.use("/api", verifyOrigin);


// Authentication routes
app.use("/api/auth", authRoutes);


// Existing test endpoint
app.get("/api/ping", (req, res) => {
  res.json({
    success: true,
    message: "Express backend is connected"
  });
});


// Database health check
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "OK",
      database: "connected"
    });

  } catch (error) {
    console.error(
      new Date().toISOString(),
      error.message
    );

    res.status(503).json({
      status: "unavailable",
      database: "disconnected"
    });
  }
});


// Unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API endpoint not found"
  });
});


// React production build
if (process.env.NODE_ENV === "production") {

  const clientPath = path.resolve(
    __dirname,
    "../../client/dist"
  );

  app.use(express.static(clientPath));

  app.get("/{*splat}", (req, res) => {
    res.sendFile(
      path.join(clientPath, "index.html")
    );
  });
}


// Global error handler
app.use((error, req, res, next) => {

  console.error({
    timestamp: new Date().toISOString(),
    method: req.method,
    route: req.path,
    message: error.message
  });

  if (res.headersSent) {
    return next(error);
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid request body"
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request is too large"
    });
  }

  return res.status(500).json({
    message: "Something went wrong. Please try again."
  });
});


const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

Important: If you have additional routes or middleware in your existing app.js, retain them.

The order of middleware matters.

Express JSON parser
        ↓
Cookie parser
        ↓
Origin verification
        ↓
Authentication routes
        ↓
Other business API routes (later)
        ↓
API 404 handler
        ↓
React production fallback
        ↓
Global error handler
Part B — Test backend authentication
Before writing the React login page, make sure the backend works independently.

Step 10: Start your backend
cd server
npm run dev

Expected output:

Server running on port 5000
Use Postman to test the following APIs.

Test 1: Login successfully
Method: POST

URL:

http://localhost:5000/api/auth/login
Under Headers, add:

Key

Value

Content-Type

application/json

Origin

http://localhost:5173

Under Body → raw → JSON:

{
  "username": "creator1",
  "password": "YOUR_SEEDED_PASSWORD"
}

Expected response — HTTP 200:

{
  "message": "Login successful",
  "user": {
    "id": "actual-user-uuid",
    "username": "creator1",
    "roles": ["creator"]
  }
}

Under the response cookies in Postman, you should see:

auth_token
Postman should automatically retain this cookie for subsequent requests to localhost.

Test 2: Incorrect password
Send the same request with an incorrect password.

Expected response — HTTP 401:

{
  "message": "Invalid username or password"
}

An unsuccessful login does not automatically clear a previously issued session cookie, so clear cookies between independent authentication tests where necessary.

Test 3: Get logged-in user
Method: GET

http://localhost:5000/api/auth/me
Expected response:

{
  "user": {
    "id": "actual-user-uuid",
    "username": "creator1",
    "roles": ["creator"]
  }
}

Test 4: Creator authorization
Method: GET

http://localhost:5000/api/auth/test/creator
Expected response — HTTP 200:

{
  "message": "Creator access granted",
  "user": {
    "id": "actual-user-uuid",
    "username": "creator1",
    "roles": ["creator"]
  }
}

Test 5: Approver authorization
While logged in as creator1, send:

GET http://localhost:5000/api/auth/test/approver
Expected response — HTTP 403:

{
  "message": "You do not have permission"
}

Test 6: Logout
POST http://localhost:5000/api/auth/logout
Include the same Origin header.

Expected response:

{
  "message": "Logout successful"
}

Now call /api/auth/me again. It should return HTTP 401.

Expected results for all four users
User

Login

Creator endpoint

Approver endpoint

creator1

200

200

403

creator2

200

200

403

approver1

200

403

200

lead1

200

200

200

Not logged in

—

401

401

Do not proceed to the frontend until these tests work.

Part C — React frontend authentication
Step 11: Install frontend dependencies
From your project root:

cd client

npm install axios react-router-dom bootstrap

We will use React Context to manage the currently authenticated user across the application.

There is no need to introduce Redux.

Step 12: Configure Axios
Create:

client/src/api/axios.js


import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,

  headers: {
    "Content-Type": "application/json"
  }
});

export default api;

Why use /api instead of a complete URL?
During development:

React localhost:5173
        ↓
Vite proxy
        ↓
Express localhost:5000
During production:

Render URL
    ├── React frontend
    └── Express backend /api
The same API configuration works in both environments.

Make sure your existing vite.config.js still contains:

server: {
  port: 5173,
  proxy: {
    "/api": {
      target: "http://localhost:5000",
      changeOrigin: true
    },
    "/health": {
      target: "http://localhost:5000",
      changeOrigin: true
    }
  }
}

If Vite starts on another port, update APP_ORIGIN accordingly, or use strictPort: true to prevent automatic port changes.

Step 13: Create Authentication Context
Create:

client/src/context/AuthContext.jsx


import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import api from "../api/axios";

const AuthContext = createContext(null);


export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(null);


  // Restore login after page refresh
  useEffect(() => {

    async function checkSession() {
      try {
        const response = await api.get("/auth/me");

        setUser(response.data.user);

      } catch (error) {
        setUser(null);

        if (error.response?.status !== 401) {
          setSessionError(
            "Unable to verify session. Please refresh."
          );
        }

      } finally {
        setLoading(false);
      }
    }

    checkSession();

  }, []);


  // Login function
  async function login(username, password) {

    const response = await api.post(
      "/auth/login",
      { username, password }
    );

    setUser(response.data.user);
    setSessionError(null);

    return response.data.user;
  }


  // Logout function
  async function logout() {

    await api.post("/auth/logout");

    setUser(null);
  }


  // Check user role
  function hasRole(role) {
    return user?.roles?.includes(role) ?? false;
  }


  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        login,
        logout,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}


export function useAuth() {
  return useContext(AuthContext);
}

Why do we need AuthContext?
Without Context, every React component would need to maintain its own authentication state.

With Context, any component can access the currently logged-in user.

const { user, logout, hasRole } = useAuth();

For example:

{hasRole("creator") && (
  <button>Upload PO</button>
)}

Or:

{hasRole("approver") && (
  <button>Approve PO</button>
)}

These conditions improve the frontend experience. The actual authorization will still happen in Express.

The /auth/me endpoint also ensures that refreshing the browser does not automatically log the user out.

Step 14: Create protected routes
Create:

client/src/components/ProtectedRoute.jsx


import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
  children,
  roles = []
}) {

  const {
    user,
    loading,
    sessionError
  } = useAuth();


  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" />
        <p className="mt-3">
          Verifying session...
        </p>
      </div>
    );
  }


  if (sessionError) {
    return (
      <div className="alert alert-danger m-4">
        {sessionError}
      </div>
    );
  }


  if (!user) {
    return <Navigate to="/login" replace />;
  }


  if (
    roles.length > 0 &&
    !roles.some(role => user.roles.includes(role))
  ) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          You do not have permission to access
          this page.
        </div>
      </div>
    );
  }


  return children;
}

ProtectedRoute will redirect unauthenticated users to the login page.

It also supports role-specific pages.

<ProtectedRoute roles={["approver"]}>
  <ApprovalDashboard />
</ProtectedRoute>

Again, this is a frontend safeguard, not a replacement for backend authorization.

Step 15: Create the login page
Create:

client/src/pages/Login.jsx


import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function Login() {

  const { user, login, loading } = useAuth();

  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);


  if (loading) {
    return (
      <div className="text-center py-5">
        Loading...
      </div>
    );
  }


  if (user) {
    return <Navigate to="/dashboard" replace />;
  }


  async function handleSubmit(event) {

    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      await login(username, password);

      navigate("/dashboard", { replace: true });

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to login. Please try again."
      );

    } finally {
      setSubmitting(false);
    }
  }


  return (
    <div
      className="min-vh-100 d-flex
                 align-items-center
                 justify-content-center bg-light"
    >

      <div
        className="card shadow-sm border-0 p-4"
        style={{
          width: "100%",
          maxWidth: "420px"
        }}
      >

        <div className="text-center mb-4">
          <h2 className="fw-bold">
            PEP Brands
          </h2>

          <p className="text-muted mb-1">
            Purchase Order Management
          </p>

          <small className="text-secondary">
            mCaffeine | HYPHEN
          </small>
        </div>


        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}


        <form onSubmit={handleSubmit}>

          <div className="mb-3">
            <label
              htmlFor="username"
              className="form-label"
            >
              Username
            </label>

            <input
              id="username"
              type="text"
              className="form-control"
              placeholder="Enter username"
              autoComplete="username"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value)
              }
              required
            />
          </div>


          <div className="mb-4">
            <label
              htmlFor="password"
              className="form-label"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              className="form-control"
              placeholder="Enter password"
              autoComplete="current-password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
            />
          </div>


          <button
            type="submit"
            className="btn btn-dark w-100"
            disabled={submitting}
          >
            {submitting
              ? "Signing in..."
              : "Sign in"}
          </button>

        </form>

        <p
          className="text-center
                     text-secondary small mt-4 mb-0"
        >
          Authorized personnel only
        </p>

      </div>

    </div>
  );
}

Expected login interface

localhost:5173/login
PEP Brands
Purchase Order Management

mCaffeine | HYPHEN
Username

creator1

Password

••••••••
Sign in

Authorized personnel only
Expected interface preview, not a screenshot of the running application.
We can improve branding and styling later. For now, prioritize functionality.

Step 16: Create a temporary role-based dashboard
We have not implemented the actual purchase order APIs yet. Therefore, create a temporary dashboard to verify authentication and role-based rendering.

Create:

client/src/pages/Dashboard.jsx


import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function Dashboard() {

  const { user, logout, hasRole } = useAuth();

  const navigate = useNavigate();

  const [error, setError] = useState("");


  async function handleLogout() {

    setError("");

    try {
      await logout();

      navigate("/login", { replace: true });

    } catch {
      setError("Logout failed. Please try again.");
    }
  }


  return (
    <div className="min-vh-100 bg-light">

      <nav className="navbar navbar-dark bg-dark px-4">

        <span className="navbar-brand">
          PEP Brands
        </span>

        <div className="d-flex align-items-center gap-3">

          <span className="text-white">
            {user.username}
          </span>

          <button
            className="btn btn-outline-light btn-sm"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>

      </nav>


      <div className="container py-4">

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <h2>Welcome, {user.username}</h2>

        <div className="mb-4">

          {user.roles.map(role => (
            <span
              key={role}
              className="badge bg-secondary me-2"
            >
              {role.toUpperCase()}
            </span>
          ))}

        </div>


        <div className="row g-3">

          {hasRole("creator") && (

            <div className="col-md-6">

              <div className="card shadow-sm p-4">

                <h4>My Purchase Orders</h4>

                <p className="text-muted">
                  Create, edit and submit your POs.
                </p>

                <button
                  className="btn btn-dark"
                  disabled
                >
                  Upload PO — Coming next
                </button>

              </div>

            </div>
          )}


          {hasRole("approver") && (

            <div className="col-md-6">

              <div className="card shadow-sm p-4">

                <h4>Approval Queue</h4>

                <p className="text-muted">
                  Review submitted purchase orders.
                </p>

                <button
                  className="btn btn-dark"
                  disabled
                >
                  Review POs — Coming next
                </button>

              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}

Expected dashboard according to each user
Select a user below to understand how the interface should change.

Logged-in user
creator1
creator2
approver1
lead1
PEP Brands

creator1

Welcome, creator1
CREATOR
My Purchase Orders

Create, edit and submit your POs.
Upload PO

Interactive illustration of role-based rendering.
lead1 should see both sections because their roles array contains both Creator and Approver.

Step 17: Configure React routing
Replace your existing:

client/src/App.jsx


import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

import "bootstrap/dist/css/bootstrap.min.css";


function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <Routes>

          <Route
            path="/"
            element={
              <Navigate to="/dashboard" replace />
            }
          />

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              <Navigate to="/" replace />
            }
          />

        </Routes>

      </AuthProvider>

    </BrowserRouter>
  );
}

export default App;

Check that client/src/main.jsx renders the App component and does not contain another BrowserRouter.

You can also remove the default Vite CSS imports if they interfere with the Bootstrap layout.

Part D — Integration testing
Step 18: Run the entire application
Open two terminals from your project root.

Terminal 1 — Backend

npm run dev:server

Terminal 2 — Frontend

npm run dev:client

Visit:

http://localhost:5173

You should automatically be redirected to /login.

Enter the credentials you configured in the database seed script.

Step 19: Verify the authentication cookie
After successfully logging in, open Chrome Developer Tools.

Navigate to:

F12 → Application → Storage → Cookies → localhost:5173

You should see the following cookie:

Property

Expected value

Name

auth_token

Value

Signed JWT

HttpOnly

Checked

Secure

Disabled locally, enabled in production

SameSite

Lax

Path

/

Expiration

Approximately eight hours

Then refresh the page.

You should remain logged in because AuthContext calls /api/auth/me to restore the session.

You can also inspect the Network tab to verify the authentication requests and response codes.

Step 20: Test the authentication functionality
Authentication tests
0/22

Login


creator1 can log in

creator2 can log in

approver1 can log in

lead1 can log in

Incorrect credentials return 401

Empty credentials are rejected
Session management


JWT is stored in an HTTP-only cookie

Refreshing the dashboard preserves login

Logout clears the authentication cookie

Invalid or expired JWT returns 401

Opening dashboard without login redirects to login
Role-based authorization


Creator can access creator endpoint

Creator cannot access approver endpoint

Approver cannot access creator endpoint

lead1 can access both endpoints

Unauthorized direct API request returns 401

Untrusted request origin returns 403
React frontend


Creator dashboard shows My Purchase Orders

Approver dashboard shows Approval Queue

lead1 dashboard shows both sections

Login errors are displayed clearly

Logout redirects to login page
Part E — Deploy authentication on Render
Step 21: Update Render environment variables
Go to your existing Render service and open its Environment settings.

Add these variables:

Environment variable

Value

JWT_SECRET

Your generated secret

JWT_EXPIRES_IN

8h

APP_ORIGIN

Your actual Render HTTPS URL

NODE_ENV

production

Keep your existing database and storage configuration unchanged.

For example:

APP_ORIGIN=https://pep-po-manager.onrender.com
Replace the example URL with your real deployment URL.

Do not include a trailing slash.

In production, the cookie will automatically use secure: true, since Render provides HTTPS.

Step 22: Push the changes to GitHub
From your project root:

git status

git add .

git commit -m "feat: implement JWT authentication and role-based login"

git push

Render should automatically rebuild your React application and redeploy the backend.

Verify authentication again using your deployed URL in an incognito browser.

Common errors and their solutions
Error

Probable cause

Solution

JWT_SECRET is missing

Missing environment variable

Add secret to server/.env

Invalid username or password

Wrong credentials or missing seeded user

Verify users table and seed passwords

Untrusted request origin

Incorrect APP_ORIGIN

Match the frontend URL exactly

Login succeeds but redirects back to login

Cookie not stored or sent

Check cookie settings and Vite proxy

/api/auth/login returns 404

Routes not registered correctly

Check app.use("/api/auth", authRoutes)

req.cookies is undefined

Cookie parser missing

Add app.use(cookieParser()) before routes

Blank React page

Incorrect imports or nested routers

Check file paths and BrowserRouter

Login fails only on Render

Missing production environment variables

Verify JWT secret and origin settings

HTTP 429

Login rate limit exceeded

Wait for the rate-limit window to reset

Self-signed certificate error

Database TLS configuration

Retain your working Supabase certificate configuration

Current project progress
Phase 1
Basic deployment

Completed

Phase 2
Database and schema

Completed

Phase 3
Authentication and login

In progress

Phase 4
PO management and approval workflow

Next

Phase 5
PDF storage and infrastructure

Upcoming

Phase 6
PDF header extraction — L1

Upcoming

Phase 7
Line-item extraction — L2

Upcoming

Phase 8
Testing and final submission

Upcoming

Engineering decisions and limitations
We have chosen eight-hour JWT sessions, HTTP-only cookies, database-backed role verification, username-based login and same-origin frontend/backend deployment to minimize complexity.

Logout clears the browser's authentication cookie, but it does not revoke a previously copied JWT before expiry. Server-side token revocation and refresh tokens are unnecessary for this assignment's MVP.

The code has not been executed against your actual repository. I have assumed that your previous table names, database configuration, folder structure and npm scripts remain unchanged.

Next phase — Purchase Order Management (Core A)
Once authentication is working, we will implement:

Functionality

Endpoint

Create draft PO

POST /api/pos

List own POs

GET /api/pos

View PO details

GET /api/pos/:id

Edit draft or rejected PO

PATCH /api/pos/:id

Submit or resubmit PO

POST /api/pos/:id/submit

Approve PO

POST /api/pos/:id/approve

Reject PO

POST /api/pos/:id/reject

Retrieve action history

Included in PO details

This will involve database transactions, ownership verification, self-approval prevention, status transitions and append-only history.

Complete Steps 1–10 first and verify all backend authentication tests before implementing the React frontend. This will make debugging considerably easier by isolating backend errors from frontend errors.

I have already implemented everything till now successfully and now want to move to the next phase of development so guide me through
Phase 4 — Purchase Order Management and Approval Workflow (Core A)
Now that your deployment, database integration, authentication, login and role-based middleware are working, we can start implementing the main business functionality of the application.

This is the most important phase because it solves the actual business problem of mCaffeine and HYPHEN.

We will continue using React + Node.js + Express + Supabase PostgreSQL, without introducing any additional frameworks.

1. Objectives of this phase
Functionality

Priority

Create a draft purchase order manually

Compulsory foundation

View purchase orders based on user permissions

Compulsory

Edit draft and rejected POs

Compulsory

Submit a PO for approval

Compulsory

Approve or reject a PO

Compulsory

Prevent self-approval

Compulsory

Record every action in history

Compulsory

Prevent duplicate PO numbers

Compulsory

Validate quantities, prices and totals

Required for Part 1

Integrate React with the PO APIs

Compulsory

Target implementation effort: 3–5 hours.

We will initially allow manual PO creation with an attached PDF. In the next phase, we will add automatic PDF extraction that populates the same form and uses the same backend business logic.

This avoids developing two separate purchase order creation systems.

2. Purchase order lifecycle

Remember the following rules throughout development:

Status

Editable by owner?

Available action

DRAFT

Yes

Submit

SUBMITTED

No

Approve or reject by another approver

REJECTED

Yes

Correct and resubmit

APPROVED

No

View only

A dual-role user (lead1) can create and approve POs, but can never approve or reject a PO they created themselves.

3. Development sequence
We will implement this phase in the following order:

Validation service — Required fields, money and mathematical checks.

Storage service — Attach the original PDF to manually created POs.

PO service — Database operations and transaction management.

PO controller — Ownership and workflow enforcement.

PO routes — Protected REST endpoints.

Backend testing — Test all permissions and state transitions.

React frontend — PO creation, dashboards, details and approval interface.

Part A — Backend implementation
Step 1: Update the folder structure
You already have the authentication files. Add the following files to your existing backend:

server/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   └── supabase.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   └── po.controller.js         NEW
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── csrf.middleware.js
│   │   └── upload.middleware.js     NEW
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── po.routes.js             NEW
│   ├── services/
│   │   ├── validation.service.js    NEW
│   │   ├── storage.service.js       NEW
│   │   └── po.service.js            NEW
│   ├── utils/
│   │   ├── token.js
│   │   └── AppError.js              NEW
│   └── app.js
└── database/
    ├── schema.sql
    ├── migrate.js
    └── seed.js
Install the following dependencies if they are not already installed:

cd server
npm install multer zod @supabase/supabase-js

We do not need to recreate the database tables or run the migration again.

Step 2: Define a consistent error class
Create server/src/utils/AppError.js.


export default class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);

    this.statusCode = statusCode;
    this.details = details;
  }
}

This allows our services to throw meaningful errors instead of repeatedly writing Express responses.

For example:

throw new AppError("You cannot approve your own PO", 403);

Our global error handler will convert this into an HTTP response.

Step 3: Create the validation service
Create server/src/services/validation.service.js.

The purpose of this service is to validate purchase orders independently of whether their data comes from manual entry or PDF extraction.

There are two levels of validation:

Validation stage

Behaviour

Save draft

Permit missing header fields and mathematical mismatches

Submit PO

Enforce required fields and mathematical checks

This distinction is important because users need to be able to save and correct an incorrect purchase order.

Complete validation service

import { z } from "zod";
import AppError from "../utils/AppError.js";


// Convert rupees into integer paise
export function parseMoney(value) {
  const cleaned = String(value ?? "")
    .replace(/₹|INR|Rs\.?/gi, "")
    .replace(/,/g, "")
    .trim();

  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new AppError("Invalid monetary value", 400);
  }

  const [whole, fraction = ""] = cleaned.split(".");

  const paise =
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, "0"));

  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new AppError("Monetary value too large", 400);
  }

  return Number(paise);
}


// Input schema for individual line items
const lineItemSchema = z.object({
  sku: z.string().trim().min(1),
  description: z.string().trim().min(1),

  quantity: z.number()
    .int()
    .positive()
    .max(2147483647),

  unit_price_paise: z.number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER),

  line_total_paise: z.number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER)
});


// Input schema for purchase order
const orderSchema = z.object({
  po_number: z.string().trim().min(1)
    .max(100).nullable(),

  po_date: z.iso.date().nullable(),

  vendor_name: z.string().trim()
    .min(1).max(250).nullable(),

  document_total_paise: z.number()
    .int()
    .nonnegative()
    .max(Number.MAX_SAFE_INTEGER)
    .nullable(),

  line_items: z.array(lineItemSchema).max(200)
});


// Validate data structure before saving
export function parseDraft(data) {
  const result = orderSchema.safeParse(data);

  if (!result.success) {
    throw new AppError(
      "Invalid purchase order data",
      400,
      result.error.issues
    );
  }

  return {
    ...result.data,

    po_number: result.data.po_number
      ?.toUpperCase() ?? null
  };
}


// Validate purchase order business rules
export function validatePO(order, lineItems) {
  const errors = [];
  const warnings = [];

  const requiredFields = [
    "po_number",
    "po_date",
    "vendor_name",
    "document_total_paise"
  ];

  for (const field of requiredFields) {
    if (
      order[field] === null ||
      order[field] === undefined ||
      String(order[field]).trim() === ""
    ) {
      errors.push({
        field,
        message: `${field} is required`
      });
    }
  }

  let calculatedTotal = 0n;

  if (lineItems.length === 0) {
    warnings.push("Line items not checked");
  }

  lineItems.forEach((item, index) => {
    const quantity = BigInt(item.quantity);
    const unitPrice = BigInt(item.unit_price_paise);
    const printedTotal = BigInt(item.line_total_paise);

    if (quantity <= 0n || unitPrice <= 0n) {
      errors.push({
        field: `line_items.${index}`,
        message: "Quantity and unit price must be positive"
      });
    }

    const expectedTotal = quantity * unitPrice;
    const difference = expectedTotal - printedTotal;

    if (difference > 100n || difference < -100n) {
      errors.push({
        field: `line_items.${index}.line_total_paise`,
        message: `Line ${index + 1}: quantity × price does not match line total`
      });
    }

    calculatedTotal += printedTotal;
  });


  if (
    lineItems.length > 0 &&
    order.document_total_paise != null
  ) {
    const difference =
      calculatedTotal -
      BigInt(order.document_total_paise);

    if (difference > 100n || difference < -100n) {
      errors.push({
        field: "document_total_paise",
        message: "Document total does not match sum of line totals"
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,

    calculated_total_paise:
      lineItems.length > 0
        ? calculatedTotal.toString()
        : null
  };
}

This implementation assumes Zod 4. If you installed Zod 3, replace z.iso.date() with z.string().date() on a compatible Zod 3 release.

Why use BigInt?
PostgreSQL BIGINT values are normally returned as strings by the pg driver. Using JavaScript BigInt ensures that the mathematical calculations remain exact.

The assignment permits a tolerance of ₹1, which is 100 paise.

We should not compare financial values using floating-point arithmetic.

Example validation results
PO mathematical validation
MC-001	₹60,000
MC-014	₹28,500
HY-203	₹36,000
Calculated total

₹1,24,500

Document total (₹)
142500
Difference
₹18,000
 Submission blocked

This uses the mismatch example from your assignment. The same validation service will be reused when we implement automatic PDF extraction.

Step 4: Configure PDF upload middleware
Our existing orders schema requires a pdf_path. Therefore, instead of modifying the database, we will implement basic file storage now.

Create server/src/middleware/upload.middleware.js.


import multer from "multer";
import AppError from "../utils/AppError.js";

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 1
  },

  fileFilter(req, file, callback) {
    if (file.mimetype !== "application/pdf") {
      return callback(
        new AppError("Only PDF files are allowed", 400)
      );
    }

    callback(null, true);
  }
});

export default upload;

Multer will temporarily store the uploaded PDF in memory. We will then transfer it to Supabase Storage.

We do not permanently store anything on Render's filesystem.

Step 5: Create the storage service
Create server/src/services/storage.service.js.


import supabase from "../config/supabase.js";
import AppError from "../utils/AppError.js";

const BUCKET = "purchase-orders";


// Upload original PDF
export async function uploadPDF(orderId, file) {
  if (!file) {
    throw new AppError("PDF attachment is required", 400);
  }

  const signature = file.buffer
    .subarray(0, 5)
    .toString();

  if (signature !== "%PDF-") {
    throw new AppError("Invalid PDF file", 400);
  }

  const filePath = `${orderId}/original.pdf`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file.buffer, {
      contentType: "application/pdf",
      upsert: false
    });

  if (error) {
    console.error(
      new Date().toISOString(),
      "Storage upload failed:",
      error.message
    );

    throw new AppError("Unable to store PDF", 500);
  }

  return filePath;
}


// Generate temporary PDF access URL
export async function getPDFUrl(filePath) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 300);

  if (error) {
    console.error(
      new Date().toISOString(),
      error.message
    );

    throw new AppError("Unable to open PDF", 500);
  }

  return data.signedUrl;
}


// Remove orphaned uploads when order creation fails
export async function removePDF(filePath) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([filePath]);

  if (error) {
    console.error(
      new Date().toISOString(),
      "PDF cleanup failed:",
      error.message
    );
  }
}

Make sure the purchase-orders bucket created earlier is private.

When generating a signed URL, we will first verify that the requesting user has permission to view that purchase order.

The URL will remain valid for five minutes.

This also completes a significant portion of Core B's file storage requirement.

Step 6: Create the purchase order service
This will be the main business logic file of your application.

Create:

server/src/services/po.service.js

We will divide this file into three sections.

6.1 Database helpers and permission checks
Paste the following at the beginning of the file.


import { randomUUID } from "node:crypto";

import pool from "../config/database.js";
import AppError from "../utils/AppError.js";

import {
  parseDraft,
  validatePO
} from "./validation.service.js";

import {
  uploadPDF,
  removePDF,
  getPDFUrl
} from "./storage.service.js";


// Execute multiple queries in one transaction
async function transaction(callback) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await callback(client);

    await client.query("COMMIT");

    return result;

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }
}


// Validate UUID
function validateId(id) {
  const pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!pattern.test(id)) {
    throw new AppError("Purchase order not found", 404);
  }
}


// Fetch a PO, optionally locking its database row
async function findOrder(db, id, lock = false) {
  validateId(id);

  const result = await db.query(
    `SELECT *,
            TO_CHAR(po_date, 'YYYY-MM-DD') AS po_date
     FROM orders
     WHERE id = $1
     ${lock ? "FOR UPDATE" : ""}`,
    [id]
  );

  if (!result.rows[0]) {
    throw new AppError("Purchase order not found", 404);
  }

  return result.rows[0];
}


// Verify read permission
function canView(order, user) {
  const isOwner =
    order.created_by === user.id;

  const isCreator =
    user.roles.includes("creator");

  const isApprover =
    user.roles.includes("approver");

  return (
    (isCreator && isOwner) ||
    (isApprover && order.status === "SUBMITTED")
  );
}


// Verify ownership
function requireOwner(order, user) {
  if (order.created_by !== user.id) {
    throw new AppError("Purchase order not found", 404);
  }
}


// Retrieve all line items
async function getLineItems(db, orderId) {
  const result = await db.query(
    `SELECT *
     FROM line_items
     WHERE order_id = $1
     ORDER BY position`,
    [orderId]
  );

  return result.rows;
}


// Insert line items
async function insertLineItems(db, orderId, items) {
  for (const [index, item] of items.entries()) {
    await db.query(
      `INSERT INTO line_items (
        order_id,
        sku,
        description,
        quantity,
        unit_price_paise,
        line_total_paise,
        position
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [
        orderId,
        item.sku,
        item.description,
        item.quantity,
        item.unit_price_paise,
        item.line_total_paise,
        index + 1
      ]
    );
  }
}

Why do we need FOR UPDATE?
Consider two users or browser tabs trying to approve the same PO simultaneously.

Without a database lock, both requests could read the status as SUBMITTED before either updates it.

Without locking

Request A reads SUBMITTED

Request B reads SUBMITTED

Request A approves

Request B approves

Two approvals may succeed.

With row locking

Request A locks PO

Request B waits

Request A approves and commits

Request B reads APPROVED

Second approval is rejected.

This is a useful engineering decision to explain during your FDE interview.

6.2 Implement creation, listing, viewing and editing
Append the following code to the same po.service.js file.


// Create a new purchase order draft
export async function createOrder(user, input, file) {
  const data = parseDraft(input);

  const orderId = randomUUID();

  const pdfPath = await uploadPDF(orderId, file);

  try {
    return await transaction(async db => {

      const result = await db.query(
        `INSERT INTO orders (
          id,
          po_number,
          po_date,
          vendor_name,
          document_total_paise,
          created_by,
          pdf_path,
          extraction_method
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,'manual')
        RETURNING *`,
        [
          orderId,
          data.po_number,
          data.po_date,
          data.vendor_name,
          data.document_total_paise,
          user.id,
          pdfPath
        ]
      );

      await insertLineItems(
        db,
        orderId,
        data.line_items
      );

      return {
        order: result.rows[0],
        validation: validatePO(data, data.line_items)
      };
    });

  } catch (error) {
    await removePDF(pdfPath);
    throw error;
  }
}


// List purchase orders based on role
export async function listOrders(user, view) {

  if (view === "approvals") {

    if (!user.roles.includes("approver")) {
      throw new AppError("Access denied", 403);
    }

    const result = await pool.query(
      `SELECT o.*,
              TO_CHAR(o.po_date, 'YYYY-MM-DD') AS po_date,
              u.username AS creator_name
       FROM orders o
       JOIN users u ON o.created_by = u.id
       WHERE o.status = 'SUBMITTED'
       ORDER BY o.created_at DESC`
    );

    return result.rows;
  }

  if (view !== "mine") {
    throw new AppError("Invalid order view", 400);
  }

  if (!user.roles.includes("creator")) {
    throw new AppError("Access denied", 403);
  }

  const result = await pool.query(
    `SELECT *,
            TO_CHAR(po_date, 'YYYY-MM-DD') AS po_date
     FROM orders
     WHERE created_by = $1
     ORDER BY created_at DESC`,
    [user.id]
  );

  return result.rows;
}


// Retrieve order details and audit history
export async function getOrderDetails(user, id) {
  return transaction(async db => {

    const order = await findOrder(db, id, true);

    if (!canView(order, user)) {
      throw new AppError("Purchase order not found", 404);
    }

    const items = await getLineItems(db, id);

    const history = await db.query(
      `SELECT h.*, u.username AS actor_name
       FROM history h
       JOIN users u ON h.actor_id = u.id
       WHERE h.order_id = $1
       ORDER BY h.created_at ASC, h.id ASC`,
      [id]
    );

    return {
      order,
      line_items: items,
      history: history.rows,
      validation: validatePO(order, items)
    };
  });
}


// Update an existing draft or rejected order
export async function updateOrder(user, id, input) {
  const data = parseDraft(input);

  return transaction(async db => {

    const order = await findOrder(db, id, true);

    requireOwner(order, user);

    if (!["DRAFT", "REJECTED"].includes(order.status)) {
      throw new AppError(
        "This purchase order is locked",
        409
      );
    }

    if (
      order.status === "REJECTED" &&
      [
        data.po_number,
        data.po_date,
        data.vendor_name,
        data.document_total_paise
      ].some(value => value === null)
    ) {
      throw new AppError(
        "Rejected orders must retain their required header fields",
        400
      );
    }

    await db.query(
      `UPDATE orders
       SET po_number = $1,
           po_date = $2,
           vendor_name = $3,
           document_total_paise = $4
       WHERE id = $5`,
      [
        data.po_number,
        data.po_date,
        data.vendor_name,
        data.document_total_paise,
        id
      ]
    );

    // Replace editable line items
    await db.query(
      "DELETE FROM line_items WHERE order_id = $1",
      [id]
    );

    await insertLineItems(db, id, data.line_items);

    return {
      message: "Purchase order updated",
      validation: validatePO(data, data.line_items)
    };
  });
}


// Retrieve the original PDF
export async function openPDF(user, id) {
  const order = await findOrder(pool, id);

  if (!canView(order, user)) {
    throw new AppError("Purchase order not found", 404);
  }

  return getPDFUrl(order.pdf_path);
}

Important implementation decisions
We support two explicit dashboard views:

Endpoint

User access

/api/pos?view=mine

Creators see their own POs

/api/pos?view=approvals

Approvers see submitted POs

This makes the dual-role user's interface easy to implement. lead1 can access both views.

For editing line items, we delete the previous line items and insert the updated list within one transaction. This is simpler than individually tracking added, edited and removed rows.

It is safe for this MVP because line items are not independently referenced by any other table, and orders become locked when submitted.

For the edit API, we send the complete updated set of editable fields rather than implementing partial field updates.

6.3 Implement submission, approval, rejection and action history
This section completes the main Core A requirements.

Append the following code to po.service.js.


// Record a status transition
async function recordHistory(
  db,
  orderId,
  actorId,
  action,
  previousStatus,
  newStatus,
  remark = null
) {
  await db.query(
    `INSERT INTO history (
      order_id,
      actor_id,
      action,
      previous_status,
      new_status,
      remark
    )
    VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      orderId,
      actorId,
      action,
      previousStatus,
      newStatus,
      remark
    ]
  );
}


// Submit or resubmit an order
export async function submitOrder(user, id) {

  return transaction(async db => {

    const order = await findOrder(db, id, true);

    requireOwner(order, user);

    if (!["DRAFT", "REJECTED"].includes(order.status)) {
      throw new AppError(
        "This order cannot be submitted",
        409
      );
    }

    const items = await getLineItems(db, id);

    // Always validate persisted data on the server
    const validation = validatePO(order, items);

    if (!validation.valid) {
      throw new AppError(
        "Please correct validation errors before submitting",
        400,
        validation.errors
      );
    }

    const action =
      order.status === "REJECTED"
        ? "RESUBMIT"
        : "SUBMIT";

    await db.query(
      `UPDATE orders
       SET status = 'SUBMITTED'
       WHERE id = $1`,
      [id]
    );

    await recordHistory(
      db,
      id,
      user.id,
      action,
      order.status,
      "SUBMITTED"
    );

    return {
      message: "Purchase order submitted successfully",
      status: "SUBMITTED",
      warnings: validation.warnings
    };
  });
}


// Approve or reject a purchase order
export async function decideOrder(
  user,
  id,
  decision,
  reason = null
) {

  if (!user.roles.includes("approver")) {
    throw new AppError("Access denied", 403);
  }

  if (!["APPROVE", "REJECT"].includes(decision)) {
    throw new AppError("Invalid decision", 400);
  }

  if (
    decision === "REJECT" &&
    (
      typeof reason !== "string" ||
      reason.trim().length === 0 ||
      reason.length > 1000
    )
  ) {
    throw new AppError(
      "A rejection reason is required (maximum 1000 characters)",
      400
    );
  }

  return transaction(async db => {

    const order = await findOrder(db, id, true);

    // Nobody can decide their own purchase order
    if (order.created_by === user.id) {
      throw new AppError(
        "You cannot approve or reject your own PO",
        403
      );
    }

    if (order.status !== "SUBMITTED") {
      throw new AppError(
        "Only submitted purchase orders can be approved or rejected",
        409
      );
    }

    const newStatus =
      decision === "APPROVE"
        ? "APPROVED"
        : "REJECTED";

    await db.query(
      `UPDATE orders
       SET status = $1
       WHERE id = $2`,
      [newStatus, id]
    );

    await recordHistory(
      db,
      id,
      user.id,
      decision,
      "SUBMITTED",
      newStatus,
      decision === "REJECT" ? reason.trim() : null
    );

    return {
      message: `Purchase order ${newStatus.toLowerCase()}`,
      status: newStatus
    };
  });
}

Why use the same transaction for status and history?
Suppose Finance approves a purchase order, but the history insertion fails due to a database error.

Without a transaction:

Order status updated → APPROVED
History insertion fails
Result → Approved PO without audit record
With a transaction:

BEGIN
    Update order status
    Insert action history
COMMIT
If either operation fails, both are rolled back.

This guarantees that every successful approval has a corresponding audit record.

Step 7: Create the PO controller
Create server/src/controllers/po.controller.js.

The controller is responsible for receiving HTTP requests, calling the corresponding business service and returning the response.


import * as poService from "../services/po.service.js";
import AppError from "../utils/AppError.js";


// Create a draft
export async function create(req, res, next) {
  try {
    let data;

    try {
      data = JSON.parse(req.body.data);
    } catch {
      throw new AppError("Invalid order data", 400);
    }

    const result = await poService.createOrder(
      req.user,
      data,
      req.file
    );

    res.status(201).json(result);

  } catch (error) {
    next(error);
  }
}


// List purchase orders
export async function list(req, res, next) {
  try {
    const defaultView =
      req.user.roles.includes("creator")
        ? "mine"
        : "approvals";

    const orders = await poService.listOrders(
      req.user,
      req.query.view ?? defaultView
    );

    res.json({ orders });

  } catch (error) {
    next(error);
  }
}


// Get purchase order details
export async function details(req, res, next) {
  try {
    const result = await poService.getOrderDetails(
      req.user,
      req.params.id
    );

    res.json(result);

  } catch (error) {
    next(error);
  }
}


// Edit purchase order
export async function update(req, res, next) {
  try {
    const result = await poService.updateOrder(
      req.user,
      req.params.id,
      req.body
    );

    res.json(result);

  } catch (error) {
    next(error);
  }
}


// Submit or resubmit purchase order
export async function submit(req, res, next) {
  try {
    const result = await poService.submitOrder(
      req.user,
      req.params.id
    );

    res.json(result);

  } catch (error) {
    next(error);
  }
}


// Approve purchase order
export async function approve(req, res, next) {
  try {
    const result = await poService.decideOrder(
      req.user,
      req.params.id,
      "APPROVE"
    );

    res.json(result);

  } catch (error) {
    next(error);
  }
}


// Reject purchase order
export async function reject(req, res, next) {
  try {
    const result = await poService.decideOrder(
      req.user,
      req.params.id,
      "REJECT",
      req.body?.reason
    );

    res.json(result);

  } catch (error) {
    next(error);
  }
}


// Open original PDF
export async function pdf(req, res, next) {
  try {
    const url = await poService.openPDF(
      req.user,
      req.params.id
    );

    res.redirect(url);

  } catch (error) {
    next(error);
  }
}

Notice how small the controller functions are. They do not contain SQL queries or complex business rules.

This separation makes the project easier to understand:

Routes      → Which endpoint is being called?
Middleware  → Is the user allowed to call it?
Controller  → Handle the HTTP request and response.
Service     → Execute business rules and database queries.
Step 8: Create protected PO routes
Create server/src/routes/po.routes.js.


import express from "express";

import {
  requireAuth,
  requireRole
} from "../middleware/auth.middleware.js";

import upload from "../middleware/upload.middleware.js";

import * as controller
  from "../controllers/po.controller.js";

const router = express.Router();


// Every PO route requires authentication
router.use(requireAuth);


// List purchase orders
router.get(
  "/",
  requireRole("creator", "approver"),
  controller.list
);


// Create manual draft with PDF attachment
router.post(
  "/",
  requireRole("creator"),
  upload.single("pdf"),
  controller.create
);


// View details
router.get(
  "/:id",
  requireRole("creator", "approver"),
  controller.details
);


// Edit draft or rejected PO
router.patch(
  "/:id",
  requireRole("creator"),
  controller.update
);


// Submit or resubmit
router.post(
  "/:id/submit",
  requireRole("creator"),
  controller.submit
);


// Approve
router.post(
  "/:id/approve",
  requireRole("approver"),
  controller.approve
);


// Reject
router.post(
  "/:id/reject",
  requireRole("approver"),
  controller.reject
);


// View original PDF
router.get(
  "/:id/pdf",
  requireRole("creator", "approver"),
  controller.pdf
);


export default router;

Final API architecture
Method

Endpoint

Role

GET

/api/pos?view=mine

Creator

GET

/api/pos?view=approvals

Approver

POST

/api/pos

Creator

GET

/api/pos/:id

Authorized user

PATCH

/api/pos/:id

Creator and owner

POST

/api/pos/:id/submit

Creator and owner

POST

/api/pos/:id/approve

Non-owner approver

POST

/api/pos/:id/reject

Non-owner approver

GET

/api/pos/:id/pdf

Authorized user

Do not create a generic API such as PATCH /api/pos/:id/status. Dedicated status-transition endpoints make it easier to enforce permissions and prevent unauthorized state changes.

Step 9: Integrate routes and error handling into Express
Open server/src/app.js.

Add the following import:

import poRoutes from "./routes/po.routes.js";

Register the PO routes after your existing authentication routes:

app.use("/api/auth", authRoutes);

app.use("/api/pos", poRoutes);

Make sure these lines appear before your API 404 handler and React wildcard fallback.

Update the global error handler
Replace your existing global error handler with the following:


app.use((error, req, res, next) => {

  if (res.headersSent) {
    return next(error);
  }

  console.error({
    timestamp: new Date().toISOString(),
    method: req.method,
    route: req.path,
    userId: req.user?.id,
    message: error.message
  });


  // Duplicate purchase order number
  if (
    error.code === "23505" &&
    error.constraint === "orders_po_number_key"
  ) {
    return res.status(409).json({
      message: "A PO with this number already exists"
    });
  }


  // Multer file size error
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      message: "PDF must not exceed 5 MB"
    });
  }


  if (
    error.name === "MulterError" ||
    error.type === "entity.parse.failed"
  ) {
    return res.status(400).json({
      message: "Invalid request data"
    });
  }


  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request is too large"
    });
  }


  // Known application error
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      message: error.message,
      details: error.details ?? undefined
    });
  }


  // Unexpected server error
  return res.status(500).json({
    message: "Something went wrong. Please try again."
  });
});

PostgreSQL error code 23505 means that a unique constraint has been violated.

Since our po_number column has a unique constraint, the database itself prevents duplicate POs, even if multiple users upload the same PO simultaneously.

If you used a custom name for the unique constraint, update orders_po_number_key to match your schema.

Part B — Test the entire backend using Postman
Do not start building the React PO management interface until the backend workflow works.

Start the server:

npm run dev

For every POST or PATCH request, remember to provide the following header because of our existing CSRF middleware:

Origin: http://localhost:5173
Postman should retain your authentication cookie after login.

Test 1: Login as creator1
POST http://localhost:5000/api/auth/login
JSON body:

{
  "username": "creator1",
  "password": "YOUR_SEEDED_PASSWORD"
}

Expected status: 200 OK.

Test 2: Create a purchase order
POST http://localhost:5000/api/pos
Select Body → form-data in Postman.

Configure two fields:

Key

Type

Value

pdf

File

Select sample_1_digital.pdf

data

Text

JSON shown below

Use this sample JSON for data:

{
  "po_number": "PO-2026-001",
  "po_date": "2026-11-15",
  "vendor_name": "ABC Industries",
  "document_total_paise": 25420000,
  "line_items": [
    {
      "sku": "MC-001",
      "description": "Body Wash 200ml",
      "quantity": 500,
      "unit_price_paise": 12000,
      "line_total_paise": 6000000
    },
    {
      "sku": "MC-014",
      "description": "Coffee Face Scrub 100g",
      "quantity": 300,
      "unit_price_paise": 9500,
      "line_total_paise": 2850000
    },
    {
      "sku": "HY-203",
      "description": "Sunscreen SPF50 50ml",
      "quantity": 200,
      "unit_price_paise": 18000,
      "line_total_paise": 3600000
    },
    {
      "sku": "MC-027",
      "description": "Coffee Body Scrub with Arabica Extract and Walnut Shell 250g",
      "quantity": 150,
      "unit_price_paise": 21000,
      "line_total_paise": 3150000
    },
    {
      "sku": "HY-118",
      "description": "Vitamin C Face Serum 30ml",
      "quantity": 400,
      "unit_price_paise": 24550,
      "line_total_paise": 9820000
    }
  ]
}

Do not manually set Content-Type: application/json for this request. Postman must automatically generate a multipart/form-data request.

Expected status: 201 Created.

The response will contain a generated order UUID and a successful validation result.

{
  "order": {
    "id": "GENERATED_UUID",
    "po_number": "PO-2026-001",
    "status": "DRAFT"
  },
  "validation": {
    "valid": true,
    "errors": [],
    "warnings": [],
    "calculated_total_paise": "25420000"
  }
}

Copy the generated UUID. You will use it in all subsequent tests.

Also check Supabase. You should now have one entry in orders, five entries in line_items and the original PDF in your private storage bucket.

Test 3: Retrieve the order
GET http://localhost:5000/api/pos/ORDER_UUID
You should receive the order, all five line items, an empty history array and validation results.

Test 4: Submit the order
POST http://localhost:5000/api/pos/ORDER_UUID/submit
Expected response:

{
  "message": "Purchase order submitted successfully",
  "status": "SUBMITTED",
  "warnings": []
}

Check the history table. A new SUBMIT entry should be present.

Test 5: Try approving as creator1
POST http://localhost:5000/api/pos/ORDER_UUID/approve
Expected status: 403 Forbidden.

This proves that the server rejects unauthorized approval requests.

Test 6: Login as approver1
Authenticate using the approver1 credentials.

Then send:

GET http://localhost:5000/api/pos?view=approvals
The submitted PO should be present.

Test 7: Reject the order
POST http://localhost:5000/api/pos/ORDER_UUID/reject
JSON body:

{
  "reason": "Please verify the unit price with the supplier."
}

Expected status: 200 OK.

The order should become REJECTED, and a REJECT history entry should be generated.

Test 8: Resubmit as creator1
Log back in as creator1.

Use the PATCH endpoint to save the corrected order, sending all editable fields in JSON format.

PATCH http://localhost:5000/api/pos/ORDER_UUID
Then submit again:

POST http://localhost:5000/api/pos/ORDER_UUID/submit
The order should return to SUBMITTED, with a RESUBMIT entry in the history table.

Test 9: Final approval
Log in as approver1 and send:

POST http://localhost:5000/api/pos/ORDER_UUID/approve
Expected response:

{
  "message": "Purchase order approved",
  "status": "APPROVED"
}

A second approval attempt should return HTTP 409.

Test 10: Verify the action history
Log back in as the Creator and retrieve the order details.

The history should look like:

PO-2026-001
APPROVED
SUBMIT

creator1

DRAFT → SUBMITTED
REJECT

approver1

SUBMITTED → REJECTED
Please verify the unit price with the supplier.

RESUBMIT

creator1

REJECTED → SUBMITTED
APPROVE

approver1

SUBMITTED → APPROVED
These four actions represent the complete approval workflow required by the assignment.

Additional security tests
Test

Expected response

Access PO API without login

401

creator2 opens creator1's PO

404

creator2 edits creator1's PO

404

creator1 accesses approval queue

403

approver1 attempts to create PO

403

approver1 attempts to edit PO

403

lead1 approves their own submitted PO

403

lead1 rejects their own submitted PO

403

Approver rejects without reason

400

Creator edits submitted PO

409

Creator edits approved PO

409

Duplicate PO number

409

PO total mismatch during submission

400

PDF larger than 5 MB

413

These tests are particularly important because the evaluators may bypass your React frontend and directly test your REST endpoints.

Part C — React purchase order management interface
Now that we have implemented the backend, we can replace our temporary dashboard with the actual business application.

Step 10: Create the frontend folder structure
client/src/
├── api/
│   ├── axios.js
│   └── po.js                    NEW
├── components/
│   ├── ProtectedRoute.jsx
│   ├── POForm.jsx               NEW
│   ├── POTable.jsx              NEW
│   └── ActionHistory.jsx        NEW
├── context/
│   └── AuthContext.jsx
├── pages/
│   ├── Login.jsx
│   ├── Dashboard.jsx            UPDATE
│   ├── CreatePO.jsx             NEW
│   └── PODetails.jsx            NEW
├── utils/
│   └── money.js                 NEW
├── App.jsx                      UPDATE
└── main.jsx
We will reuse the same PO form for creating and editing purchase orders.

Later, when implementing PDF extraction, we will also reuse this form to display the extracted data.

Step 11: Understand frontend navigation

React route

Purpose

/login

Existing login screen

/dashboard

Role-based purchase order dashboard

/pos/new

Create a manual purchase order

/pos/:id

View, edit and perform PO actions

Only four main pages are required at this point.

Step 12: Create the frontend API service
Create client/src/api/po.js.


import api from "./axios";

export const poApi = {

  list: (view) =>
    api.get("/pos", {
      params: { view }
    }),

  details: (id) =>
    api.get(`/pos/${id}`),

  create: (data, file) => {
    const formData = new FormData();

    formData.append("pdf", file);

    formData.append(
      "data",
      JSON.stringify(data)
    );

    return api.post("/pos", formData);
  },

  update: (id, data) =>
    api.patch(`/pos/${id}`, data),

  submit: (id) =>
    api.post(`/pos/${id}/submit`),

  approve: (id) =>
    api.post(`/pos/${id}/approve`),

  reject: (id, reason) =>
    api.post(`/pos/${id}/reject`, { reason })
};

Update your existing Axios configuration
Because we now send both JSON and multipart form data, remove the globally forced Content-Type: application/json header from client/src/api/axios.js.

Use:

import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true
});

export default api;

Axios and the browser will automatically set the appropriate content type for each request, including multipart boundaries for file uploads.

Step 13: Create money conversion utilities
Create client/src/utils/money.js.


export function formatMoney(paise) {
  if (paise == null) return "—";

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
  }).format(Number(paise) / 100);
}


export function toRupees(paise) {
  if (paise == null) return "";

  return (Number(paise) / 100).toFixed(2);
}


export function toPaise(value) {
  const text = String(value ?? "").trim();

  if (text === "") return null;

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    throw new Error("Enter a valid amount with up to two decimals");
  }

  const [whole, fraction = ""] = text.split(".");

  const result =
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, "0"));

  if (result > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("Amount is too large");
  }

  return Number(result);
}

The user enters amounts in rupees, but the backend receives and stores integer paise.

Step 14: Create the reusable PO form
Create client/src/components/POForm.jsx.


import { useState } from "react";
import {
  toPaise,
  toRupees,
  formatMoney
} from "../utils/money";

const emptyItem = {
  sku: "",
  description: "",
  quantity: "",
  unit_price: "",
  line_total: ""
};

export default function POForm({
  initial = {},
  onSave,
  requirePDF = false
}) {

  const [form, setForm] = useState({
    po_number: initial.po_number ?? "",
    po_date: initial.po_date?.slice(0, 10) ?? "",
    vendor_name: initial.vendor_name ?? "",
    document_total: toRupees(
      initial.document_total_paise
    )
  });

  const [items, setItems] = useState(
    (initial.line_items ?? []).map(item => ({
      sku: item.sku,
      description: item.description,
      quantity: item.quantity,
      unit_price: toRupees(item.unit_price_paise),
      line_total: toRupees(item.line_total_paise)
    }))
  );

  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);


  function changeField(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }


  function changeItem(index, field, value) {
    setItems(previous =>
      previous.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  }


  const calculatedTotal = items.reduce(
    (sum, item) => sum + Number(item.line_total || 0),
    0
  );


  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSaving(true);

    try {

      if (requirePDF && !file) {
        throw new Error("Please attach the original PDF");
      }

      const data = {
        po_number: form.po_number.trim() || null,
        po_date: form.po_date || null,
        vendor_name: form.vendor_name.trim() || null,

        document_total_paise: toPaise(
          form.document_total
        ),

        line_items: items.map(item => ({
          sku: item.sku.trim(),
          description: item.description.trim(),
          quantity: Number(item.quantity),

          unit_price_paise: toPaise(
            item.unit_price
          ),

          line_total_paise: toPaise(
            item.line_total
          )
        }))
      };

      await onSave(data, file);

    } catch (error) {
      setError(
        error.response?.data?.message ||
        error.message ||
        "Unable to save purchase order"
      );

    } finally {
      setSaving(false);
    }
  }


  return (
    <form onSubmit={handleSubmit}>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="card p-3 mb-3">

        <h5>Purchase order information</h5>

        <div className="row g-3">

          {[
            ["po_number", "PO number", "text"],
            ["po_date", "PO date", "date"],
            ["vendor_name", "Vendor name", "text"],
            ["document_total", "Document total (₹)", "text"]
          ].map(([name, label, type]) => (

            <div className="col-md-6" key={name}>

              <label className="form-label">
                {label}
              </label>

              <input
                className="form-control"
                name={name}
                type={type}
                value={form[name]}
                onChange={changeField}
              />

            </div>
          ))}

          {requirePDF && (
            <div className="col-12">

              <label className="form-label">
                Original PDF (maximum 5 MB)
              </label>

              <input
                type="file"
                accept="application/pdf"
                className="form-control"
                onChange={e =>
                  setFile(e.target.files[0] ?? null)
                }
                required
              />

            </div>
          )}

        </div>
      </div>


      <div className="card p-3 mb-3">

        <h5>Line items</h5>

        <div className="table-responsive">

          <table className="table align-middle">

            <thead>
              <tr>
                <th>SKU</th>
                <th>Description</th>
                <th>Quantity</th>
                <th>Unit price (₹)</th>
                <th>Amount (₹)</th>
                <th></th>
              </tr>
            </thead>

            <tbody>

              {items.map((item, index) => (

                <tr key={index}>

                  {Object.keys(emptyItem).map(field => (

                    <td key={field}>

                      <input
                        className="form-control"
                        type={
                          field === "quantity"
                            ? "number"
                            : "text"
                        }
                        min={
                          field === "quantity"
                            ? 1
                            : undefined
                        }
                        value={item[field]}
                        onChange={e =>
                          changeItem(
                            index,
                            field,
                            e.target.value
                          )
                        }
                        required
                      />

                    </td>

                  ))}

                  <td>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() =>
                        setItems(previous =>
                          previous.filter(
                            (_, i) => i !== index
                          )
                        )
                      }
                    >
                      Remove
                    </button>
                  </td>

                </tr>
              ))}

            </tbody>
          </table>

        </div>

        <button
          type="button"
          className="btn btn-outline-secondary align-self-start"
          onClick={() =>
            setItems(previous => [
              ...previous,
              { ...emptyItem }
            ])
          }
        >
          + Add line item
        </button>

      </div>


      <div className="card p-3 mb-3">

        <strong>
          Sum of line totals: {
            items.length
              ? formatMoney(calculatedTotal * 100)
              : "Not checked"
          }
        </strong>

        {items.length > 0 &&
          form.document_total !== "" &&
          Math.abs(
            calculatedTotal -
            Number(form.document_total)
          ) > 1 && (

            <div className="text-danger mt-2">
              Document total does not match line totals.
              Correct before submission.
            </div>
        )}

      </div>


      <button
        type="submit"
        className="btn btn-dark"
        disabled={saving}
      >
        {saving ? "Saving..." : "Save purchase order"}
      </button>

    </form>
  );
}

The frontend calculation is only an immediate preview. The backend's integer-paise validation is authoritative.

Expected form interface
Create purchase order
Purchase order information
PO number
PO-2026-001
PO date
15-11-2026
Vendor
ABC Industries
Document total
₹2,54,200
Original PDF

sample_1_digital.pdf
Line items

SKU
Qty
Price
Total
MC-001

500	₹120	₹60,000
MC-014

300	₹95	₹28,500
HY-203

200	₹180	₹36,000
MC-027

150	₹210	₹31,500
HY-118

400	₹245.50	₹98,200
+ Add line item

₹2,54,200

 Totals match

Save purchase order

Illustrative UI wireframe.
Step 15: Create the manual PO creation page
Create client/src/pages/CreatePO.jsx.


import { Link, useNavigate } from "react-router-dom";

import POForm from "../components/POForm";
import { poApi } from "../api/po";

export default function CreatePO() {

  const navigate = useNavigate();

  async function handleSave(data, file) {

    const response = await poApi.create(data, file);

    navigate(
      `/pos/${response.data.order.id}`
    );
  }

  return (
    <div className="container py-4">

      <Link to="/dashboard">
        Back to dashboard
      </Link>

      <h2 className="my-3">
        Create purchase order
      </h2>

      <POForm
        requirePDF={true}
        onSave={handleSave}
      />

    </div>
  );
}

After successfully creating a PO, the user is redirected to its details page.

Step 16: Create the purchase order table
Create client/src/components/POTable.jsx.


import { Link } from "react-router-dom";
import { formatMoney } from "../utils/money";

const colors = {
  DRAFT: "secondary",
  SUBMITTED: "primary",
  APPROVED: "success",
  REJECTED: "danger"
};

export default function POTable({ orders }) {

  if (orders.length === 0) {
    return (
      <div className="alert alert-light border">
        No purchase orders found.
      </div>
    );
  }

  return (
    <div className="table-responsive">

      <table className="table table-hover align-middle">

        <thead className="table-light">
          <tr>
            <th>PO number</th>
            <th>Vendor</th>
            <th>Date</th>
            <th>Total</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>

          {orders.map(order => (

            <tr key={order.id}>

              <td>
                {order.po_number || "Incomplete draft"}
              </td>

              <td>{order.vendor_name || "—"}</td>

              <td>
                {order.po_date
                  ?.slice(0, 10)
                  .split("-")
                  .reverse()
                  .join("-") || "—"}
              </td>

              <td>
                {formatMoney(order.document_total_paise)}
              </td>

              <td>
                <span
                  className={`badge bg-${colors[order.status]}`}
                >
                  {order.status}
                </span>
              </td>

              <td>
                <Link
                  to={`/pos/${order.id}`}
                  className="btn btn-outline-dark btn-sm"
                >
                  View
                </Link>
              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>
  );
}

Step 17: Replace the temporary dashboard
Update client/src/pages/Dashboard.jsx.


import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { poApi } from "../api/po";
import POTable from "../components/POTable";

export default function Dashboard() {

  const { user, hasRole, logout } = useAuth();

  const navigate = useNavigate();

  const [view, setView] = useState(
    hasRole("creator") ? "mine" : "approvals"
  );

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  useEffect(() => {

    let active = true;

    async function loadOrders() {

      setLoading(true);
      setError("");

      try {
        const response = await poApi.list(view);

        if (active) {
          setOrders(response.data.orders);
        }

      } catch (error) {
        if (active) {
          setError(
            error.response?.data?.message ||
            "Unable to load purchase orders"
          );
        }

      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();

    return () => {
      active = false;
    };

  }, [view]);


  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });

    } catch {
      setError("Logout failed. Please try again.");
    }
  }


  return (
    <div className="min-vh-100 bg-light">

      <nav className="navbar navbar-dark bg-dark px-4">

        <span className="navbar-brand">
          PEP Brands
        </span>

        <div className="d-flex gap-3 align-items-center">

          <span className="text-white">
            {user.username}
          </span>

          <button
            className="btn btn-outline-light btn-sm"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>
      </nav>


      <div className="container py-4">

        <div className="d-flex justify-content-between mb-4">

          <h2>Purchase orders</h2>

          {hasRole("creator") && (
            <Link
              to="/pos/new"
              className="btn btn-dark"
            >
              + Create PO
            </Link>
          )}

        </div>


        <div className="btn-group mb-4">

          {hasRole("creator") && (
            <button
              className={
                view === "mine"
                  ? "btn btn-dark"
                  : "btn btn-outline-dark"
              }
              onClick={() => setView("mine")}
            >
              My purchase orders
            </button>
          )}

          {hasRole("approver") && (
            <button
              className={
                view === "approvals"
                  ? "btn btn-dark"
                  : "btn btn-outline-dark"
              }
              onClick={() => setView("approvals")}
            >
              Approval queue
            </button>
          )}

        </div>


        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {loading
          ? <p>Loading purchase orders...</p>
          : !error && <POTable orders={orders} />
        }

      </div>
    </div>
  );
}

Expected dashboard
PEP Brands

lead1

Purchase orders
+ Create PO

My purchase orders
Approval queue
PO number / Vendor
Total
Status
PO-2026-005

ABC Industries
₹24,500

DRAFT
PO-2026-006

XYZ Cosmetics
₹80,000

APPROVED
PO-2026-007

Prime Packaging
₹32,000

REJECTED
Illustrative dashboard for a user with both roles.
Step 18: Create the action history component
Create client/src/components/ActionHistory.jsx.


export default function ActionHistory({ history }) {

  return (
    <div className="card p-3 mt-4">

      <h5>Action history</h5>

      {history.length === 0 && (
        <p className="text-muted">
          No actions recorded yet.
        </p>
      )}

      <div className="list-group list-group-flush">

        {history.map(entry => (

          <div
            className="list-group-item px-0"
            key={entry.id}
          >

            <strong>{entry.action}</strong>

            <span className="text-muted ms-2">
              by {entry.actor_name}
            </span>

            <div className="small text-secondary">
              {new Date(entry.created_at)
                .toLocaleString("en-IN")}
            </div>

            <div className="small">
              {entry.previous_status}
              {" → "}
              {entry.new_status}
            </div>

            {entry.remark && (
              <p className="mt-2 mb-0">
                Reason: {entry.remark}
              </p>
            )}

          </div>

        ))}

      </div>
    </div>
  );
}

There are deliberately no edit or delete buttons for history entries.

Step 19: Create the PO details page
This is the central frontend page because it allows authorized users to review, edit, submit, approve or reject a purchase order.

Create client/src/pages/PODetails.jsx.


import { useEffect, useState } from "react";
import {
  Link,
  useParams,
  useNavigate
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { poApi } from "../api/po";

import POForm from "../components/POForm";
import ActionHistory from "../components/ActionHistory";
import { formatMoney } from "../utils/money";


export default function PODetails() {

  const { id } = useParams();
  const navigate = useNavigate();

  const { user, hasRole } = useAuth();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);


  async function loadOrder() {
    const response = await poApi.details(id);
    setData(response.data);
  }


  useEffect(() => {

    setData(null);
    setError("");
    setEditing(false);

    loadOrder().catch(error => {
      setError(
        error.response?.data?.message ||
        "Unable to load purchase order"
      );
    });

  }, [id]);


  async function performAction(action) {

    setBusy(true);
    setError("");

    try {

      if (action === "submit") {
        await poApi.submit(id);
        await loadOrder();
      }

      if (action === "approve") {
        await poApi.approve(id);
        navigate("/dashboard");
      }

      if (action === "reject") {
        await poApi.reject(id, reason);
        navigate("/dashboard");
      }

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Action failed. Please try again."
      );

    } finally {
      setBusy(false);
    }
  }


  async function handleSave(updatedData) {

    await poApi.update(id, updatedData);

    await loadOrder();

    setEditing(false);
  }


  if (!data) {
    return (
      <div className="container py-4">

        <Link to="/dashboard">
          Back to dashboard
        </Link>

        <p className="mt-3">
          {error || "Loading purchase order..."}
        </p>

      </div>
    );
  }


  const { order, line_items, history, validation } = data;

  const isOwner =
    order.created_by === user.id;

  const canEdit =
    isOwner &&
    hasRole("creator") &&
    ["DRAFT", "REJECTED"].includes(order.status);

  const canDecide =
    hasRole("approver") &&
    !isOwner &&
    order.status === "SUBMITTED";


  return (
    <div className="container py-4">

      <Link to="/dashboard">
        Back to dashboard
      </Link>

      <div className="d-flex justify-content-between my-3">

        <h2>{order.po_number || "Incomplete draft"}</h2>

        <span className="badge bg-secondary align-self-center">
          {order.status}
        </span>

      </div>


      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}


      <a
        href={`/api/pos/${id}/pdf`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-outline-dark mb-3"
      >
        View original PDF
      </a>


      {editing ? (

        <>
          <POForm
            initial={{ ...order, line_items }}
            onSave={handleSave}
          />

          <button
            className="btn btn-outline-secondary mt-3"
            onClick={() => setEditing(false)}
          >
            Cancel editing
          </button>
        </>

      ) : (

        <>

          <div className="card p-3 mb-3">

            <p>
              <strong>Vendor:</strong> {order.vendor_name}
            </p>

            <p>
              <strong>Date:</strong> {
                order.po_date?.slice(0, 10)
                  .split("-").reverse().join("-")
              }
            </p>

            <p>
              <strong>Document total:</strong> {
                formatMoney(order.document_total_paise)
              }
            </p>

            <p className="mb-0">
              <strong>Extraction method:</strong> {
                order.extraction_method
              }
            </p>

          </div>


          <div className="card p-3 mb-3">

            <h5>Line items</h5>

            <div className="table-responsive">

              <table className="table">

                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Description</th>
                    <th>Quantity</th>
                    <th>Unit price</th>
                    <th>Line total</th>
                  </tr>
                </thead>

                <tbody>

                  {line_items.map(item => (
                    <tr key={item.id}>
                      <td>{item.sku}</td>
                      <td>{item.description}</td>
                      <td>{item.quantity}</td>
                      <td>{formatMoney(item.unit_price_paise)}</td>
                      <td>{formatMoney(item.line_total_paise)}</td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>

          </div>


          <div className={`alert ${
            validation.valid
              ? validation.warnings.length
                ? "alert-warning"
                : "alert-success"
              : "alert-danger"
          }`}>

            {validation.valid
              ? "Available validation checks passed"
              : "Validation failed"}

            {validation.errors.map((entry, index) => (
              <div key={index}>{entry.message}</div>
            ))}

            {validation.warnings.map((warning, index) => (
              <div key={index}>{warning}</div>
            ))}

          </div>


          <div className="d-flex gap-2 flex-wrap">

            {canEdit && (
              <>
                <button
                  className="btn btn-outline-dark"
                  onClick={() => setEditing(true)}
                  disabled={busy}
                >
                  Edit PO
                </button>

                <button
                  className="btn btn-dark"
                  disabled={busy || !validation.valid}
                  onClick={() =>
                    performAction("submit")
                  }
                >
                  {order.status === "REJECTED"
                    ? "Resubmit"
                    : "Submit for approval"}
                </button>
              </>
            )}


            {canDecide && (
              <>
                <button
                  className="btn btn-success"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Approve this PO?")) {
                      performAction("approve");
                    }
                  }}
                >
                  Approve
                </button>

                <button
                  className="btn btn-outline-danger"
                  disabled={busy}
                  onClick={() => setRejecting(true)}
                >
                  Reject
                </button>
              </>
            )}

          </div>


          {hasRole("approver") &&
            isOwner &&
            order.status === "SUBMITTED" && (
              <p className="text-muted mt-3">
                You cannot approve or reject your own PO.
              </p>
          )}


          {rejecting && canDecide && (

            <div className="card p-3 mt-3">

              <label className="form-label">
                Rejection reason
              </label>

              <textarea
                className="form-control mb-3"
                value={reason}
                maxLength={1000}
                onChange={e => setReason(e.target.value)}
              />

              <button
                className="btn btn-danger"
                disabled={busy || !reason.trim()}
                onClick={() =>
                  performAction("reject")
                }
              >
                Confirm rejection
              </button>

              <button
                className="btn btn-link"
                disabled={busy}
                onClick={() => setRejecting(false)}
              >
                Cancel
              </button>

            </div>
          )}

        </>
      )}


      <ActionHistory history={history} />

    </div>
  );
}

The Approver is redirected to the dashboard after making a decision because the PO is no longer SUBMITTED and therefore no longer belongs to their approval queue.

The Creator can still view the PO, its final status and its full history.

UI behaviour for different users and states
Permission simulator
User role
Creator
Approver
Lead
Current PO status
DRAFT

This PO was created by the current user
PO-2026-001
DRAFT
ABC Industries
₹2,54,200
View original PDF

Edit PO

Submit

This simulator illustrates frontend permissions. The backend independently enforces the same restrictions.
Step 20: Update React routing
Open client/src/App.jsx.

Add the following imports:

import CreatePO from "./pages/CreatePO";
import PODetails from "./pages/PODetails";

Inside your existing Routes component, add:

<Route
  path="/pos/new"
  element={
    <ProtectedRoute roles={["creator"]}>
      <CreatePO />
    </ProtectedRoute>
  }
/>

<Route
  path="/pos/:id"
  element={
    <ProtectedRoute roles={["creator", "approver"]}>
      <PODetails />
    </ProtectedRoute>
  }
/>

Keep your existing login, dashboard and fallback routes.

Part D — Final testing and deployment
Step 21: Test the complete application
Start your frontend and backend from separate terminals.

npm run dev:server

npm run dev:client

Open http://localhost:5173.

Perform the following workflow entirely from the React interface:

Login as creator1.

Create a purchase order with a PDF attachment and line items.

Save it as a draft.

Submit it for approval.

Logout and login as approver1.

Open the approval queue and reject the PO with a reason.

Login as creator1, correct the PO and resubmit.

Login as approver1 and approve it.

Login as creator1 and verify the complete action history.

Login as lead1, create and submit another PO, and verify that self-approval is impossible.

Step 22: Core A and storage completion checklist
Phase 4 testing progress
0/142500

Purchase order management


Create draft with attached PDF

List own purchase orders

View purchase order details

Edit draft and rejected orders

Store line items correctly

Block duplicate PO numbers
Approval workflow


Submit valid draft

Reject with mandatory reason

Edit and resubmit rejected PO

Approve submitted PO

Prevent repeated approval

Lock submitted and approved POs
Security


Unauthenticated requests return 401

Creators cannot access other creators' orders

Creators cannot approve POs

Approvers cannot edit PO contents

lead1 cannot approve or reject own PO

Unauthorized PDF access is refused
History and infrastructure


Every transition creates a history entry

History entries contain actor and timestamp

Status and history update atomically

Original PDF is stored in private bucket

Authorized PDF link opens successfully

Health endpoint still works

Changes deployed successfully on Render
Step 23: Commit and deploy
Verify that the Supabase environment variables are configured in Render:

SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
Retain your existing JWT, SSL certificate and origin configuration.

Commit your changes:

git add .
git commit -m "feat: implement purchase order management and approval workflow"
git push

After deployment, repeat the main approval workflow using your public Render URL.

24. Recommended schedule for the remaining assignment
Considering your deadline is today, 28 November 2026, at 10 PM IST, you have approximately 11 hours and 20 minutes remaining as of 10:38 AM.

Time allocation

Task

1.5 hours

PO backend implementation

1 hour

Backend testing

1.5 hours

React PO interfaces

30 minutes

Integration and deployment

1.5 hours

PDF extraction Level 1

1.5 hours

PDF extraction Level 2

1 hour

Full application testing

1 hour

README and AI transcript

Remaining time

Bug fixes and submission buffer

These are planning estimates, not guaranteed implementation durations.

25. Current project progress
Phase 1
Basic deployment

Completed

Phase 2
Database and relationships

Completed

Phase 3
Authentication and login

Completed

Phase 4
PO management and approval workflow

In progress

Phase 5
Storage and infrastructure

Partially covered above

Phase 6
PDF extraction — Level 1

Next

Phase 7
Line-item extraction — Level 2

Upcoming

Phase 8
Testing and submission

Upcoming

Engineering decisions and limitations
I have moved basic PDF storage into Phase 4 instead of leaving it for Phase 5 because your existing database requires a PDF path. This avoids unnecessary schema changes.

I have also used row-level database locks, complete-form updates, dedicated status-transition endpoints and a reusable validation service to keep the implementation reliable but explainable.

The current implementation uses manual data entry, allows only integer quantities, and restricts Approvers to viewing currently submitted POs. Incomplete or structurally invalid line items must be corrected before they can be saved, although mathematical mismatches can remain in drafts.

The code has not been executed against your actual repository. Verify compatibility with your installed dependencies and existing schema before deploying.

Next phase — Automatic PDF extraction
Once this phase is completed, implementing Part 1 becomes considerably easier because all the difficult business logic already exists.

We will only need to add:

PDF upload
    ↓
Extract text using pdf-parse
    ↓
Detect readable or garbled text
    ↓
Extract PO header and line items
    ↓
Create draft purchase order
    ↓
Populate existing PO review form
    ↓
Reuse existing validation and approval workflow
Your immediate priority should be Steps 1–9, followed by all the Postman tests. Once the backend workflow is confirmed, implement the React interface. Do not spend unnecessary time polishing the frontend until Core A is fully functional.

in terminal i am getting this message  - new row violates row-level security policy
The error new row violates row-level security policy confirms that Supabase Storage is denying permission to upload the PDF.

Your PDF, Multer configuration and database connection are not the cause of this particular error. The issue is with Supabase Storage authorization.

Most likely, you are using the anon or publishable API key instead of the service_role or secret key in your backend.

Since we have implemented custom JWT authentication rather than Supabase Auth, Supabase does not automatically recognize your logged-in Creator as an authenticated Supabase user.

Step 1 — Obtain the correct Supabase API key
Open your Supabase Dashboard.

Navigate to Project Settings → API Keys.

You may see the following types of keys:

API key

Use for our storage service?

Publishable key (sb_publishable_...)

No

Secret key (sb_secret_...)

Yes

Legacy anon key

No

Legacy service_role key

Yes

Use the secret key or legacy service_role key for our Express backend.

These keys provide privileged server-side access, allowing the backend to upload files without being blocked by Storage RLS policies.

I verified this against the official Supabase documentation: server-side secret keys bypass RLS, whereas ordinary publishable keys are subject to Storage policies. 

Supabase Docs
+1

Step 2 — Update your .env file
Open server/.env and replace the existing Supabase key.

SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_ACTUAL_SECRET_KEY
You can retain the existing environment variable name even if you use the newer sb_secret_ key.

Do not change DATABASE_URL or JWT_SECRET.

Step 3 — Update supabase.js
Open server/src/config/supabase.js and ensure it contains the following:

import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  }
);

export default supabase;

Make sure you are not passing your application's JWT into this Supabase client or overriding its Authorization header.

Even a correctly configured privileged client can encounter RLS errors if a user session replaces its authorization credentials. 

Supabase Knowledge Base

Step 4 — Keep your bucket private
Navigate to Supabase → Storage → purchase-orders.

Ensure the following configuration:

purchase-orders

Public bucket

Disabled

File size limit

5 MB

Allowed MIME type

application/pdf

Additional RLS policies

Not required

Do not disable RLS or create a policy allowing anonymous uploads. Neither is necessary for our architecture.

Step 5 — Restart the backend
Stop your running backend using Ctrl + C.

Then execute:

npm run dev

Changing .env does not necessarily restart the existing Node.js process, so this step is important.

Step 6 — Retest Postman
Send the same purchase order creation request again.

POST http://localhost:5000/api/pos
Keep your existing authentication cookie, Origin header, PDF attachment and JSON form data.

Expected response:

{
  "order": {
    "id": "generated-uuid",
    "po_number": "PO-2026-001",
    "status": "DRAFT"
  },
  "validation": {
    "valid": true,
    "errors": [],
    "warnings": [],
    "calculated_total_paise": "25420000"
  }
}

Expected status: 201 Created.

Why did this error occur?
Before correction

Express backend
Anon / publishable key
Supabase RLS check
Upload denied

After correction

Express backend
Secret / service-role key
Privileged storage access
Upload successful

Our Express backend already enforces authentication, role permissions and ownership checks before interacting with Supabase Storage. Therefore, we do not need to implement a second authorization system inside Supabase.

This is a valid architectural decision for your FDE assignment.

If you are already using the correct key
Check these three things:

Your SUPABASE_URL and secret key belong to the same project.

Your Supabase client does not override its Authorization header with a user JWT.

Your running Node.js process is actually loading the updated environment variables.

I cannot confirm which credential your backend is currently using without inspecting your configuration, but the RLS error strongly points to one of these causes.

The most likely fix is simply replacing the API key in .env and restarting the backend. You should not need to modify your database schema, storage service, PO controller or authentication middleware. Also update the key in Render's environment variables before your next deployment.

i have already implemented till here, now i have to move to the next phase of development basically the pdf extraction part, I have implemented all difficult business logics, now guide me through to move forward
Phase 6 & 7 — Automatic PDF Extraction (Part 1)
Since you have successfully implemented authentication, database integration, purchase order management, approval workflow, action history and PDF storage, we can now focus entirely on document processing.

The advantage of our existing architecture is that we do not need to rewrite any of the business logic. PDF extraction is simply another way of populating the purchase order form.

We will implement both levels of Part 1, worth a combined 15 marks, using Node.js and deterministic PDF parsing rather than an external AI service.

1. Objectives of this phase
Functionality

Level

Marks

Upload digital PDF up to 5 MB

L1

Extract PO number, date, vendor and total

L1

Automatically populate editable review form

L1

Recognize unreadable PDFs

L1

Server-side validation and duplicate detection

L1

8

Extract every line item

L2

Handle multiline product descriptions

L2

Populate editable line-item table

L2

7

OCR for scanned or garbled PDFs

Optional

0

We will skip OCR for now. The assignment explicitly permits manual entry for unreadable PDFs without losing screening marks.

2. Proposed application flow

What we will reuse
Existing implementation

How it helps PDF extraction

upload.middleware.js

Receive and validate PDF

storage.service.js

Retain original PDF

validation.service.js

Check extracted values

po.service.js

Create draft and insert line items

Database schema

Already supports extraction method

POForm.jsx

Display and correct extracted fields

PODetails.jsx

Display validation and action history

Authentication middleware

Restrict uploads to Creators

No new database tables or migrations are required.

Part A — Backend PDF extraction
Step 1: Install the required libraries
Inside your existing server directory:

npm install pdf-parse@2.4.5 dayjs

Check the installed version:

npm list pdf-parse
node -v

We will use the version 2 API of pdf-parse, which provides the PDFParse class and methods for extracting text from PDF documents. 

mehmet-kozan.github.io
+1

Do not use older tutorials containing pdfParse(buffer) unless you are deliberately using version 1.

Library

Purpose

pdf-parse

Read the PDF text layer

dayjs

Convert different date formats to ISO

multer

Already implemented — receive uploaded file

Regular expressions

Identify and extract structured PO fields

No API key, paid service or additional cloud deployment is required.

Step 2: Update the folder structure
You only need a few new files.

server/
├── src/
│   ├── controllers/
│   │   └── po.controller.js          UPDATE
│   ├── routes/
│   │   └── po.routes.js              UPDATE
│   ├── services/
│   │   ├── pdf.service.js            NEW
│   │   ├── po.service.js             UPDATE
│   │   ├── validation.service.js
│   │   └── storage.service.js
│   └── utils/
│       ├── dates.js                  NEW
│       └── AppError.js
└── tests/
    ├── pdf.test.js                   NEW
    └── samples/
        ├── sample_1_digital.pdf
        ├── sample_2_mismatch.pdf
        ├── sample_3_resent.pdf
        └── sample_4_garbled.pdf
Before developing the extraction logic, copy the four supplied PDFs into server/tests/samples/.

Use their original filenames, or rename the downloaded copies accordingly.

Level 1 — Extract PDF header information
Step 3: Understand the actual supplied PDFs
The four documents are designed to test different parts of your parser.

Sample

PO number

Date format

Document total

Purpose

Sample 1

PO-2026-001

15-11-2026

₹2,54,200

Clean PDF and multiline description

Sample 2

PO-2026-003

20.11.2026

₹1,42,500

Incorrect PO total

Sample 3

PO-2026-001

15 Nov 2026

₹2,54,200

Duplicate PO

Sample 4

Unreadable text

—

—

Manual entry fallback

The first three documents also contain different labels and currency representations. For example, Sample 2 uses P.O. # instead of PO Number and INR instead of the rupee symbol.

sample_1_digital(1).pdf
sample_2_mismatch(1).pdf
sample_3_resent(1).pdf
sample_4_garbled(1).pdf

Our parser should handle these variations without hardcoding any particular PO number, vendor or total.

Step 4: Extract raw text from a PDF
Create:

server/src/services/pdf.service.js


import { PDFParse } from "pdf-parse";

export async function extractPDFText(buffer) {

  const parser = new PDFParse({
    data: buffer,
    isEvalSupported: false
  });

  try {

    const result = await parser.getText({
      lineEnforce: true,
      cellSeparator: "\t",
      pageJoiner: "\n"
    });

    return result.text;

  } finally {

    await parser.destroy();

  }
}

What happens internally?
The library reads the text objects already embedded inside the PDF. It does not perform OCR or try to understand the business meaning of the document.

The lineEnforce and cellSeparator options help preserve logical rows and columns, which will be useful for Level 2. 

GitHub
+1

Calling parser.destroy() releases parser resources after processing.

Step 5: Test raw extraction before writing regular expressions
Create a temporary file:

server/tests/debug-pdf.js

import fs from "node:fs/promises";

import {
  extractPDFText
} from "../src/services/pdf.service.js";

const buffer = await fs.readFile(
  new URL(
    "./samples/sample_1_digital.pdf",
    import.meta.url
  )
);

const text = await extractPDFText(buffer);

console.log(text);

console.log("\n--- RAW STRING ---\n");
console.log(JSON.stringify(text));

Run:

node tests/debug-pdf.js

You should see text broadly resembling:

PEP BRANDS PVT. LTD.

PURCHASE ORDER

PO Number : PO-2026-001    PO Date : 15-11-2026
Vendor : ABC Industries    Delivery : Bhiwandi Warehouse

SKU    Description    Qty    Unit Price    Amount

MC-001    Body Wash 200ml    500    ₹120.00    ₹60,000.00
MC-014    Coffee Face Scrub 100g    300    ₹95.00    ₹28,500.00

...

PO TOTAL : ₹2,54,200.00
Inspect your actual terminal output carefully. PDF libraries may return tabs, newlines or unusual spacing differently from what you see when opening the PDF.

Do not proceed until raw text extraction works. This isolates library-related errors from regular-expression errors.

Step 6: Implement date normalization
The assignment requires ISO dates in the database and day-month-year formatting in the UI.

Create:

server/src/utils/dates.js


import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat.js";

dayjs.extend(customParseFormat);

export function normalizeDate(value) {

  if (!value) {
    return null;
  }

  const formats = [
    "DD-MM-YYYY",
    "D-M-YYYY",
    "DD/MM/YYYY",
    "D/M/YYYY",
    "DD.MM.YYYY",
    "D.M.YYYY",
    "DD MMM YYYY",
    "D MMM YYYY",
    "DD MMMM YYYY",
    "D MMMM YYYY",
    "YYYY-MM-DD"
  ];

  const cleaned = value.trim()
    .replace(/\s+/g, " ");

  for (const format of formats) {

    const date = dayjs(
      cleaned,
      format,
      "en",
      true
    );

    if (date.isValid()) {
      return date.format("YYYY-MM-DD");
    }
  }

  return null;
}

Expected behaviour:

Input

Output

15-11-2026

2026-11-15

15/11/2026

2026-11-15

20.11.2026

2026-11-20

15 Nov 2026

2026-11-15

31-02-2026

null

Strict parsing is important because otherwise some date libraries automatically roll invalid dates into the following month.

Step 7: Implement the header parser
Add these imports to the top of your existing pdf.service.js:

import { normalizeDate } from "../utils/dates.js";

import {
  parseMoney
} from "./validation.service.js";

We will reuse the existing parseMoney() function from Phase 4.

Append the following code to pdf.service.js.


function normalizeText(text) {
  return text
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00A0/g, " ")
    .trim();
}


// Extract PO number
function extractPONumber(text) {

  const pattern =
    /(?:\bPO[ \t]*Number|\bP\.?[ \t]*O\.?[ \t]*#|\bOrder[ \t]*No\.?|\bPurchase[ \t]+Order[ \t]+No\.?)[ \t]*:?[ \t]*([A-Z0-9][A-Z0-9/_-]*)/i;

  const match = text.match(pattern);

  return match?.[1]?.toUpperCase() ?? null;
}


// Extract PO date
function extractPODate(text) {

  const pattern =
    /(?:PO[ \t]*Date|Order[ \t]*Date)[ \t]*:?[ \t]*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{1,2}[ \t]+[A-Za-z]{3,9}[ \t]+\d{4}|\d{4}-\d{2}-\d{2})/i;

  const match = text.match(pattern);

  return normalizeDate(match?.[1]);
}


// Extract vendor name
function extractVendor(text) {

  const pattern =
    /(?:^|\n)[ \t]*(?:Vendor(?:[ \t]+Name)?|Supplier(?:[ \t]+Name)?)[ \t]*:[ \t]*(.+)/i;

  const match = text.match(pattern);

  if (!match) {
    return null;
  }

  const vendor = match[1]
    .split(/[ \t]+(?:Delivery|Payment|PO[ \t]+Date|Order[ \t]+Date)[ \t]*:/i)[0]
    .trim();

  return vendor || null;
}


// Extract printed document total
function extractDocumentTotal(text) {

  const pattern =
    /\b(?:PO[ \t]*TOTAL|GRAND[ \t]+TOTAL)[ \t]*:?[ \t]*((?:₹|INR|Rs\.?)?[ \t]*\d[\d,]*(?:\.\d{1,2})?)(?![\d.,])/gi;

  const matches = [...text.matchAll(pattern)];

  if (matches.length === 0) {
    return null;
  }

  const rawTotal = matches.at(-1)[1];

  try {
    return parseMoney(rawTotal);

  } catch {
    return null;
  }
}


// Combine header fields
export function extractHeader(rawText) {

  const text = normalizeText(rawText);

  return {
    po_number: extractPONumber(text),

    po_date: extractPODate(text),

    vendor_name: extractVendor(text),

    document_total_paise:
      extractDocumentTotal(text)
  };
}

Understanding the parser
Each regular expression identifies a business field using recognizable labels.

For example, our PO-number parser searches for any of these:

PO Number : PO-2026-001
P.O. # : PO-2026-003
Order No. : PO-2026-005
Purchase Order No. : PO-2026-006
It does not depend on a particular PO number.

Similarly, the vendor parser stops before unrelated fields such as Delivery: or Payment: that may appear on the same line.

For money conversion, the existing validation service converts all currency amounts into integer paise.

Step 8: Test Level 1 extraction
Update your temporary tests/debug-pdf.js:

import fs from "node:fs/promises";

import {
  extractPDFText,
  extractHeader
} from "../src/services/pdf.service.js";

const buffer = await fs.readFile(
  new URL(
    "./samples/sample_1_digital.pdf",
    import.meta.url
  )
);

const text = await extractPDFText(buffer);

console.log(extractHeader(text));

Run:

node tests/debug-pdf.js

Expected output for Sample 1:

{
  "po_number": "PO-2026-001",
  "po_date": "2026-11-15",
  "vendor_name": "ABC Industries",
  "document_total_paise": 25420000
}

For Sample 2:

{
  "po_number": "PO-2026-003",
  "po_date": "2026-11-20",
  "vendor_name": "XYZ Cosmetics LLP",
  "document_total_paise": 14250000
}

Notice that Sample 2 must retain its incorrect printed total. The parser should extract what the document actually says, not silently correct the document.

Step 9: Detect unreadable or garbled PDFs
This is an important requirement because Sample 4 contains text, but that text is meaningless.

A simple condition such as:

text.length > 0

is not sufficient.

Instead, we will check whether recognizable purchase order labels and plausible structured fields are present.

Append to pdf.service.js:


function emptyDraft() {
  return {
    po_number: null,
    po_date: null,
    vendor_name: null,
    document_total_paise: null,
    line_items: []
  };
}


function isReadable(text, header) {

  if (!text || text.trim().length < 30) {
    return false;
  }

  const labels = [
    /purchase\s+order/i,
    /vendor|supplier/i,
    /po\s*date|order\s*date/i,
    /sku|quantity|description/i,
    /po\s*total|grand\s*total/i
  ];

  const recognizedLabels = labels.filter(
    pattern => pattern.test(text)
  ).length;

  const extractedFields = Object.values(
    header
  ).filter(value => value !== null).length;

  return (
    recognizedLabels >= 2 &&
    extractedFields >= 2
  );
}

This is a heuristic rather than a universal guarantee of PDF readability. Its purpose is to prevent the parser from filling a form with meaningless extracted data.

A recognizable PO with some missing fields can still be reviewed. A garbled PDF should produce a blank form.

Expected behaviour
Readable digital PDF

PO Number: PO-2026-001

Vendor: ABC Industries

PO Total: ₹2,54,200

Extract structured fields

Garbled text layer

×¸÷ ¿«°×¦¶ U«¿¦

®¸÷¿°§¯ ×C±¿§¨°

¤¤¦ ¶÷¯°·¨¨¸

Switch to manual entry

The original PDF is retained in both cases.

Level 2 — Extract all line items
This is the final major technical functionality of your assignment.

Step 10: Understand the line-item structure
Sample 1 contains the following five rows:

SKU

Description

Quantity

Unit price

Amount

MC-001

Body Wash 200ml

500

₹120

₹60,000

MC-014

Coffee Face Scrub 100g

300

₹95

₹28,500

HY-203

Sunscreen SPF50 50ml

200

₹180

₹36,000

MC-027

Coffee Body Scrub with Arabica Extract and Walnut Shell 250g

150

₹210

₹31,500

HY-118

Vitamin C Face Serum 30ml

400

₹245.50

₹98,200

sample_1_digital(1).pdf
The difficulty is that descriptions can contain numbers and can wrap onto subsequent lines.

For example:

MC-027  Coffee Body Scrub with Arabica Extract  150  ₹210.00  ₹31,500.00
        and Walnut Shell 250g
If we simply split every line by whitespace, we cannot reliably distinguish the description from the quantity.

Instead, we will parse each row using its first field (SKU) and its final three numerical fields.

Example of line-item parsing
MC-001 Body Wash 200ml 500 ₹120.00 ₹60,000.00

First token — SKU
MC-001

Middle — Description
Body Wash 200ml

Third-last — Quantity
500

Second-last — Price
₹120.00

Last — Amount
₹60,000.00

Step 11: Implement the line-item parser
Append this code to your existing pdf.service.js.


export function extractLineItems(rawText) {

  const text = normalizeText(rawText);

  const lines = text
    .split("\n")
    .map(line => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);

  const items = [];
  const warnings = [];

  let insideTable = false;
  let currentItem = null;

  // Money may contain a currency prefix and commas.
  const money = String.raw`(?:₹|INR|Rs\.?)?\s*\d[\d,]*(?:\.\d{1,2})?`;

  const rowPattern = new RegExp(
    String.raw`^([A-Z0-9][A-Z0-9._/-]*)\s+(.+?)\s+(\d[\d,]*)\s+(${money})\s+(${money})$`,
    "i"
  );

  function saveCurrentItem() {

    if (currentItem) {
      items.push(currentItem);
      currentItem = null;
    }
  }

  for (const line of lines) {

    // Detect the beginning of the item table
    if (
      /\bSKU\b/i.test(line) &&
      /\bDescription\b/i.test(line) &&
      /\b(?:Qty|Quantity)\b/i.test(line)
    ) {
      insideTable = true;
      continue;
    }

    if (!insideTable) {
      continue;
    }

    // End of item table
    if (
      /\b(?:PO\s*TOTAL|GRAND\s+TOTAL|SUBTOTAL)\b/i.test(line)
    ) {
      saveCurrentItem();
      insideTable = false;
      continue;
    }

    const match = line.match(rowPattern);

    if (match) {

      saveCurrentItem();

      try {

        const quantity = Number(
          match[3].replace(/,/g, "")
        );

        const unitPrice = parseMoney(match[4]);
        const lineTotal = parseMoney(match[5]);

        if (
          !Number.isSafeInteger(quantity) ||
          quantity <= 0 ||
          quantity > 2147483647 ||
          unitPrice <= 0
        ) {
          throw new Error("Invalid item values");
        }

        currentItem = {
          sku: match[1],

          description: match[2].trim(),

          quantity,

          unit_price_paise: unitPrice,

          line_total_paise: lineTotal
        };

      } catch {

        warnings.push(
          "A line item could not be parsed. Please review the original PDF."
        );
      }

    } else if (currentItem) {

      // Wrapped product descriptions
      const looksLikeNewRow =
        /^[A-Z]{1,10}[-_/]\w+/i.test(line) ||
        /\d[\d,.]*\s+\d[\d,.]*$/.test(line);

      if (looksLikeNewRow) {
        warnings.push(
          "A possible line item was not recognized. Review all items."
        );

        saveCurrentItem();

      } else {

        currentItem.description += " " + line;

      }

    } else {

      warnings.push(
        "Unrecognized content inside the line-item table."
      );
    }
  }

  saveCurrentItem();

  if (items.length === 0) {
    warnings.push(
      "Line items could not be extracted automatically."
    );
  }

  return {
    items,
    warnings: [...new Set(warnings)]
  };
}

How this algorithm works
Locate the line-item table using the header.

Ignore everything before the table.

Identify complete product rows using a regular expression.

Extract the SKU, description, quantity, unit price and printed amount.

Attach continuation lines to the previous product description.

Stop when the total or subtotal section is reached.

Return structured line items and any extraction warnings.

For the supplied digital PDFs, this is a reasonable lightweight approach.

It will not reliably handle every possible supplier layout, especially PDFs whose columns are extracted in a different reading order. Document that limitation instead of claiming universal PDF support.

Step 12: Test line-item extraction independently
Update tests/debug-pdf.js:

import fs from "node:fs/promises";

import {
  extractPDFText,
  extractHeader,
  extractLineItems
} from "../src/services/pdf.service.js";

const buffer = await fs.readFile(
  new URL(
    "./samples/sample_1_digital.pdf",
    import.meta.url
  )
);

const text = await extractPDFText(buffer);

const header = extractHeader(text);

const { items, warnings } =
  extractLineItems(text);

console.log(
  JSON.stringify({
    ...header,
    line_items: items,
    warnings
  }, null, 2)
);

Run:

node tests/debug-pdf.js

Expected fourth item:

{
  "sku": "MC-027",
  "description": "Coffee Body Scrub with Arabica Extract and Walnut Shell 250g",
  "quantity": 150,
  "unit_price_paise": 21000,
  "line_total_paise": 3150000
}

Check that you get five items rather than four or six.

Part B — Combine Level 1 and Level 2
Step 13: Implement the complete extraction function
Append this final function to pdf.service.js.


export async function extractPurchaseOrder(buffer) {

  let text;

  try {

    text = await extractPDFText(buffer);

  } catch (error) {

    console.error({
      timestamp: new Date().toISOString(),
      message: "PDF text extraction failed",
      error: error.message
    });

    return {
      data: emptyDraft(),

      extraction_method: "manual",

      warnings: [
        "This PDF cannot be read automatically. Please enter the details manually."
      ]
    };
  }

  const header = extractHeader(text);

  if (!isReadable(text, header)) {

    return {
      data: emptyDraft(),

      extraction_method: "manual",

      warnings: [
        "The PDF has no usable text layer. Please enter the details manually."
      ]
    };
  }

  const { items, warnings } =
    extractLineItems(text);

  if (Object.values(header).some(value => value === null)) {
    warnings.push(
      "Some header fields could not be extracted. Please review the missing values."
    );
  }

  return {
    data: {
      ...header,
      line_items: items
    },

    extraction_method: "text_layer",

    warnings
  };
}

This is the primary function that your Express controller will call.

It always returns one consistent structure:

{
  data: {
    po_number,
    po_date,
    vendor_name,
    document_total_paise,
    line_items
  },

  extraction_method,

  warnings
}

Therefore, the rest of your application does not need to understand how PDF parsing works.

Expected extraction results
Sample 1

Text-layer extraction
Five items and all four header fields.

₹2,54,200

Sample 2

Text-layer extraction
Three items. Incorrect printed total preserved.

₹1,42,500

Sample 3

Text-layer extraction
Same PO number as Sample 1. Database will reject the duplicate.

Sample 4

Manual entry
No guessed fields. Original PDF retained.

Part C — Integrate PDF extraction with existing business logic
We already have a createOrder() service that performs the following operations:

Validate input
    ↓
Generate order UUID
    ↓
Upload PDF to Supabase
    ↓
Insert order into PostgreSQL
    ↓
Insert line items
    ↓
Return draft and validation results
We should not duplicate this code.

Step 14: Modify the existing PO service
Open:

server/src/services/po.service.js

Find this existing function:

export async function createOrder(user, input, file)

Change its signature to:

export async function createOrder(
  user,
  input,
  file,
  extractionMethod = "manual"
)

The default value ensures that your existing manual PO creation endpoint continues working exactly as before.

Now find the existing SQL query inside this function.

Previously, it contained:

VALUES ($1,$2,$3,$4,$5,$6,$7,'manual')

Replace it with:

VALUES ($1,$2,$3,$4,$5,$6,$7,$8)

Then add extractionMethod to the query's parameters.

Updated complete function
Replace only your existing createOrder() function with this:


export async function createOrder(
  user,
  input,
  file,
  extractionMethod = "manual"
) {

  const data = parseDraft(input);

  if (
    !["manual", "text_layer"].includes(extractionMethod)
  ) {
    throw new AppError(
      "Invalid extraction method",
      400
    );
  }

  const orderId = randomUUID();

  const pdfPath = await uploadPDF(
    orderId,
    file
  );

  try {

    return await transaction(async db => {

      const result = await db.query(
        `INSERT INTO orders (
          id,
          po_number,
          po_date,
          vendor_name,
          document_total_paise,
          created_by,
          pdf_path,
          extraction_method
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
        RETURNING *`,

        [
          orderId,
          data.po_number,
          data.po_date,
          data.vendor_name,
          data.document_total_paise,
          user.id,
          pdfPath,
          extractionMethod
        ]
      );

      await insertLineItems(
        db,
        orderId,
        data.line_items
      );

      return {
        order: result.rows[0],

        validation: validatePO(
          data,
          data.line_items
        )
      };
    });

  } catch (error) {

    await removePDF(pdfPath);

    throw error;
  }
}

No other business logic needs to change.

The existing database transaction, unique constraint and PDF cleanup mechanism are automatically reused.

Step 15: Create the PDF extraction controller
Open:

server/src/controllers/po.controller.js

Add the following import:

import {
  extractPurchaseOrder
} from "../services/pdf.service.js";

Append a new controller function:


export async function uploadAndExtract(req, res, next) {

  try {

    if (!req.file) {
      throw new AppError(
        "Please upload a PDF file",
        400
      );
    }

    // Validate PDF signature before parsing
    const signature = req.file.buffer
      .subarray(0, 5)
      .toString();

    if (signature !== "%PDF-") {
      throw new AppError(
        "Invalid PDF file",
        400
      );
    }


    // Extract structured purchase order data
    const extracted = await extractPurchaseOrder(
      req.file.buffer
    );


    // Reuse existing PO creation service
    const result = await poService.createOrder(
      req.user,
      extracted.data,
      req.file,
      extracted.extraction_method
    );


    return res.status(201).json({

      ...result,

      extraction_method:
        extracted.extraction_method,

      extraction_warnings:
        extracted.warnings

    });

  } catch (error) {

    next(error);

  }
}

Make sure your existing controller still imports:

import * as poService from "../services/po.service.js";
import AppError from "../utils/AppError.js";

Why do we create a draft immediately?
The assignment specifically says that extracted POs should be created as DRAFT records and enter the existing approval workflow.

If extraction succeeds, the draft contains populated fields.

If extraction fails, the draft contains blank fields and an attached original PDF.

If a duplicate PO number is extracted, the database rejects the operation with HTTP 409. Our existing storage cleanup then removes the orphaned uploaded file.

Step 16: Register the new API endpoint
Open:

server/src/routes/po.routes.js

Add the following route after router.use(requireAuth) and before the parameterized PO routes.

router.post(
  "/upload",
  requireRole("creator"),
  upload.single("pdf"),
  controller.uploadAndExtract
);

Your API now supports two different creation methods.

Endpoint

Input

Purpose

POST /api/pos

PDF + manually entered JSON

Existing manual creation

POST /api/pos/upload

PDF only

Automatic extraction

PATCH /api/pos/:id

Corrected JSON

Save extracted data corrections

POST /api/pos/:id/submit

Order ID

Validate and submit

Both creation methods use the same createOrder() service.

This also means that your earlier security checks remain intact: only authenticated users with the Creator role can upload a new purchase order.

Part D — Test the PDF extraction API in Postman
Step 17: Test Sample 1
First, log in as creator1 using the existing login endpoint.

Then create a new Postman request.

Method: POST

http://localhost:5000/api/pos/upload
Header:

Origin: http://localhost:5173
Under Body → form-data, configure:

Key

Type

Value

pdf

File

sample_1_digital.pdf

Unlike manual creation, you do not need to provide the data field.

Expected response:

{
  "order": {
    "id": "generated-uuid",
    "po_number": "PO-2026-001",
    "vendor_name": "ABC Industries",
    "document_total_paise": "25420000",
    "status": "DRAFT",
    "extraction_method": "text_layer"
  },
  "validation": {
    "valid": true,
    "errors": [],
    "warnings": [],
    "calculated_total_paise": "25420000"
  },
  "extraction_method": "text_layer",
  "extraction_warnings": []
}

Expected status: 201 Created.

Important: You previously created PO-2026-001 while testing manual PO creation. If that record still exists, this upload will correctly return HTTP 409.

Do not remove the unique constraint to bypass it. Use the standalone parser test to verify extraction, and use a fresh test database or a newly generated PDF with a different PO number for testing a successful upload.

Step 18: Test Sample 2 — Mathematical mismatch
Upload:

sample_2_mismatch.pdf

Expected status: 201 Created, assuming the PO number is new.

The draft should be created because the user needs the opportunity to correct it.

PO-2026-003 — Validation result
Document total
₹1,42,500
Calculated total
₹1,24,500
Difference
₹18,000
Submission must be blocked.

Now call:

POST /api/pos/ORDER_UUID/submit
Expected response: HTTP 400.

{
  "message": "Please correct validation errors before submitting",
  "details": [
    {
      "field": "document_total_paise",
      "message": "Document total does not match sum of line totals"
    }
  ]
}

This demonstrates that the parser extracts the incorrect total while the independent validation service identifies the business error.

Step 19: Test Sample 3 — Duplicate PO
Upload:

sample_3_resent.pdf

If Sample 1 already exists in the database, the expected response is:

{
  "message": "A PO with this number already exists"
}

Expected status: HTTP 409.

Test it from both creator1 and creator2.

The duplicate constraint must apply globally, regardless of the Creator or the existing PO's status.

Step 20: Test Sample 4 — Garbled PDF
Upload:

sample_4_garbled.pdf

Expected response:

{
  "order": {
    "id": "generated-uuid",
    "po_number": null,
    "po_date": null,
    "vendor_name": null,
    "document_total_paise": null,
    "status": "DRAFT",
    "extraction_method": "manual"
  },
  "extraction_method": "manual",
  "extraction_warnings": [
    "The PDF has no usable text layer. Please enter the details manually."
  ]
}

Expected status: HTTP 201.

The user should still be able to view the original PDF, manually enter all details and submit the PO once the required checks pass.

This satisfies the assignment's unreadable-PDF requirement without implementing OCR.

Part E — React frontend integration
Most of your frontend is already implemented. We only need to add a PDF upload page and connect it to the existing PO review form.

Step 21: Update the frontend API service
Open:

client/src/api/po.js

Add the following function inside the existing poApi object:

upload: (file) => {

  const formData = new FormData();

  formData.append("pdf", file);

  return api.post("/pos/upload", formData);
},

Keep all existing API functions unchanged.

Your Axios configuration should not force Content-Type: application/json, because PDF uploads require multipart form data.

Step 22: Create the PDF upload page
Create:

client/src/pages/UploadPO.jsx


import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { poApi } from "../api/po";

export default function UploadPO() {

  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");


  function handleFileChange(event) {

    setError("");

    const selectedFile =
      event.target.files[0];

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (selectedFile.type !== "application/pdf") {
      setError("Please select a PDF file");
      setFile(null);
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("PDF must not exceed 5 MB");
      setFile(null);
      return;
    }

    setFile(selectedFile);
  }


  async function handleUpload(event) {

    event.preventDefault();

    if (!file) {
      setError("Please select a PDF file");
      return;
    }

    setUploading(true);
    setError("");

    try {

      const response = await poApi.upload(file);

      const result = response.data;

      navigate(`/pos/${result.order.id}`, {
        state: {
          review: true,

          extractionWarnings:
            result.extraction_warnings || []
        }
      });

    } catch (error) {

      setError(
        error.response?.data?.message ||
        "Unable to process the PDF. Please try again."
      );

    } finally {

      setUploading(false);
    }
  }


  return (

    <div className="container py-4">

      <Link to="/dashboard">
        Back to dashboard
      </Link>

      <h2 className="my-3">
        Upload purchase order
      </h2>

      <div className="card p-4">

        <p className="text-muted">
          Upload the original purchase order PDF.
          We will extract its details for your review.
        </p>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleUpload}>

          <label className="form-label">
            Purchase order PDF
          </label>

          <input
            type="file"
            accept="application/pdf"
            className="form-control mb-3"
            onChange={handleFileChange}
            disabled={uploading}
          />

          <small className="text-secondary">
            Supported format: PDF. Maximum size: 5 MB.
          </small>

          {file && (
            <div className="alert alert-light border mt-3">

              <strong>{file.name}</strong>

              <div>
                {(file.size / 1024).toFixed(1)} KB
              </div>

            </div>
          )}

          <div className="mt-4">

            <button
              type="submit"
              className="btn btn-dark"
              disabled={!file || uploading}
            >
              {uploading
                ? "Reading PDF..."
                : "Upload and extract"}
            </button>

            <Link
              to="/pos/new"
              className="btn btn-outline-secondary ms-2"
            >
              Manual entry
            </Link>

          </div>

        </form>

      </div>

      <p className="text-muted small mt-3">
        If automatic extraction is unsuccessful,
        you can enter the details manually.
        The original PDF will still be retained.
      </p>

    </div>
  );
}

Expected upload interface
Purchase Order Management / Upload
Upload purchase order
Upload the original PDF. The application will extract its details for your review.

Select purchase order PDF

PDF only · Maximum 5 MB
Choose file

sample_1_digital.pdf

Selected file
Upload and extract

Manual entry
Illustrative interface based on the React component above.
Step 23: Update React routes
Open:

client/src/App.jsx

Add:

import UploadPO from "./pages/UploadPO";

Inside your existing Routes component, add:

<Route
  path="/pos/upload"
  element={
    <ProtectedRoute roles={["creator"]}>
      <UploadPO />
    </ProtectedRoute>
  }
/>

Your application now supports the following navigation:

Page

Route

Login

/login

Dashboard

/dashboard

Automatic PDF extraction

/pos/upload

Manual PO creation

/pos/new

PO review and details

/pos/:id

Step 24: Update the dashboard
Open:

client/src/pages/Dashboard.jsx

Find the existing Create PO button:

<Link
  to="/pos/new"
  className="btn btn-dark"
>
  + Create PO
</Link>

Replace it with:

<Link
  to="/pos/upload"
  className="btn btn-dark"
>
  + Upload PO
</Link>

We are making PDF extraction the primary creation method because that directly addresses the Operations team's original problem of manual data entry.

Manual entry is still available through the upload page.

Step 25: Automatically open the review form
Currently, your PODetails.jsx page displays the order in read-only mode until the Creator clicks Edit PO.

We want the extracted fields to immediately appear in an editable review form after uploading the PDF.

Open:

client/src/pages/PODetails.jsx

Add useLocation to your existing React Router imports:

import {
  Link,
  useParams,
  useNavigate,
  useLocation
} from "react-router-dom";

Inside the component:

const location = useLocation();

const extractionWarnings =
  location.state?.extractionWarnings || [];

Find your existing useEffect() that loads the order.

Replace it with:

useEffect(() => {

  let active = true;

  setData(null);
  setError("");
  setEditing(false);
  setRejecting(false);
  setReason("");

  async function initialize() {

    try {

      const response = await poApi.details(id);

      if (!active) return;

      setData(response.data);

      const order = response.data.order;

      const editable =
        order.created_by === user.id &&
        user.roles.includes("creator") &&
        ["DRAFT", "REJECTED"].includes(order.status);

      if (location.state?.review && editable) {
        setEditing(true);
      }

    } catch (error) {

      if (active) {

        setError(
          error.response?.data?.message ||
          "Unable to load purchase order"
        );

      }
    }
  }

  initialize();

  return () => {
    active = false;
  };

}, [id, location.key, user.id]);

Now, after uploading a PDF, the Creator will immediately see the editable version of the extracted purchase order.

Step 26: Display extraction warnings
Inside PODetails.jsx, after the existing error alert and after destructuring the order data, add:

{order.extraction_method === "manual" && (

  <div className="alert alert-warning">

    Automatic extraction was not used.

    Please verify or enter the purchase
    order details using the original PDF.

  </div>

)}

{order.extraction_method === "text_layer" && (

  <div className="alert alert-info">

    Details extracted from the PDF text layer.

    Please verify all fields before submission.

  </div>

)}

{extractionWarnings.length > 0 && (

  <div className="alert alert-warning">

    {extractionWarnings.map((warning, index) => (
      <div key={index}>{warning}</div>
    ))}

  </div>

)}

This ensures users clearly understand whether a document was extracted automatically or requires manual entry.

The extraction method persists in PostgreSQL. The additional parser warnings in this implementation are passed through navigation state and are not permanently stored.

Part F — Highlight validation errors in the review form
The assignment explicitly requires failed fields to be highlighted, not merely a generic error message.

Our earlier PO form already supports editing. We now need to improve its validation feedback.

Step 27: Pass validation errors into POForm
Find this code in PODetails.jsx:

<POForm
  initial={{ ...order, line_items }}
  onSave={handleSave}
/>

Replace it with:

<POForm
  initial={{ ...order, line_items }}
  validationErrors={validation.errors}
  onSave={handleSave}
/>

Now open client/src/components/POForm.jsx.

Update the component props:

export default function POForm({
  initial = {},
  onSave,
  requirePDF = false,
  validationErrors = []
})

Add the following state and helpers inside the component:

const [fieldErrors, setFieldErrors] =
  useState(validationErrors);

function getFieldError(field) {

  return fieldErrors.find(
    error => error.field === field
  )?.message;
}

function clearFieldError(field) {

  setFieldErrors(previous =>
    previous.filter(
      error => error.field !== field
    )
  );
}

Step 28: Highlight incorrect header fields
Inside the header input loop, derive the server field name:

const serverField =
  name === "document_total"
    ? "document_total_paise"
    : name;

You will need to change the existing .map() callback to a block body with an explicit return.

The relevant input should look like:

<input
  className={`form-control ${
    getFieldError(serverField)
      ? "is-invalid"
      : ""
  }`}
  name={name}
  type={type}
  value={form[name]}
  onChange={(event) => {

    changeField(event);

    clearFieldError(serverField);
  }}
/>

{getFieldError(serverField) && (

  <div className="invalid-feedback">
    {getFieldError(serverField)}
  </div>

)}

Bootstrap's is-invalid class adds a red border and displays the error message.

Step 29: Highlight incorrect line totals
Inside the line-item table's input loop, derive the corresponding field:

const serverField =
  field === "line_total"
    ? `line_items.${index}.line_total_paise`
    : field === "unit_price"
      ? `line_items.${index}.unit_price_paise`
      : `line_items.${index}.${field}`;

Apply the same invalid class:

className={`form-control ${
  getFieldError(serverField)
    ? "is-invalid"
    : ""
}`}

Add error feedback after the input:

{getFieldError(serverField) && (
  <div className="invalid-feedback">
    {getFieldError(serverField)}
  </div>
)}

Clear the corresponding error when that field changes.

When adding or removing line items, clear stale index-based errors because the row positions may have changed.

After saving, your existing loadOrder() function retrieves fresh validation results from the server.

Expected review interface for Sample 2
Review PO-2026-003
DRAFT
Extraction method: text_layer
Vendor
XYZ Cosmetics LLP

PO date
20-11-2026

SKU
Qty
Price
Amount
MC-001

500	₹120	₹60,000
MC-014

300	₹95	₹28,500
HY-203

200	₹180	₹36,000
Document total (₹)
142500
Sum of line totals
₹1,24,500

Document total does not match line totals.

Difference
₹18,000

Save corrections

Submit for approval

Try changing the document total to 124500. This is a UI simulation; the real correction should be verified against the original PO and validated on the server.
Part G — Automated PDF parser testing
Step 30: Create tests for all four supplied documents
We will use Node.js's built-in test runner. No Jest installation is required.

Create:

server/tests/pdf.test.js


import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

import {
  extractPurchaseOrder
} from "../src/services/pdf.service.js";

import {
  validatePO
} from "../src/services/validation.service.js";


async function readSample(filename) {

  const buffer = await fs.readFile(
    new URL(
      `./samples/${filename}`,
      import.meta.url
    )
  );

  return extractPurchaseOrder(buffer);
}


// Sample 1: correct digital PDF
test("Extract clean digital purchase order", async () => {

  const result = await readSample(
    "sample_1_digital.pdf"
  );

  assert.equal(
    result.extraction_method,
    "text_layer"
  );

  assert.equal(
    result.data.po_number,
    "PO-2026-001"
  );

  assert.equal(
    result.data.vendor_name,
    "ABC Industries"
  );

  assert.equal(
    result.data.po_date,
    "2026-11-15"
  );

  assert.equal(
    result.data.document_total_paise,
    25420000
  );

  assert.equal(
    result.data.line_items.length,
    5
  );

  assert.match(
    result.data.line_items[3].description,
    /and Walnut Shell 250g/
  );

  const validation = validatePO(
    result.data,
    result.data.line_items
  );

  assert.equal(validation.valid, true);
});


// Sample 2: mathematical mismatch
test("Detect incorrect document total", async () => {

  const result = await readSample(
    "sample_2_mismatch.pdf"
  );

  assert.equal(
    result.data.po_number,
    "PO-2026-003"
  );

  assert.equal(
    result.data.po_date,
    "2026-11-20"
  );

  assert.equal(
    result.data.document_total_paise,
    14250000
  );

  assert.equal(
    result.data.line_items.length,
    3
  );

  const validation = validatePO(
    result.data,
    result.data.line_items
  );

  assert.equal(validation.valid, false);

  assert.equal(
    validation.calculated_total_paise,
    "12450000"
  );

  assert.ok(
    validation.errors.some(
      error =>
        error.field === "document_total_paise"
    )
  );
});


// Sample 3: resent copy
test("Extract same PO number from resent copy", async () => {

  const original = await readSample(
    "sample_1_digital.pdf"
  );

  const resent = await readSample(
    "sample_3_resent.pdf"
  );

  assert.equal(
    original.data.po_number,
    resent.data.po_number
  );

  assert.equal(
    resent.data.po_date,
    "2026-11-15"
  );

  assert.equal(
    resent.data.line_items.length,
    5
  );
});


// Sample 4: unreadable PDF
test("Unreadable PDF falls back to manual entry", async () => {

  const result = await readSample(
    "sample_4_garbled.pdf"
  );

  assert.equal(
    result.extraction_method,
    "manual"
  );

  assert.equal(
    result.data.po_number,
    null
  );

  assert.equal(
    result.data.vendor_name,
    null
  );

  assert.equal(
    result.data.line_items.length,
    0
  );

  assert.ok(result.warnings.length > 0);
});

Add an npm script:

npm pkg set scripts.test:pdf="node --test tests/pdf.test.js"

Execute:

npm run test:pdf

Your target output is:

✔ Extract clean digital purchase order
✔ Detect incorrect document total
✔ Extract same PO number from resent copy
✔ Unreadable PDF falls back to manual entry

tests 4
pass 4
fail 0
These are expected test results, not results from an executed test run.

The third test verifies that both PDFs contain the same extracted PO number. The database-level duplicate prevention must still be tested separately through Postman.

31. Common PDF extraction errors
Problem

Likely cause

Solution

PDFParse is not a constructor

Incorrect library version

Verify pdf-parse version

DOMMatrix is not defined

Runtime compatibility issue

Verify supported Node.js version

All extracted fields are null

Regex doesn't match actual text

Inspect debug-pdf.js output

Vendor includes delivery address

Header regex too broad

Adjust vendor stopping conditions

PO date is null

Unsupported date format

Inspect extracted value

No line items extracted

Table header or rows split differently

Inspect raw text and adjust parser

Wrapped description missing

Continuation line not detected

Adjust multiline description handling

HTTP 409

PO number already exists

Expected duplicate prevention

HTTP 500 on upload

Storage or unexpected parsing error

Inspect backend logs

HTTP 403

Creator permission or origin mismatch

Check role and CSRF header

Most important debugging principle
Do not change the PDF parser, database service and React frontend simultaneously when debugging.

Isolate the problem using this order:

Raw PDF text
    ↓
Header parser
    ↓
Line-item parser
    ↓
Validation service
    ↓
Postman API
    ↓
React integration
If the raw extraction output is different from what the parser expects, adjust the parser based on that evidence.

Part H — Final integration and deployment
Step 32: Test locally
From your project root, start both applications.

npm run dev:server

In another terminal:

npm run dev:client

Test the complete journey:

Login as Creator
    ↓
Upload PDF
    ↓
Extract header and line items
    ↓
Review and correct extracted fields
    ↓
Save corrections
    ↓
Submit
    ↓
Login as Approver
    ↓
Approve or reject
    ↓
Verify action history
This is the full end-to-end business workflow that the assignment expects.

Step 33: Deploy the new functionality
Before pushing, check that your existing Render configuration uses a Node.js version compatible with pdf-parse.

No additional API keys are required for PDF parsing.

Commit your changes:

git add .
git commit -m "feat: implement digital PDF extraction and PO review"
git push

Once your deployment succeeds, test PDF uploads through your public URL as well as locally.

Render has limited memory on its free tier, so retain the 5 MB file limit, release parser resources using destroy() and avoid unnecessary parallel document processing.

For this MVP, it would also be sensible to introduce a reasonable maximum page count and a modest upload rate limit before accepting arbitrary public uploads.

34. Final Part 1 acceptance checklist
PDF extraction completion
0/31

Level 1 — Header extraction


PDF-only upload API works

PO number is extracted correctly

Vendor name is extracted correctly

All required date formats are supported

Printed document total is extracted correctly

Extraction method is saved in PostgreSQL

Garbled PDF falls back to manual entry
Level 2 — Line items


Sample 1 extracts five line items

Sample 2 extracts three line items

Wrapped description is preserved

Currency prefixes and commas are handled

Quantity and price are correctly extracted
Validation and security


Sample 2 flags ₹18,000 difference

Invalid PO cannot be submitted

Sample 3 is blocked as duplicate

Duplicate detection works across users

Invalid file types are rejected

Files exceeding 5 MB are rejected

Approvers cannot upload POs
React integration


Upload PO page works

Extracted fields automatically populate review form

User can correct extracted information

Invalid fields are highlighted

Unreadable PDF warning is visible

Original PDF remains accessible

Corrected PO enters existing approval workflow
Deployment and testing


All four automated parser tests pass

Additional self-created PDF tested

Public deployment supports extraction

Complete approval workflow still works

Changes committed to GitHub
35. Current assignment progress
Component

Marks

Status

Core A — Login and workflow

25

Completed, as reported

Core B — Infrastructure

20

Implementation largely completed; README pending

Part 1 — Level 1

8

Implement now

Part 1 — Level 2

7

Implement now

README

5

Pending

AI transcript

5

Pending

Interview

30

After shortlisting

Total

100

36. Time management for the remaining assignment
Since it is approximately 2:29 PM and the deadline is 10 PM today, you have around seven and a half hours remaining.

Task

Suggested duration

Raw PDF extraction and debugging

20 minutes

Header parser

30 minutes

Line-item parser

45 minutes

Backend integration

30 minutes

Postman testing

30 minutes

React integration

45 minutes

Full testing and deployment

45 minutes

README

45 minutes

AI transcript and submission

30 minutes

Buffer

Approximately 2 hours

These are planning allocations, not guaranteed completion times.

37. Engineering decisions and limitations
For this phase, I deliberately chose deterministic text extraction and regular expressions instead of an LLM or OCR pipeline.

This gives you several advantages during the interview:

No external AI service receives supplier documents.

No additional API cost.

Extracted values can be traced back to the original document.

Mathematical validation remains independent of extraction.

The existing approval logic is reused without duplication.

The main limitation is that this parser assumes the header and table structure are broadly similar to the supplied digital PDFs. Complex layouts, differently ordered text objects, partially readable documents and scanned PDFs may require manual correction.

The implementation also uses transient extraction warnings, permits header-only submission with an explicit line-item warning as allowed for Level 1, and does not implement OCR. Reviewers must verify that all line items are present before submitting.

I have inspected the supplied sample contents, but I have not executed this Node.js code against your actual repository. The regular expressions may need minor adjustments based on the exact text returned by your installed PDF library.

Your immediate priority is Steps 1–5. Get the raw PDF text printed successfully in your terminal before implementing the remaining extraction functions. Once that works, proceed with Level 1, then Level 2, backend integration and finally the React UI.

After completing this phase, the only remaining major work will be final security testing, documentation, AI transcript preparation and submission.

generate some sample pdfs, for each case, to test the ogiv
I have generated 20 test files covering the complete purchase order management workflow, including valid PDFs, deliberately incorrect purchase orders, scanned documents and invalid file uploads.

All purchase orders use fictional suppliers and new PO numbers to avoid conflicts with the original assignment samples.

Purchase Order Testing Pack
20 test files + README with expected outcomes
ZIP archive · 87 KB

1. Business workflow test PDFs
Sample PDF

Testing objective

Expected result

01 – Valid approval

Complete approval lifecycle

Approved

02 – Reject and resubmit

Rejection, correction and resubmission

Four history entries

03 – Grand total mismatch

Incorrect document total

Submission blocked

04 – Duplicate resent PO

Global duplicate detection

409

05 – Scanned PDF

Unreadable text fallback

Manual entry

06 – Lead self-approval

Self-approval and self-rejection

403

07 – Cross-user access

Ownership restrictions

404

14 – Concurrent approval

Simultaneous approval requests

One success, one 409

2. PDF extraction and mathematical validation
Sample PDF

Testing objective

Expected result

08 – Line total mismatch

Incorrect quantity × price calculation

Submission blocked

09 – Missing vendor

Required field validation

Submission blocked

10 – Exact tolerance

Difference of ₹1.00

Validation passed

11 – Exceeded tolerance

Difference of ₹1.01

Validation failed

12 – Wrapped description

Multiline descriptions and alternative labels

Successful extraction

13 – Zero quantity

Invalid quantity

Rejected or flagged

15 – Header only

Missing line items

Explicit warning

16 – Invalid date

31 February 2026

Invalid date flagged

3. File upload edge cases
Sample file

Testing objective

Expected result

17 – Oversized PDF

File larger than 5 MB

413

18 – Fake PDF

Text file disguised as PDF

400

19 – Empty PDF

Zero-byte file

400

20 – Wrong file type

Non-PDF upload

400

4. Sample document preview
All the regular PDFs follow a realistic purchase order layout similar to the assignment samples.

PURCHASE ORDER
Fictional procurement document | QA fixture
PO Number: PO-QA-101

PO Date: 28-11-2026

Vendor: Sunrise Packaging Pvt. Ltd.

Delivery: Central Warehouse

SKU

Description

Qty

Unit price

Amount

PK-101

Glass Bottle 100ml

200

45.50

9,100

PK-102

Bottle Cap

200

4.50

900

PK-103

Printed Carton

100

20.00

2,000

PO TOTAL: Rs. 12,000.00

Authorised signatory: __________________
Sample 01 — Valid purchase order
5. Recommended testing sequence
Testing checklist
0/10

Sample 01

Upload as creator1, submit and approve as approver1.

Sample 04

Upload as creator2. Duplicate must be blocked.

Sample 02

Submit, reject, correct, resubmit and approve.

Sample 03

Verify grand total mismatch.

Sample 08

Verify individual line-item mismatch.

Sample 05

Verify manual entry fallback.

Sample 06

Verify lead1 cannot approve or reject their own PO.

Sample 07

Verify unauthorized cross-user access.

Samples 09–16

Test remaining validation and concurrency scenarios.

Samples 17–20

Test invalid file uploads.
6. Expected results documentation
I have also included a README containing the expected outcomes for every test file.

Download testing README

Important: Upload Sample 01 before Sample 04, since both intentionally contain the same PO number.

The scanned PDF genuinely contains only an image layer, while the oversized, fake and empty PDFs are deliberately constructed negative test fixtures. I have verified the readable PDF documents and the image-only fallback fixture, but have not run them against your application. Any deviation from the expected outcomes should help you identify remaining bugs in your implementation.


01_valid_approval.pdf
PDF

02_reject_resubmit.pdf
PDF

03_grand_total_mismatch.pdf
PDF
18 more
I have tested the project, as a final task - Go through this entire chat and the final project implementation and generate a README.md of around 2 pages for my FDE technical assignment submission.


Name: Bhavya Pandey
Admission No: 23JE0233


The README should cover the following:

Short introduction about the project and what it does.
Live URL and test login credentials for all roles.
Which Part 1 levels are working, what sample data was used and how it is loaded.
How to run the project locally, including dependencies, environment variables and database setup.
Architecture diagram and request journey as asked in Section 4 of the assignment.
How the system differentiates between readable and unreadable PDFs. If OCR is implemented, explain how it works and where it fails. Otherwise, briefly explain how it can be added.
Why I used 401, 403 and 404 status codes and where the respective permission checks are implemented in the code.
Key technical decisions, libraries used, why they were chosen and any starter template used.
Known limitations and what I would improve if given more time.
Keep the README simple and natural, like a final-year college student documenting a project completed within 30 hours. Don't use overly polished English, fancy technical words or unnecessary formatting.


Follow the actual implementation from the chat and don't mention features that were only discussed but not implemented. Use actual file names, API routes and commands wherever needed. Don't make up any missing details; leave placeholders instead.


Keep it concise yet complete, honest about the limitations, and easy for me to explain during the interview. Return the final README in Markdown format, ready to be added to the GitHub repository.

…
Below is a submission-ready README based on the implementation we developed throughout this chat. I have kept the language simple and left placeholders for the live URL, repository URL and test passwords rather than inventing them.

I have treated the completed functionality you reported as implemented, but I have not independently inspected your final repository. Verify the placeholders and any file names you changed during development before submitting.

# mCaffeine / HYPHEN – Purchase Order Management System

**Name:** Bhavya Pandey  
**Admission No:** 23JE0233  
**Assignment:** PEP Brands – Forward Deployed Engineer Technical Assignment

## 1. Project Overview

This project is a purchase order management system built for the Operations and Finance teams of mCaffeine and HYPHEN. The main purpose is to reduce manual data entry from purchase order PDFs and provide a structured approval process.

Creators can upload PDFs, review extracted details, make corrections and submit purchase orders. Approvers can approve or reject submitted orders. Rejected orders can be corrected and resubmitted by their creators.

The application maintains an action history, prevents duplicate purchase orders and checks user permissions and mathematical validations on the backend.

## 2. Live Application and Test Credentials

**Live URL:** [INSERT RENDER URL]

**GitHub Repository:** [INSERT GITHUB REPOSITORY URL]

| Username | Password | Role |
|---|---|---|
| creator1 | [PASSWORD] | Creator |
| creator2 | [PASSWORD] | Creator |
| approver1 | [PASSWORD] | Approver |
| lead1 | [PASSWORD] | Creator + Approver |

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
git clone [REPOSITORY_URL]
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

**AI conversation share link:** [INSERT SHARE LINK]

Before submitting, replace the live URL, repository URL, four demo passwords and AI conversation share link. Also verify that the stated libraries, middleware and limitations match your final code.

Do not include your actual Supabase credentials, database password or JWT secret in the README. Only publish the disposable demo login credentials intended for evaluation.