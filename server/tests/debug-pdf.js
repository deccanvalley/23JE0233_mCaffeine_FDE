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