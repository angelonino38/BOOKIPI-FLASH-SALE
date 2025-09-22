import { useState, useEffect, useCallback } from "react";
import { SaleStatus, CountdownTime } from "../types";
import { apiService } from "../services/api";

export const useSaleStatus = (
  saleId?: string,
  refreshInterval: number = 1000
) => {
  const [saleStatus, setSaleStatus] = useState<SaleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<CountdownTime | null>(null);

  const fetchSaleStatus = useCallback(async () => {
    try {
      setError(null);
      const status = await apiService.getSaleStatus(saleId);
      setSaleStatus(status);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch sale status"
      );
    } finally {
      setLoading(false);
    }
  }, [saleId]);

  const calculateCountdown = useCallback(
    (timeRemaining?: number): CountdownTime | null => {
      if (!timeRemaining || timeRemaining <= 0) {
        return null;
      }

      const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor(
        (timeRemaining % (1000 * 60 * 60)) / (1000 * 60)
      );
      const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

      return { days, hours, minutes, seconds };
    },
    []
  );

  useEffect(() => {
    fetchSaleStatus();
  }, [fetchSaleStatus]);

  useEffect(() => {
    if (saleStatus?.timeRemaining) {
      setCountdown(calculateCountdown(saleStatus.timeRemaining));
    }
  }, [saleStatus?.timeRemaining, calculateCountdown]);

  useEffect(() => {
    if (
      saleStatus?.status === "active" &&
      saleStatus.timeRemaining &&
      saleStatus.timeRemaining > 0
    ) {
      const interval = setInterval(() => {
        setSaleStatus((prev) => {
          if (prev && prev.timeRemaining && prev.timeRemaining > 0) {
            const newTimeRemaining = Math.max(
              0,
              prev.timeRemaining - refreshInterval
            );
            return {
              ...prev,
              timeRemaining: newTimeRemaining,
              status: newTimeRemaining === 0 ? "ended" : prev.status,
            };
          }
          return prev;
        });
      }, refreshInterval);

      return () => clearInterval(interval);
    }
  }, [saleStatus?.status, saleStatus?.timeRemaining, refreshInterval]);

  return {
    saleStatus,
    loading,
    error,
    countdown,
    refetch: fetchSaleStatus,
  };
};
