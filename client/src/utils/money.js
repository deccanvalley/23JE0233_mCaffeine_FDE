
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
