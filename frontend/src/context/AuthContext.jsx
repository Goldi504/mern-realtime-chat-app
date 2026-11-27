
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  loginUser as loginRequest,
  registerUser as registerRequest,
  getCurrentUser,
  logoutUser as logoutRequest,
} from "../services/authService";

const AuthContext = createContext(null);

function extractUser(response) {
  return response?.user || response?.data?.user || null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore login session using the existing authentication cookie.
  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const response = await getCurrentUser();

        if (active) {
          setUser(extractUser(response));
        }
      } catch (error) {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    const response = await loginRequest(credentials);
    const loggedInUser = extractUser(response);

    if (!loggedInUser) {
      throw new Error("Login response did not contain user information.");
    }

    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (userData) => {
    const response = await registerRequest(userData);
    const registeredUser = extractUser(response);

    if (registeredUser) {
      setUser(registeredUser);
    }

    return response;
  };

  const logout = async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
