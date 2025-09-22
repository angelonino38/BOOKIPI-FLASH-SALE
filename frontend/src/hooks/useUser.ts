import { useState, useEffect, useCallback } from "react";
import { User } from "../types";
import { apiService } from "../services/api";

export const useUser = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createUser = useCallback(
    async (email: string, username: string): Promise<User> => {
      setLoading(true);
      setError(null);

      try {
        const newUser = await apiService.createUser({ email, username });
        setUser(newUser);
        localStorage.setItem("flashSaleUser", JSON.stringify(newUser));
        return newUser;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to create user";
        setError(errorMessage);
        throw new Error(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const getUserById = useCallback(async (userId: string): Promise<User> => {
    setLoading(true);
    setError(null);

    try {
      const userData = await apiService.getUserById(userId);
      setUser(userData);
      localStorage.setItem("flashSaleUser", JSON.stringify(userData));
      return userData;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to get user";
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const getUserByEmail = useCallback(async (email: string): Promise<User> => {
    setLoading(true);
    setError(null);

    try {
      const userData = await apiService.getUserByEmail(email);
      setUser(userData);
      localStorage.setItem("flashSaleUser", JSON.stringify(userData));
      return userData;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to get user";
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("flashSaleUser");
  }, []);

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem("flashSaleUser");
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
      } catch (err) {
        console.error("Failed to parse saved user data:", err);
        localStorage.removeItem("flashSaleUser");
      }
    }
  }, []);

  return {
    user,
    loading,
    error,
    createUser,
    getUserById,
    getUserByEmail,
    logout,
    isLoggedIn: !!user,
  };
};




