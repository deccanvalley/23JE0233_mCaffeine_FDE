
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
