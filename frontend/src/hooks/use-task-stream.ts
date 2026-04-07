import { useEffect, useRef, useState } from "react";
import type { TaskMessage } from "@/types/messages";

export function useTaskStream(taskId: string | undefined) {
  const [messages, setMessages] = useState<TaskMessage[]>([]);
  const [connectionState, setConnectionState] = useState<"idle" | "connecting" | "open" | "closed" | "error">("idle");
  const [connectionNote, setConnectionNote] = useState("");
  const seenIdsRef = useRef(new Set<string>());

  useEffect(() => {
    if (!taskId) {
      return;
    }

    setMessages([]);
    seenIdsRef.current = new Set<string>();
    setConnectionState("connecting");
    setConnectionNote("");

    const baseUrl = import.meta.env.VITE_WS_URL;
    const socket = new WebSocket(`${baseUrl}/task/${taskId}`);

    socket.onopen = () => {
      setConnectionState("open");
      setConnectionNote("已连接");
    };

    socket.onmessage = (event) => {
      const parsed = JSON.parse(event.data) as TaskMessage;
      if (!parsed.id || seenIdsRef.current.has(parsed.id)) {
        return;
      }
      seenIdsRef.current.add(parsed.id);
      setMessages((current) => [...current, parsed]);
    };

    socket.onerror = () => {
      setConnectionState("error");
      setConnectionNote("连接异常");
    };

    socket.onclose = (event) => {
      setConnectionState("closed");
      setConnectionNote(event.reason || "连接已关闭");
    };

    return () => {
      socket.close();
    };
  }, [taskId]);

  return {
    messages,
    connectionState,
    connectionNote,
  };
}
