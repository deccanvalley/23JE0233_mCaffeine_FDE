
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

router.post(
  "/upload",
  requireRole("creator"),
  upload.single("pdf"),
  controller.uploadAndExtract
);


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
