
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  apiRequest,
  getToken,
  saveToken,
  removeToken,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // --------------------------------------------------
  // RESTORE EXISTING SESSION
  // --------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      const token = getToken();

      if (!token) {
        if (isMounted) {
          setUser(null);
          setLoading(false);
        }

        return;
      }

      try {
        const currentUser = await apiRequest("/auth/me");

        if (isMounted) {
          setUser(currentUser);
        }
      } catch {
        removeToken();

        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  // --------------------------------------------------
  // REGISTER
  // --------------------------------------------------

  const register = async (name, email, password) => {
    const response = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name,
        email,
        password,
      }),
    });

    saveToken(response.access_token);
    setUser(response.user);

    return response;
  };

  // --------------------------------------------------
  // LOGIN
  // --------------------------------------------------

  const login = async (email, password) => {
    const response = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
      }),
    });

    saveToken(response.access_token);
    setUser(response.user);

    return response;
  };

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  const logout = () => {
    removeToken();
    setUser(null);
  };

  // --------------------------------------------------
  // CONTEXT VALUE
  // --------------------------------------------------

  const value = {
    user,
    loading,
    register,
    login,
    logout,
    isAuthenticated: Boolean(user),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}


// --------------------------------------------------
// CUSTOM AUTH HOOK
// --------------------------------------------------

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider."
    );
  }

  return context;
}
