
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

import "bootstrap/dist/css/bootstrap.min.css";

import CreatePO from "./pages/CreatePO";
import PODetails from "./pages/PODetails";

import UploadPO from "./pages/UploadPO";


function App() {

  return (

    <BrowserRouter>

      <AuthProvider>

        <Routes>

          <Route
            path="/"
            element={
              <Navigate to="/dashboard" replace />
            }
          />

          <Route
            path="/login"
            element={<Login />}
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="*"
            element={
              <Navigate to="/" replace />
            }
          />

          <Route
            path="/pos/new"
            element={
              <ProtectedRoute roles={["creator"]}>
                <CreatePO />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pos/:id"
            element={
              <ProtectedRoute roles={["creator", "approver"]}>
                <PODetails />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pos/upload"
            element={
              <ProtectedRoute roles={["creator"]}>
                <UploadPO />
              </ProtectedRoute>
            }
          />

        </Routes>

      </AuthProvider>

    </BrowserRouter>
  );
}

export default App;
