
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
