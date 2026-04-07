import { useEffect, useState } from "react";
import { fetchServiceStatus, getErrorMessage } from "@/lib/api";
import type { ServiceStatusResponse } from "@/types/api";

const fallbackStatus: ServiceStatusResponse = {
  backend: { status: "unknown", message: "尚未检测" },
  redis: { status: "unknown", message: "尚未检测" },
};

export function useServiceStatus() {
  const [status, setStatus] = useState<ServiceStatusResponse>(fallbackStatus);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const refresh = async () => {
    try {
      const nextStatus = await fetchServiceStatus();
      setStatus(nextStatus);
      setUpdatedAt(new Date());
      setError("");
    } catch (currentError) {
      setError(getErrorMessage(currentError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => window.clearInterval(timer);
  }, []);

  return {
    status,
    loading,
    error,
    updatedAt,
    refresh,
  };
}
