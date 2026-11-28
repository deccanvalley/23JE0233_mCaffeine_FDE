
import { Link } from "react-router-dom";
import { formatMoney } from "../utils/money.js";

const colors = {
  DRAFT: "secondary",
  SUBMITTED: "primary",
  APPROVED: "success",
  REJECTED: "danger"
};

export default function POTable({ orders }) {

  if (orders.length === 0) {
    return (
      <div className="alert alert-light border">
        No purchase orders found.
      </div>
    );
  }

  return (
    <div className="table-responsive">

      <table className="table table-hover align-middle">

        <thead className="table-light">
          <tr>
            <th>PO number</th>
            <th>Vendor</th>
            <th>Date</th>
            <th>Total</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>

          {orders.map(order => (

            <tr key={order.id}>

              <td>
                {order.po_number || "Incomplete draft"}
              </td>

              <td>{order.vendor_name || "—"}</td>

              <td>
                {order.po_date
                  ?.slice(0, 10)
                  .split("-")
                  .reverse()
                  .join("-") || "—"}
              </td>

              <td>
                {formatMoney(order.document_total_paise)}
              </td>

              <td>
                <span
                  className={`badge bg-${colors[order.status]}`}
                >
                  {order.status}
                </span>
              </td>

              <td>
                <Link
                  to={`/pos/${order.id}`}
                  className="btn btn-outline-dark btn-sm"
                >
                  View
                </Link>
              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>
  );
}
