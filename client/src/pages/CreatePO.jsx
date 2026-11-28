
import { Link, useNavigate } from "react-router-dom";

import POForm from "../components/POForm";
import { poApi } from "../api/po";

export default function CreatePO() {

  const navigate = useNavigate();

  async function handleSave(data, file) {

    const response = await poApi.create(data, file);

    navigate(
      `/pos/${response.data.order.id}`
    );
  }

  return (
    <div className="container py-4">

      <Link to="/dashboard">
        Back to dashboard
      </Link>

      <h2 className="my-3">
        Create purchase order
      </h2>

      <POForm
        requirePDF={true}
        onSave={handleSave}
      />

    </div>
  );
}
