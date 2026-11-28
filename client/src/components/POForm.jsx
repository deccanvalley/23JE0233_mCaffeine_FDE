
import { useState } from "react";
import {
  toPaise,
  toRupees,
  formatMoney
} from "../utils/money.js";

const emptyItem = {
  sku: "",
  description: "",
  quantity: "",
  unit_price: "",
  line_total: ""
};

export default function POForm({
  initial = {},
  onSave,
  requirePDF = false
}) {

  const [form, setForm] = useState({
    po_number: initial.po_number ?? "",
    po_date: initial.po_date?.slice(0, 10) ?? "",
    vendor_name: initial.vendor_name ?? "",
    document_total: toRupees(
      initial.document_total_paise
    )
  });

  const [items, setItems] = useState(
    (initial.line_items ?? []).map(item => ({
      sku: item.sku,
      description: item.description,
      quantity: item.quantity,
      unit_price: toRupees(item.unit_price_paise),
      line_total: toRupees(item.line_total_paise)
    }))
  );

  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);


  function changeField(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));
  }


  function changeItem(index, field, value) {
    setItems(previous =>
      previous.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  }


  const calculatedTotal = items.reduce(
    (sum, item) => sum + Number(item.line_total || 0),
    0
  );


  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSaving(true);

    try {

      if (requirePDF && !file) {
        throw new Error("Please attach the original PDF");
      }

      const data = {
        po_number: form.po_number.trim() || null,
        po_date: form.po_date || null,
        vendor_name: form.vendor_name.trim() || null,

        document_total_paise: toPaise(
          form.document_total
        ),

        line_items: items.map(item => ({
          sku: item.sku.trim(),
          description: item.description.trim(),
          quantity: Number(item.quantity),

          unit_price_paise: toPaise(
            item.unit_price
          ),

          line_total_paise: toPaise(
            item.line_total
          )
        }))
      };

      await onSave(data, file);

    } catch (error) {
      setError(
        error.response?.data?.message ||
        error.message ||
        "Unable to save purchase order"
      );

    } finally {
      setSaving(false);
    }
  }


  return (
    <form onSubmit={handleSubmit}>

      {error && (
        <div className="alert alert-danger">
          {error}
        </div>
      )}

      <div className="card p-3 mb-3">

        <h5>Purchase order information</h5>

        <div className="row g-3">

          {[
            ["po_number", "PO number", "text"],
            ["po_date", "PO date", "date"],
            ["vendor_name", "Vendor name", "text"],
            ["document_total", "Document total (₹)", "text"]
          ].map(([name, label, type]) => (

            <div className="col-md-6" key={name}>

              <label className="form-label">
                {label}
              </label>

              <input
                className="form-control"
                name={name}
                type={type}
                value={form[name]}
                onChange={changeField}
              />

            </div>
          ))}

          {requirePDF && (
            <div className="col-12">

              <label className="form-label">
                Original PDF (maximum 5 MB)
              </label>

              <input
                type="file"
                accept="application/pdf"
                className="form-control"
                onChange={e =>
                  setFile(e.target.files[0] ?? null)
                }
                required
              />

            </div>
          )}

        </div>
      </div>


      <div className="card p-3 mb-3">

        <h5>Line items</h5>

        <div className="table-responsive">

          <table className="table align-middle">

            <thead>
              <tr>
                <th>SKU</th>
                <th>Description</th>
                <th>Quantity</th>
                <th>Unit price (₹)</th>
                <th>Amount (₹)</th>
                <th></th>
              </tr>
            </thead>

            <tbody>

              {items.map((item, index) => (

                <tr key={index}>

                  {Object.keys(emptyItem).map(field => (

                    <td key={field}>

                      <input
                        className="form-control"
                        type={
                          field === "quantity"
                            ? "number"
                            : "text"
                        }
                        min={
                          field === "quantity"
                            ? 1
                            : undefined
                        }
                        value={item[field]}
                        onChange={e =>
                          changeItem(
                            index,
                            field,
                            e.target.value
                          )
                        }
                        required
                      />

                    </td>

                  ))}

                  <td>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() =>
                        setItems(previous =>
                          previous.filter(
                            (_, i) => i !== index
                          )
                        )
                      }
                    >
                      Remove
                    </button>
                  </td>

                </tr>
              ))}

            </tbody>
          </table>

        </div>

        <button
          type="button"
          className="btn btn-outline-secondary align-self-start"
          onClick={() =>
            setItems(previous => [
              ...previous,
              { ...emptyItem }
            ])
          }
        >
          + Add line item
        </button>

      </div>


      <div className="card p-3 mb-3">

        <strong>
          Sum of line totals: {
            items.length
              ? formatMoney(calculatedTotal * 100)
              : "Not checked"
          }
        </strong>

        {items.length > 0 &&
          form.document_total !== "" &&
          Math.abs(
            calculatedTotal -
            Number(form.document_total)
          ) > 1 && (

            <div className="text-danger mt-2">
              Document total does not match line totals.
              Correct before submission.
            </div>
        )}

      </div>


      <button
        type="submit"
        className="btn btn-dark"
        disabled={saving}
      >
        {saving ? "Saving..." : "Save purchase order"}
      </button>

    </form>
  );
}
