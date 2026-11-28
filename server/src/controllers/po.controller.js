
import * as poService from "../services/po.service.js";
import AppError from "../utils/AppError.js";
import {
  extractPurchaseOrder
} from "../services/pdf.service.js";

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

