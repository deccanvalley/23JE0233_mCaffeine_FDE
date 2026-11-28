
import { PDFParse } from "pdf-parse";
import { normalizeDate } from "../utils/dates.js";

import {
  parseMoney
} from "./validation.service.js";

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

