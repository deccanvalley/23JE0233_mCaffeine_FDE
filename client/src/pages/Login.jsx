
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

export default function Login() {

  const { user, login, loading } = useAuth();

  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);


  if (loading) {
    return (
      <div className="text-center py-5">
        Loading...
      </div>
    );
  }


  if (user) {
    return <Navigate to="/dashboard" replace />;
  }


  async function handleSubmit(event) {

    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      await login(username, password);

      navigate("/dashboard", { replace: true });

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Unable to login. Please try again."
      );

    } finally {
      setSubmitting(false);
    }
  }


  return (
    <div
      className="min-vh-100 d-flex
                 align-items-center
                 justify-content-center bg-light"
    >

      <div
        className="card shadow-sm border-0 p-4"
        style={{
          width: "100%",
          maxWidth: "420px"
        }}
      >

        <div className="text-center mb-4">
          <h2 className="fw-bold">
            PEP Brands
          </h2>

          <p className="text-muted mb-1">
            Purchase Order Management
          </p>

          <small className="text-secondary">
            mCaffeine | HYPHEN
          </small>
        </div>


        {error && (
          <div className="alert alert-danger">
            {error}
          </div>
        )}


        <form onSubmit={handleSubmit}>

          <div className="mb-3">
            <label
              htmlFor="username"
              className="form-label"
            >
              Username
            </label>

            <input
              id="username"
              type="text"
              className="form-control"
              placeholder="Enter username"
              autoComplete="username"
              value={username}
              onChange={(e) =>
                setUsername(e.target.value)
              }
              required
            />
          </div>


          <div className="mb-4">
            <label
              htmlFor="password"
              className="form-label"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              className="form-control"
              placeholder="Enter password"
              autoComplete="current-password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              required
            />
          </div>


          <button
            type="submit"
            className="btn btn-dark w-100"
            disabled={submitting}
          >
            {submitting
              ? "Signing in..."
              : "Sign in"}
          </button>

        </form>

        <p
          className="text-center
                     text-secondary small mt-4 mb-0"
        >
          Authorized personnel only
        </p>

      </div>

    </div>
  );
}
