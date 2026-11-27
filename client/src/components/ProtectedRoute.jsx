
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
  children,
  roles = []
}) {

  const {
    user,
    loading,
    sessionError
  } = useAuth();


  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border" />
        <p className="mt-3">
          Verifying session...
        </p>
      </div>
    );
  }


  if (sessionError) {
    return (
      <div className="alert alert-danger m-4">
        {sessionError}
      </div>
    );
  }


  if (!user) {
    return <Navigate to="/login" replace />;
  }


  if (
    roles.length > 0 &&
    !roles.some(role => user.roles.includes(role))
  ) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          You do not have permission to access
          this page.
        </div>
      </div>
    );
  }


  return children;
}
