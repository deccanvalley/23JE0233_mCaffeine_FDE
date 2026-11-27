
import { useEffect, useState } from "react";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";

function App() {
  const [message, setMessage] = useState("Connecting...");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    axios.get("/api/ping")
      .then((response) => {
        setMessage(response.data.message);
        setConnected(true);
      })
      .catch(() => {
        setMessage("Unable to connect to backend");
      });
  }, []);

  return (
    <div className="container py-5">
      <h1>PEP Brands</h1>

      <h4 className="text-secondary">
        Purchase Order Management System
      </h4>

      <hr />

      <div
        className={`alert ${
          connected ? "alert-success" : "alert-secondary"
        }`}
      >
        {message}
      </div>

      <p>mCaffeine | HYPHEN</p>
    </div>
  );
}

export default App;
