
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import api from "../api/axios";

const AuthContext = createContext(null);


export function AuthProvider({ children }) {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState(null);


  // Restore login after page refresh
  useEffect(() => {

    async function checkSession() {
      try {
        const response = await api.get("/auth/me");

        setUser(response.data.user);

      } catch (error) {
        setUser(null);

        if (error.response?.status !== 401) {
          setSessionError(
            "Unable to verify session. Please refresh."
          );
        }

      } finally {
        setLoading(false);
      }
    }

    checkSession();

  }, []);


  // Login function
  async function login(username, password) {

    const response = await api.post(
      "/auth/login",
      { username, password }
    );

    setUser(response.data.user);
    setSessionError(null);

    return response.data.user;
  }


  // Logout function
  async function logout() {

    await api.post("/auth/logout");

    setUser(null);
  }


  // Check user role
  function hasRole(role) {
    return user?.roles?.includes(role) ?? false;
  }


  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        login,
        logout,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}


export function useAuth() {
  return useContext(AuthContext);
}
