
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { poApi } from "../api/po";

export default function UploadPO() {

  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");


  function handleFileChange(event) {

    setError("");

    const selectedFile =
      event.target.files[0];

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (selectedFile.type !== "application/pdf") {
      setError("Please select a PDF file");
      setFile(null);
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("PDF must not exceed 5 MB");
      setFile(null);
      return;
    }

    setFile(selectedFile);
  }


  async function handleUpload(event) {

    event.preventDefault();

    if (!file) {
      setError("Please select a PDF file");
      return;
    }

    setUploading(true);
    setError("");

    try {

      const response = await poApi.upload(file);

      const result = response.data;

      navigate(`/pos/${result.order.id}`, {
        state: {
          review: true,

          extractionWarnings:
            result.extraction_warnings || []
        }
      });

    } catch (error) {

      setError(
        error.response?.data?.message ||
        "Unable to process the PDF. Please try again."
      );

    } finally {

      setUploading(false);
    }
  }


  return (

    <div className="container py-4">

      <Link to="/dashboard">
        Back to dashboard
      </Link>

      <h2 className="my-3">
        Upload purchase order
      </h2>

      <div className="card p-4">

        <p className="text-muted">
          Upload the original purchase order PDF.
          We will extract its details for your review.
        </p>

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <form onSubmit={handleUpload}>

          <label className="form-label">
            Purchase order PDF
          </label>

          <input
            type="file"
            accept="application/pdf"
            className="form-control mb-3"
            onChange={handleFileChange}
            disabled={uploading}
          />

          <small className="text-secondary">
            Supported format: PDF. Maximum size: 5 MB.
          </small>

          {file && (
            <div className="alert alert-light border mt-3">

              <strong>{file.name}</strong>

              <div>
                {(file.size / 1024).toFixed(1)} KB
              </div>

            </div>
          )}

          <div className="mt-4">

            <button
              type="submit"
              className="btn btn-dark"
              disabled={!file || uploading}
            >
              {uploading
                ? "Reading PDF..."
                : "Upload and extract"}
            </button>

            <Link
              to="/pos/new"
              className="btn btn-outline-secondary ms-2"
            >
              Manual entry
            </Link>

          </div>

        </form>

      </div>

      <p className="text-muted small mt-3">
        If automatic extraction is unsuccessful,
        you can enter the details manually.
        The original PDF will still be retained.
      </p>

    </div>
  );
}
    