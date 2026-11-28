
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
  console.error("SUPABASE STORAGE ERROR:", {
    name: error.name,
    message: error.message,
    status: error.status,
    statusCode: error.statusCode,
    cause: error.cause?.message,
    bucket: BUCKET,
    filePath: filePath
  });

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
