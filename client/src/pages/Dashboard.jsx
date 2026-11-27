
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function Dashboard() {

  const { user, logout, hasRole } = useAuth();

  const navigate = useNavigate();

  const [error, setError] = useState("");


  async function handleLogout() {

    setError("");

    try {
      await logout();

      navigate("/login", { replace: true });

    } catch {
      setError("Logout failed. Please try again.");
    }
  }


  return (
    <div className="min-vh-100 bg-light">

      <nav className="navbar navbar-dark bg-dark px-4">

        <span className="navbar-brand">
          PEP Brands
        </span>

        <div className="d-flex align-items-center gap-3">

          <span className="text-white">
            {user.username}
          </span>

          <button
            className="btn btn-outline-light btn-sm"
            onClick={handleLogout}
          >
            Logout
          </button>

        </div>

      </nav>


      <div className="container py-4">

        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        <h2>Welcome, {user.username}</h2>

        <div className="mb-4">

          {user.roles.map(role => (
            <span
              key={role}
              className="badge bg-secondary me-2"
            >
              {role.toUpperCase()}
            </span>
          ))}

        </div>


        <div className="row g-3">

          {hasRole("creator") && (

            <div className="col-md-6">

              <div className="card shadow-sm p-4">

                <h4>My Purchase Orders</h4>

                <p className="text-muted">
                  Create, edit and submit your POs.
                </p>

                <button
                  className="btn btn-dark"
                  disabled
                >
                  Upload PO — Coming next
                </button>

              </div>

            </div>
          )}


          {hasRole("approver") && (

            <div className="col-md-6">

              <div className="card shadow-sm p-4">

                <h4>Approval Queue</h4>

                <p className="text-muted">
                  Review submitted purchase orders.
                </p>

                <button
                  className="btn btn-dark"
                  disabled
                >
                  Review POs — Coming next
                </button>

              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
