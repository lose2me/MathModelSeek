import { useEffect, useState } from "react";
import { fetchSessions, getErrorMessage } from "@/lib/api";
import type { SessionSummary } from "@/types/api";

export function useSessions() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = async () => {
    try {
      const nextSessions = await fetchSessions();
      setSessions(nextSessions);
      setError("");
    } catch (currentError) {
      setError(getErrorMessage(currentError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 10000);
    return () => window.clearInterval(timer);
  }, []);

  return {
    sessions,
    loading,
    error,
    refresh,
  };
}
