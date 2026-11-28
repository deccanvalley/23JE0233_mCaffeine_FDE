
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { poApi } from "../api/po";
import POTable from "../components/POTable";

export default function Dashboard() {

  const { user, hasRole, logout } = useAuth();

  const navigate = useNavigate();

  const [view, setView] = useState(
    hasRole("creator") ? "mine" : "approvals"
  );

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  useEffect(() => {

    let active = true;

    async function loadOrders() {

      setLoading(true);
      setError("");

      try {
        const response = await poApi.list(view);

        if (active) {
          setOrders(response.data.orders);
        }

      } catch (error) {
        if (active) {
          setError(
            error.response?.data?.message ||
            "Unable to load purchase orders"
          );
        }

      } finally {
        if (active) setLoading(false);
      }
    }

    loadOrders();

    return () => {
      active = false;
    };

  }, [view]);


  async function handleLogout() {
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

        <div className="d-flex gap-3 align-items-center">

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

        <div className="d-flex justify-content-between mb-4">

          <h2>Purchase orders</h2>

          {hasRole("creator") && (
            <Link
              to="/pos/new"
              className="btn btn-dark"
            >
              + Create PO
            </Link>
          )}

        </div>


        <div className="btn-group mb-4">

          {hasRole("creator") && (
            <button
              className={
                view === "mine"
                  ? "btn btn-dark"
                  : "btn btn-outline-dark"
              }
              onClick={() => setView("mine")}
            >
              My purchase orders
            </button>
          )}

          {hasRole("approver") && (
            <button
              className={
                view === "approvals"
                  ? "btn btn-dark"
                  : "btn btn-outline-dark"
              }
              onClick={() => setView("approvals")}
            >
              Approval queue
            </button>
          )}

        </div>


        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}

        {loading
          ? <p>Loading purchase orders...</p>
          : !error && <POTable orders={orders} />
        }

      </div>
    </div>
  );
}
