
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
