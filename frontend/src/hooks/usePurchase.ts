import { useState, useCallback } from "react";
import { PurchaseResult } from "../types";
import { apiService } from "../services/api";

export const usePurchase = () => {
  const [purchaseResult, setPurchaseResult] = useState<PurchaseResult | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attemptPurchase = useCallback(
    async (userId: string, saleId: string): Promise<PurchaseResult> => {
      setLoading(true);
      setError(null);
      setPurchaseResult(null);

      try {
        const result = await apiService.attemptPurchase({ userId, saleId });
        setPurchaseResult(result);
        return result;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to process purchase";
        setError(errorMessage);

        // Create error result
        const errorResult: PurchaseResult = {
          success: false,
          message: errorMessage,
          reason: "error",
        };
        setPurchaseResult(errorResult);
        return errorResult;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const checkUserPurchase = useCallback(
    async (userId: string, saleId: string): Promise<boolean> => {
      try {
        const result = await apiService.checkUserPurchase(userId, saleId);
        return result.hasPurchased;
      } catch (err) {
        console.error("Failed to check user purchase:", err);
        return false;
      }
    },
    []
  );

  const clearResult = useCallback(() => {
    setPurchaseResult(null);
    setError(null);
  }, []);

  return {
    purchaseResult,
    loading,
    error,
    attemptPurchase,
    checkUserPurchase,
    clearResult,
  };
};




