
import { useEffect, useState } from "react";
import {
  Link,
  useParams,
  useNavigate,
  useLocation
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { poApi } from "../api/po";

import POForm from "../components/POForm";
import ActionHistory from "../components/ActionHistory";
import { formatMoney } from "../utils/money.js";


export default function PODetails() {

  const { id } = useParams();
  const navigate = useNavigate();

  const { user, hasRole } = useAuth();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);


  async function loadOrder() {
    const response = await poApi.details(id);
    setData(response.data);
  }

  const location = useLocation();

  const extractionWarnings =
    location.state?.extractionWarnings || [];


  useEffect(() => {

  let active = true;

  setData(null);
  setError("");
  setEditing(false);
  setRejecting(false);
  setReason("");

  async function initialize() {

    try {

      const response = await poApi.details(id);

      if (!active) return;

      setData(response.data);

      const order = response.data.order;

      const editable =
        order.created_by === user.id &&
        user.roles.includes("creator") &&
        ["DRAFT", "REJECTED"].includes(order.status);

      if (location.state?.review && editable) {
        setEditing(true);
      }

    } catch (error) {

      if (active) {

        setError(
          error.response?.data?.message ||
          "Unable to load purchase order"
        );

      }
    }
  }

  initialize();

  return () => {
    active = false;
  };

}, [id, location.key, user.id]);


  async function performAction(action) {

    setBusy(true);
    setError("");

    try {

      if (action === "submit") {
        await poApi.submit(id);
        await loadOrder();
      }

      if (action === "approve") {
        await poApi.approve(id);
        navigate("/dashboard");
      }

      if (action === "reject") {
        await poApi.reject(id, reason);
        navigate("/dashboard");
      }

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Action failed. Please try again."
      );

    } finally {
      setBusy(false);
    }
  }


  async function handleSave(updatedData) {

    await poApi.update(id, updatedData);

    await loadOrder();

    setEditing(false);
  }


  if (!data) {
    return (
      <div className="container py-4">

        <Link to="/dashboard">
          Back to dashboard
        </Link>

        <p className="mt-3">
          {error || "Loading purchase order..."}
        </p>

      </div>
    );
  }


  const { order, line_items, history, validation } = data;

  const isOwner =
    order.created_by === user.id;

  const canEdit =
    isOwner &&
    hasRole("creator") &&
    ["DRAFT", "REJECTED"].includes(order.status);

  const canDecide =
    hasRole("approver") &&
    !isOwner &&
    order.status === "SUBMITTED";


  return (
    <div className="container py-4">

      <Link to="/dashboard">
        Back to dashboard
      </Link>

      <div className="d-flex justify-content-between my-3">

        <h2>{order.po_number || "Incomplete draft"}</h2>

        <span className="badge bg-secondary align-self-center">
          {order.status}
        </span>

      </div>


      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      {order.extraction_method === "manual" && (

        <div className="alert alert-warning">

          Automatic extraction was not used.

          Please verify or enter the purchase
          order details using the original PDF.

        </div>

      )}

      {order.extraction_method === "text_layer" && (

        <div className="alert alert-info">

          Details extracted from the PDF text layer.

          Please verify all fields before submission.

        </div>

      )}

      {extractionWarnings.length > 0 && (

        <div className="alert alert-warning">

          {extractionWarnings.map((warning, index) => (
            <div key={index}>{warning}</div>
          ))}

        </div>
      )}

      <a
        href={`/api/pos/${id}/pdf`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-outline-dark mb-3"
      >
        View original PDF
      </a>


      {editing ? (

        <>
          <POForm
            initial={{ ...order, line_items }}
            validationErrors={validation.errors}
            onSave={handleSave}
          />

          <button
            className="btn btn-outline-secondary mt-3"
            onClick={() => setEditing(false)}
          >
            Cancel editing
          </button>
        </>

      ) : (

        <>

          <div className="card p-3 mb-3">

            <p>
              <strong>Vendor:</strong> {order.vendor_name}
            </p>

            <p>
              <strong>Date:</strong> {
                order.po_date?.slice(0, 10)
                  .split("-").reverse().join("-")
              }
            </p>

            <p>
              <strong>Document total:</strong> {
                formatMoney(order.document_total_paise)
              }
            </p>

            <p className="mb-0">
              <strong>Extraction method:</strong> {
                order.extraction_method
              }
            </p>

          </div>


          <div className="card p-3 mb-3">

            <h5>Line items</h5>

            <div className="table-responsive">

              <table className="table">

                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Description</th>
                    <th>Quantity</th>
                    <th>Unit price</th>
                    <th>Line total</th>
                  </tr>
                </thead>

                <tbody>

                  {line_items.map(item => (
                    <tr key={item.id}>
                      <td>{item.sku}</td>
                      <td>{item.description}</td>
                      <td>{item.quantity}</td>
                      <td>{formatMoney(item.unit_price_paise)}</td>
                      <td>{formatMoney(item.line_total_paise)}</td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>

          </div>


          <div className={`alert ${
            validation.valid
              ? validation.warnings.length
                ? "alert-warning"
                : "alert-success"
              : "alert-danger"
          }`}>

            {validation.valid
              ? "Available validation checks passed"
              : "Validation failed"}

            {validation.errors.map((entry, index) => (
              <div key={index}>{entry.message}</div>
            ))}

            {validation.warnings.map((warning, index) => (
              <div key={index}>{warning}</div>
            ))}

          </div>


          <div className="d-flex gap-2 flex-wrap">

            {canEdit && (
              <>
                <button
                  className="btn btn-outline-dark"
                  onClick={() => setEditing(true)}
                  disabled={busy}
                >
                  Edit PO
                </button>

                <button
                  className="btn btn-dark"
                  disabled={busy || !validation.valid}
                  onClick={() =>
                    performAction("submit")
                  }
                >
                  {order.status === "REJECTED"
                    ? "Resubmit"
                    : "Submit for approval"}
                </button>
              </>
            )}


            {canDecide && (
              <>
                <button
                  className="btn btn-success"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Approve this PO?")) {
                      performAction("approve");
                    }
                  }}
                >
                  Approve
                </button>

                <button
                  className="btn btn-outline-danger"
                  disabled={busy}
                  onClick={() => setRejecting(true)}
                >
                  Reject
                </button>
              </>
            )}

          </div>


          {hasRole("approver") &&
            isOwner &&
            order.status === "SUBMITTED" && (
              <p className="text-muted mt-3">
                You cannot approve or reject your own PO.
              </p>
          )}


          {rejecting && canDecide && (

            <div className="card p-3 mt-3">

              <label className="form-label">
                Rejection reason
              </label>

              <textarea
                className="form-control mb-3"
                value={reason}
                maxLength={1000}
                onChange={e => setReason(e.target.value)}
              />

              <button
                className="btn btn-danger"
                disabled={busy || !reason.trim()}
                onClick={() =>
                  performAction("reject")
                }
              >
                Confirm rejection
              </button>

              <button
                className="btn btn-link"
                disabled={busy}
                onClick={() => setRejecting(false)}
              >
                Cancel
              </button>

            </div>
          )}

        </>
      )}


      <ActionHistory history={history} />

    </div>
  );
}
