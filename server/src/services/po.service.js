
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


// Create a new purchase order draft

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
