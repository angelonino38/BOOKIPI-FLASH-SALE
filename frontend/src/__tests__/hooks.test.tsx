import { renderHook, act } from "@testing-library/react";
import { vi } from "vitest";
import { useSaleStatus } from "../hooks/useSaleStatus";
import { useUser } from "../hooks/useUser";
import { usePurchase } from "../hooks/usePurchase";
import { apiService } from "../services/api";

// Helper to treat service methods as mocks for test assertions
const mock = (fn: any) => fn as any;

// Mock the API service methods directly (use `apiService` below)

describe("Custom Hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Replace API service methods with vi.fn mocks
    apiService.getSaleStatus = vi.fn();
    apiService.attemptPurchase = vi.fn();
    apiService.checkUserPurchase = vi.fn();
    apiService.createUser = vi.fn();
    apiService.getUserById = vi.fn();
    apiService.getUserByEmail = vi.fn();
    // Mock localStorage
    Object.defineProperty(window, "localStorage", {
      value: {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
      writable: true,
    });
  });

  describe("useSaleStatus", () => {
    it("should fetch and return sale status", async () => {
      const mockSaleStatus = {
        status: "active" as const,
        timeRemaining: 3600000,
        itemsRemaining: 50,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 7200000).toISOString(),
      };

      mock(apiService.getSaleStatus).mockResolvedValue(mockSaleStatus);

      const { result } = renderHook(() => useSaleStatus());

      expect(result.current.loading).toBe(true);
      expect(result.current.saleStatus).toBeNull();

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.saleStatus).toEqual(mockSaleStatus);
      expect(result.current.error).toBeNull();
    });

    it("should handle API errors", async () => {
      const errorMessage = "Failed to fetch sale status";
      mock(apiService.getSaleStatus).mockRejectedValue(new Error(errorMessage));

      const { result } = renderHook(() => useSaleStatus());

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(result.current.loading).toBe(false);
      expect(result.current.saleStatus).toBeNull();
      expect(result.current.error).toBe(errorMessage);
    });

    it("should calculate countdown correctly", async () => {
      const mockSaleStatus = {
        status: "active" as const,
        timeRemaining: 3661000, // 1 hour, 1 minute, 1 second
        itemsRemaining: 50,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 7200000).toISOString(),
      };

      mock(apiService.getSaleStatus).mockResolvedValue(mockSaleStatus);

      const { result } = renderHook(() => useSaleStatus());

      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      expect(result.current.countdown).toEqual({
        days: 0,
        hours: 1,
        minutes: 1,
        seconds: 1,
      });
    });
  });

  describe("useUser", () => {
    it("should create a new user successfully", async () => {
      const mockUser = {
        id: "user-1",
        email: "test@example.com",
        username: "testuser",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mock(apiService.createUser).mockResolvedValue(mockUser);

      const { result } = renderHook(() => useUser());

      expect(result.current.user).toBeNull();
      expect(result.current.isLoggedIn).toBe(false);

      await act(async () => {
        await result.current.createUser("test@example.com", "testuser");
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isLoggedIn).toBe(true);
      expect(result.current.error).toBeNull();
    });

    it("should handle user creation errors", async () => {
      const errorMessage = "Email already exists";
      mock(apiService.createUser).mockRejectedValue(new Error(errorMessage));

      const { result } = renderHook(() => useUser());

      await act(async () => {
        try {
          await result.current.createUser("existing@example.com", "testuser");
        } catch (error) {
          // Expected error
        }
      });

      expect(result.current.user).toBeNull();
      expect(result.current.error).toBe(errorMessage);
    });

    it("should find existing user by email", async () => {
      const mockUser = {
        id: "user-1",
        email: "existing@example.com",
        username: "existinguser",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      mock(apiService.getUserByEmail).mockResolvedValue(mockUser);

      const { result } = renderHook(() => useUser());

      await act(async () => {
        await result.current.getUserByEmail("existing@example.com");
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isLoggedIn).toBe(true);
    });

    it("should logout user correctly", () => {
      const mockUser = {
        id: "user-1",
        email: "test@example.com",
        username: "testuser",
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Make localStorage return the saved user so the hook picks it up on mount
      window.localStorage.getItem = vi.fn(() => JSON.stringify(mockUser));
      window.localStorage.removeItem = vi.fn();

      const { result } = renderHook(() => useUser());

      // Hook should initialize from localStorage
      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isLoggedIn).toBe(true);

      act(() => {
        result.current.logout();
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isLoggedIn).toBe(false);
      expect(window.localStorage.removeItem).toHaveBeenCalledWith(
        "flashSaleUser"
      );
    });
  });

  describe("usePurchase", () => {
    it("should attempt purchase successfully", async () => {
      const mockPurchaseResult = {
        success: true,
        message: "Purchase successful!",
        purchaseId: "purchase-1",
      };

      mock(apiService.attemptPurchase).mockResolvedValue(mockPurchaseResult);

      const { result } = renderHook(() => usePurchase());

      expect(result.current.purchaseResult).toBeNull();
      expect(result.current.loading).toBe(false);

      await act(async () => {
        await result.current.attemptPurchase("user-1", "sale-1");
      });

      expect(result.current.purchaseResult).toEqual(mockPurchaseResult);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it("should handle purchase failures", async () => {
      const mockPurchaseResult = {
        success: false,
        message: "Item is sold out",
        reason: "out_of_stock" as const,
      };

      mock(apiService.attemptPurchase).mockResolvedValue(mockPurchaseResult);

      const { result } = renderHook(() => usePurchase());

      await act(async () => {
        await result.current.attemptPurchase("user-1", "sale-1");
      });

      expect(result.current.purchaseResult).toEqual(mockPurchaseResult);
      expect(result.current.loading).toBe(false);
    });

    it("should handle API errors during purchase", async () => {
      const errorMessage = "Network error";
      mock(apiService.attemptPurchase).mockRejectedValue(
        new Error(errorMessage)
      );

      const { result } = renderHook(() => usePurchase());

      await act(async () => {
        await result.current.attemptPurchase("user-1", "sale-1");
      });

      expect(result.current.purchaseResult).toEqual({
        success: false,
        message: errorMessage,
        reason: "error",
      });
      expect(result.current.error).toBe(errorMessage);
      expect(result.current.loading).toBe(false);
    });

    it("should clear purchase result", async () => {
      const mockPurchaseResult = {
        success: true,
        message: "Purchase successful!",
        purchaseId: "purchase-1",
      };
      mock(apiService.attemptPurchase).mockResolvedValue(mockPurchaseResult);

      const { result } = renderHook(() => usePurchase());

      // Simulate a purchase to set purchaseResult
      await act(async () => {
        await result.current.attemptPurchase("user-1", "sale-1");
      });

      expect(result.current.purchaseResult).toEqual(mockPurchaseResult);

      act(() => {
        result.current.clearResult();
      });

      expect(result.current.purchaseResult).toBeNull();
      expect(result.current.error).toBeNull();
    });

    it("should check user purchase status", async () => {
      mock(apiService.checkUserPurchase).mockResolvedValue({
        hasPurchased: true,
      });

      const { result } = renderHook(() => usePurchase());

      let hasPurchased = false;
      // Ensure hook is mounted and any initial effects have run
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });

      await act(async () => {
        hasPurchased = await result.current.checkUserPurchase(
          "user-1",
          "sale-1"
        );
      });

      expect(hasPurchased).toBe(true);
      expect(mock(apiService.checkUserPurchase)).toHaveBeenCalledWith(
        "user-1",
        "sale-1"
      );
    });
  });
});
